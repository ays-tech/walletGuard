"use client";
import dynamic from "next/dynamic";

const ConnectButtonInner = dynamic(() => import("./ConnectButtonInner"), { ssr: false });

export function ConnectButton() {
  return <ConnectButtonInner />;
}