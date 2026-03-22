import { createConfig, http } from "wagmi";
import { base, baseSepolia } from "wagmi/chains";
import { injected, walletConnect } from "wagmi/connectors";

export const ESCROW_ADDRESS = "0x0000000000000000000000000000000000000000" as `0x${string}`;
export const USDC_ADDRESS   = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" as `0x${string}`;

let _config: ReturnType<typeof createConfig> | null = null;

export function getConfig() {
  if (typeof window === "undefined") throw new Error("getConfig() is client-only");
  if (_config) return _config;
  _config = createConfig({
    chains: [base, baseSepolia],
    connectors: [
      injected(),
      walletConnect({ projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "demo" }),
    ],
    transports: {
      [base.id]:        http(process.env.NEXT_PUBLIC_BASE_RPC        || "https://mainnet.base.org"),
      [baseSepolia.id]: http(process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC || "https://sepolia.base.org"),
    },
  });
  return _config;
}