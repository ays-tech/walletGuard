import { NextRequest, NextResponse } from "next/server";
import { createWalletClient, createPublicClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "wagmi/chains";
import { ESCROW_ABI } from "@/lib/escrowAbi";

const ESCROW_ADDRESS = process.env.NEXT_PUBLIC_ESCROW_ADDRESS as `0x${string}`;
const RELAYER_PK     = process.env.RELAYER_PRIVATE_KEY as `0x${string}`;

export async function POST(req: NextRequest) {
  try {
    // Verify internal secret to prevent abuse
    const authHeader = req.headers.get("x-internal-secret");
    if (authHeader !== process.env.INTERNAL_SECRET) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { userAddress } = await req.json();
    if (!userAddress) return NextResponse.json({ error: "Missing userAddress" }, { status: 400 });

    if (!RELAYER_PK || !ESCROW_ADDRESS) {
      return NextResponse.json({ error: "Relayer not configured" }, { status: 500 });
    }

    const account = privateKeyToAccount(RELAYER_PK);
    const walletClient = createWalletClient({
      account,
      chain: baseSepolia,
      transport: http(process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC || "https://sepolia.base.org"),
    });

    const publicClient = createPublicClient({
      chain: baseSepolia,
      transport: http(process.env.NEXT_PUBLIC_BASE_SEPOLIA_RPC || "https://sepolia.base.org"),
    });

    // Check canScan before charging
    const canScan = await publicClient.readContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "canScan",
      args: [userAddress as `0x${string}`],
    });

    if (!canScan) {
      return NextResponse.json({ error: "User cannot scan — no free scans or insufficient balance" }, { status: 402 });
    }

    const hash = await walletClient.writeContract({
      address: ESCROW_ADDRESS,
      abi: ESCROW_ABI,
      functionName: "chargeScan",
      args: [userAddress as `0x${string}`],
    });

    return NextResponse.json({ success: true, txHash: hash });
  } catch (err) {
    console.error("/api/charge error:", err);
    return NextResponse.json({ error: "Charge failed" }, { status: 500 });
  }
}
