import { createConfig, http } from "wagmi";
import { base, baseSepolia } from "wagmi/chains";
import { injected, walletConnect } from "wagmi/connectors";

export const ESCROW_ADDRESS = (
  process.env.NEXT_PUBLIC_ESCROW_ADDRESS ||
  "0x0000000000000000000000000000000000000000"
) as `0x${string}`;

export const USDC_ADDRESS =
  "0x036CbD53842c5426634e7929541eC2318f3dCF7e" as `0x${string}`;

// Config is created lazily — only called in the browser, never on the server
let _config: ReturnType<typeof createConfig> | null = null;

export function getConfig() {
  if (typeof window === "undefined") {
    throw new Error("wagmi config accessed on server — use getConfig() only in client components");
  }
  if (_config) return _config;

  _config = createConfig({
    chains: [base, baseSepolia],
    connectors: [
      injected(),
      walletConnect({
        projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "demo",
      }),
    ],
    transports: {
      [base.id]:        http(process.env.NEXT_PUBLIC_BASE_RPC        || "https://mainnet.base.org"),
      [baseSepolia.id]: http(process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC || "https://sepolia.base.org"),
    },
  });

  return _config;
}