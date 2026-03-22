"use client";
import { useState, useCallback, useEffect } from "react";
import {
  getWatchedWallets,
  addWatchedWallet,
  removeWatchedWallet,
  updateWatchedWallet,
  type WatchedWallet,
} from "@/lib/storage";

export function useWallets() {
  const [wallets, setWallets] = useState<WatchedWallet[]>([]);
  const [activeAddress, setActiveAddress] = useState<string | null>(null);

  useEffect(() => {
    const w = getWatchedWallets();
    setWallets(w);
    if (w.length > 0 && !activeAddress) setActiveAddress(w[0].address);
  }, []);

  const addWallet = useCallback((address: string, label?: string) => {
    const wallet = addWatchedWallet(address, label);
    setWallets(getWatchedWallets());
    setActiveAddress(address);
    return wallet;
  }, []);

  const removeWallet = useCallback((address: string) => {
    removeWatchedWallet(address);
    const remaining = getWatchedWallets();
    setWallets(remaining);
    if (activeAddress?.toLowerCase() === address.toLowerCase()) {
      setActiveAddress(remaining[0]?.address ?? null);
    }
  }, [activeAddress]);

  const updateLabel = useCallback((address: string, label: string) => {
    updateWatchedWallet(address, { label });
    setWallets(getWatchedWallets());
  }, []);

  const refreshWallets = useCallback(() => {
    setWallets(getWatchedWallets());
  }, []);

  return { wallets, activeAddress, setActiveAddress, addWallet, removeWallet, updateLabel, refreshWallets };
}