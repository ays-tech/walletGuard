"use client";
import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Tiny component — only job is to redirect when wallet connects
// Loaded via dynamic({ ssr: false }) so wagmi hooks are safe here
export default function AutoRedirect() {
  const { isConnected } = useAccount();
  const router = useRouter();

  useEffect(() => {
    if (isConnected) router.push("/dashboard");
  }, [isConnected, router]);

  return null;
}