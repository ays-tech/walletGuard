# Smart Wallet Guard

AI-powered DeFi risk scanner & auto-fixer on Base. Scan Aerodrome LP positions, get a Claude AI risk score, simulate fixes via Tenderly, and execute via ERC-4337.

---

## Quick Start

### 1. Clone & install

```bash
git clone  the repo
cd wallet-guard
npm install
```

### 2. Environment

```bash
cp .env.example .env.local
# Fill in all values — see .env.example for details
```

### 3. Deploy the escrow contract

```bash
cd contracts

# Install Foundry (if needed)
curl -L https://foundry.paradigm.xyz | bash && foundryup

# Install OpenZeppelin
forge install OpenZeppelin/openzeppelin-contracts

# Run tests
forge test -v

# Deploy to Base Sepolia
forge script script/Deploy.s.sol \
  --rpc-url $BASE_SEPOLIA_RPC \
  --private-key $DEPLOYER_PK \
  --broadcast \
  --verify

# Copy the printed contract address into .env.local:
# NEXT_PUBLIC_ESCROW_ADDRESS=0x...
```

### 4. Run the app

```bash
cd ..
npm run dev
# → http://localhost:3000
```

---

## Architecture

```
wallet-guard/
├── contracts/
│   ├── src/
│   │   └── WalletGuardEscrow.sol     ← Subscription escrow (Foundry)
│   ├── test/
│   │   └── WalletGuardEscrow.t.sol   ← Full test suite
│   └── script/
│       └── Deploy.s.sol              ← Deployment script
└── src/
    ├── app/
    │   ├── page.tsx                  ← Landing page
    │   ├── dashboard/page.tsx        ← Main dashboard
    │   ├── providers.tsx             ← wagmi + RainbowKit
    │   └── api/
    │       ├── scan/route.ts         ← Aerodrome fetch + Claude AI scoring
    │       ├── simulate/route.ts     ← Tenderly simulation (+ fallback)
    │       └── charge/route.ts       ← Relayer: calls escrow.chargeScan()
    ├── components/ui/
    │   ├── RiskDial.tsx              ← SVG risk score dial
    │   ├── SeverityBadge.tsx         ← Risk level badge
    │   └── SimulationModal.tsx       ← Before/after simulation modal
    ├── hooks/
    │   ├── useScan.ts                ← Scan state + API call
    │   └── useSimulate.ts            ← Simulation state + API call
    ├── lib/
    │   ├── wagmi.ts                  ← wagmi config + chain constants
    │   ├── escrowAbi.ts              ← Contract ABI
    │   └── aerodrome.ts              ← On-chain position fetching
    └── types/index.ts                ← Shared TypeScript types
```

---

## Key Contracts

| Contract | Network | Address |
|----------|---------|---------|
| WalletGuardEscrow | Base Sepolia | _deploy & paste here_ |
| USDC | Base Sepolia | `0x036CbD53842c5426634e7929541eC2318f3dCF7e` |
| Aerodrome Factory | Base Sepolia | `0x5e7BB104d84c7CB9B682AaC2F3d509f2F406809` |

---

## Services Needed

| Service | Purpose | Free Tier |
|---------|---------|-----------|
| [Anthropic](https://console.anthropic.com) | AI risk scoring | Yes (credits) |
| [Pimlico](https://pimlico.io) | ERC-4337 bundler | Yes |
| [Tenderly](https://tenderly.co) | TX simulation | Yes |
| [WalletConnect](https://cloud.walletconnect.com) | Wallet modal | Yes |
| Base Sepolia RPC | `https://sepolia.base.org` | Free (public) |

---

## Subscription Model

```
First 3 scans → FREE (on-chain counter in escrow)
After 3 scans → Pay-per-scan (0.50 USDC / scan from escrow balance)
Cancel anytime → withdrawBalance() returns full remaining USDC
```

## Simulation Flow

```
User clicks action → POST /api/simulate
  ├─ Tenderly Virtual TestNet fork → exact before/after delta
  └─ Fallback: estimated numbers (if no Tenderly key)
User confirms → ERC-4337 UserOperation via Pimlico bundler

more updates coming sooon
```
