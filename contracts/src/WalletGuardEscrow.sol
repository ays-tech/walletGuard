// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title WalletGuardEscrow
 * @notice On-chain subscription escrow for Smart Wallet Guard.
 *         Supports freemium (3 free scans) and pay-per-scan model.
 *         Users deposit USDC; each scan deducts scanFee.
 *         Users can withdraw unused balance at any time (cancel/refund).
 */
contract WalletGuardEscrow is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    uint8 public constant FREE_SCAN_ALLOWANCE = 3;

    IERC20 public immutable usdc;
    uint256 public scanFee;
    address public relayer;
    uint256 public protocolRevenue;

    mapping(address => uint256) public balances;
    mapping(address => uint8)   public freeScansUsed;
    mapping(address => uint256) public totalScans;

    event Deposited(address indexed user, uint256 amount);
    event ScanCharged(address indexed user, uint256 fee, uint256 remaining, bool wasFree);
    event Withdrawn(address indexed user, uint256 amount);
    event FeeUpdated(uint256 oldFee, uint256 newFee);
    event RelayerUpdated(address oldRelayer, address newRelayer);
    event RevenueCollected(address indexed to, uint256 amount);

    error NotRelayer();
    error InsufficientBalance(uint256 have, uint256 need);
    error ZeroAmount();
    error ZeroAddress();
    error NoRevenue();

    modifier onlyRelayer() {
        if (msg.sender != relayer && msg.sender != owner()) revert NotRelayer();
        _;
    }

    constructor(
        address _usdc,
        address _relayer,
        uint256 _scanFee,
        address _owner
    ) Ownable(_owner) {
        if (_usdc == address(0) || _relayer == address(0)) revert ZeroAddress();
        usdc    = IERC20(_usdc);
        relayer = _relayer;
        scanFee = _scanFee;
    }

    function deposit(uint256 amount) external nonReentrant {
        if (amount == 0) revert ZeroAmount();
        usdc.safeTransferFrom(msg.sender, address(this), amount);
        balances[msg.sender] += amount;
        emit Deposited(msg.sender, amount);
    }

    function withdrawBalance() external nonReentrant {
        uint256 bal = balances[msg.sender];
        if (bal == 0) revert ZeroAmount();
        balances[msg.sender] = 0;
        usdc.safeTransfer(msg.sender, bal);
        emit Withdrawn(msg.sender, bal);
    }

    function chargeScan(address user) external onlyRelayer nonReentrant {
        totalScans[user] += 1;
        if (freeScansUsed[user] < FREE_SCAN_ALLOWANCE) {
            freeScansUsed[user] += 1;
            emit ScanCharged(user, 0, balances[user], true);
            return;
        }
        uint256 fee = scanFee;
        uint256 bal = balances[user];
        if (bal < fee) revert InsufficientBalance(bal, fee);
        unchecked { balances[user] = bal - fee; }
        protocolRevenue += fee;
        emit ScanCharged(user, fee, balances[user], false);
    }

    function balanceOf(address user) external view returns (uint256) { return balances[user]; }

    function freeScansRemaining(address user) external view returns (uint8) {
        uint8 used = freeScansUsed[user];
        return used >= FREE_SCAN_ALLOWANCE ? 0 : FREE_SCAN_ALLOWANCE - used;
    }

    function canScan(address user) external view returns (bool) {
        if (freeScansUsed[user] < FREE_SCAN_ALLOWANCE) return true;
        return balances[user] >= scanFee;
    }

    function setScanFee(uint256 newFee) external onlyOwner {
        emit FeeUpdated(scanFee, newFee);
        scanFee = newFee;
    }

    function setRelayer(address newRelayer) external onlyOwner {
        if (newRelayer == address(0)) revert ZeroAddress();
        emit RelayerUpdated(relayer, newRelayer);
        relayer = newRelayer;
    }

    function collectRevenue(address to) external onlyOwner nonReentrant {
        if (to == address(0)) revert ZeroAddress();
        uint256 amount = protocolRevenue;
        if (amount == 0) revert NoRevenue();
        protocolRevenue = 0;
        usdc.safeTransfer(to, amount);
        emit RevenueCollected(to, amount);
    }
}
