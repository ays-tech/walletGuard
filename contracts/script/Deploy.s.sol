// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;


import {Script, console} from "forge-std/Script.sol";
import {WalletGuardEscrow} from "../src/WalletGuardEscrow.sol";

contract DeployScript is Script {
    // Base Sepolia USDC
    address constant USDC    = 0x036CbD53842c5426634e7929541eC2318f3dCF7e;
    uint256 constant SCAN_FEE = 500_000; // 0.50 USDC

    function run() external {
        uint256 deployerPk = vm.envUint("DEPLOYER_PK");
        address deployer   = vm.addr(deployerPk);
        address relayer    = vm.envOr("RELAYER_ADDRESS", deployer);

        console.log("Deployer:", deployer);
        console.log("Relayer:", relayer);

        vm.startBroadcast(deployerPk);
        WalletGuardEscrow escrow = new WalletGuardEscrow(
            USDC,
            relayer,
            SCAN_FEE,
            deployer
        );
        vm.stopBroadcast();

        console.log("WalletGuardEscrow deployed at:", address(escrow));
        console.log("Scan fee: 0.50 USDC");
    }
}