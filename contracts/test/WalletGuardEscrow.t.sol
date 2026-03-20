// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test, console} from "forge-std/Test.sol";
import {WalletGuardEscrow} from "../src/WalletGuardEscrow.sol";

// Minimal ERC20 mock for testing
contract MockUSDC {
    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;
    uint8 public decimals = 6;
    string public symbol = "USDC";

    function mint(address to, uint256 amount) external { balanceOf[to] += amount; }

    function approve(address spender, uint256 amount) external returns (bool) {
        allowance[msg.sender][spender] = amount;
        return true;
    }

    function transferFrom(address from, address to, uint256 amount) external returns (bool) {
        require(allowance[from][msg.sender] >= amount, "allowance");
        require(balanceOf[from] >= amount, "balance");
        allowance[from][msg.sender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;
        return true;
    }

    function transfer(address to, uint256 amount) external returns (bool) {
        require(balanceOf[msg.sender] >= amount, "balance");
        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;
        return true;
    }
}

contract WalletGuardEscrowTest is Test {
    WalletGuardEscrow public escrow;
    MockUSDC public usdc;

    address owner   = address(0x1);
    address relayer = address(0x2);
    address user    = address(0x3);
    address user2   = address(0x4);

    uint256 constant SCAN_FEE = 500_000; // 0.50 USDC
    uint256 constant DEPOSIT  = 5_000_000; // 5 USDC

    function setUp() public {
        usdc   = new MockUSDC();
        escrow = new WalletGuardEscrow(address(usdc), relayer, SCAN_FEE, owner);

        usdc.mint(user, 100_000_000);
        vm.startPrank(user);
        usdc.approve(address(escrow), type(uint256).max);
        vm.stopPrank();
    }

    // ── Free scans ────────────────────────────────────────────────────────────

    function test_FreeScansInitial() public view {
        assertEq(escrow.freeScansRemaining(user), 3);
    }

    function test_FreeScansConsumed() public {
        for (uint8 i = 0; i < 3; i++) {
            vm.prank(relayer);
            escrow.chargeScan(user);
        }
        assertEq(escrow.freeScansRemaining(user), 0);
    }

    function test_FreeScansNoCost() public {
        uint256 balBefore = escrow.balanceOf(user);
        vm.prank(relayer);
        escrow.chargeScan(user);
        assertEq(escrow.balanceOf(user), balBefore); // no USDC deducted
    }

    function test_CanScanWithFreeScan() public view {
        assertTrue(escrow.canScan(user));
    }

    // ── Deposit & pay-per-scan ────────────────────────────────────────────────

    function test_Deposit() public {
        vm.prank(user);
        escrow.deposit(DEPOSIT);
        assertEq(escrow.balanceOf(user), DEPOSIT);
    }

    function test_DepositZeroReverts() public {
        vm.prank(user);
        vm.expectRevert(WalletGuardEscrow.ZeroAmount.selector);
        escrow.deposit(0);
    }

    function test_ChargeScanAfterFreeExhausted() public {
        // Exhaust free scans
        for (uint8 i = 0; i < 3; i++) {
            vm.prank(relayer);
            escrow.chargeScan(user);
        }
        // Deposit
        vm.prank(user);
        escrow.deposit(DEPOSIT);

        uint256 balBefore = escrow.balanceOf(user);
        vm.prank(relayer);
        escrow.chargeScan(user);

        assertEq(escrow.balanceOf(user), balBefore - SCAN_FEE);
        assertEq(escrow.protocolRevenue(), SCAN_FEE);
    }

    function test_ChargeScanInsufficientBalanceReverts() public {
        // Exhaust free scans
        for (uint8 i = 0; i < 3; i++) {
            vm.prank(relayer);
            escrow.chargeScan(user);
        }
        // No deposit — should revert
        vm.prank(relayer);
        vm.expectRevert();
        escrow.chargeScan(user);
    }

    // ── Withdraw / refund ─────────────────────────────────────────────────────

    function test_WithdrawFullBalance() public {
        vm.prank(user);
        escrow.deposit(DEPOSIT);

        uint256 usdcBefore = usdc.balanceOf(user);
        vm.prank(user);
        escrow.withdrawBalance();

        assertEq(usdc.balanceOf(user), usdcBefore + DEPOSIT);
        assertEq(escrow.balanceOf(user), 0);
    }

    function test_WithdrawZeroReverts() public {
        vm.prank(user);
        vm.expectRevert(WalletGuardEscrow.ZeroAmount.selector);
        escrow.withdrawBalance();
    }

    // ── Access control ────────────────────────────────────────────────────────

    function test_OnlyRelayerCanCharge() public {
        vm.prank(user); // user is not relayer
        // Free scans are fine for relayer but user calling chargeScan directly should revert
        // after free scans are exhausted
        for (uint8 i = 0; i < 3; i++) {
            vm.prank(relayer);
            escrow.chargeScan(user);
        }
        vm.prank(user);
        escrow.deposit(DEPOSIT);

        vm.prank(user2); // random caller
        vm.expectRevert(WalletGuardEscrow.NotRelayer.selector);
        escrow.chargeScan(user);
    }

    function test_OwnerCanSetFee() public {
        vm.prank(owner);
        escrow.setScanFee(1_000_000);
        assertEq(escrow.scanFee(), 1_000_000);
    }

    function test_NonOwnerCannotSetFee() public {
        vm.prank(user);
        vm.expectRevert();
        escrow.setScanFee(1_000_000);
    }

    // ── Revenue collection ────────────────────────────────────────────────────

    function test_CollectRevenue() public {
        // Setup: exhaust free scans, deposit, do paid scan
        for (uint8 i = 0; i < 3; i++) { vm.prank(relayer); escrow.chargeScan(user); }
        vm.prank(user); escrow.deposit(DEPOSIT);
        vm.prank(relayer); escrow.chargeScan(user);

        uint256 revBefore = usdc.balanceOf(owner);
        vm.prank(owner);
        escrow.collectRevenue(owner);

        assertEq(usdc.balanceOf(owner), revBefore + SCAN_FEE);
        assertEq(escrow.protocolRevenue(), 0);
    }

    function test_CollectRevenueZeroReverts() public {
        vm.prank(owner);
        vm.expectRevert(WalletGuardEscrow.NoRevenue.selector);
        escrow.collectRevenue(owner);
    }

    // ── Total scans tracking ──────────────────────────────────────────────────

    function test_TotalScansTracked() public {
        vm.prank(relayer); escrow.chargeScan(user);
        vm.prank(relayer); escrow.chargeScan(user);
        assertEq(escrow.totalScans(user), 2);
    }
}
