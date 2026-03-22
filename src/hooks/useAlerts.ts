"use client";
import { useEffect, useRef, useCallback, useState } from "react";
import { getAlertSettings, saveAlertSettings, getWatchedWallets, updateWatchedWallet, type AlertSettings } from "@/lib/storage";

export interface Alert {
  id: string;
  walletAddress: string;
  walletLabel: string;
  oldScore: number;
  newScore: number;
  riskLabel: string;
  triggeredAt: number;
  read: boolean;
}

export function useAlerts() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [settings, setSettings] = useState<AlertSettings>(getAlertSettings());
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const requestPushPermission = useCallback(async (): Promise<boolean> => {
    if (!("Notification" in window)) return false;
    if (Notification.permission === "granted") return true;
    const result = await Notification.requestPermission();
    return result === "granted";
  }, []);

  const sendPushNotification = useCallback((alert: Alert) => {
    if (!("Notification" in window) || Notification.permission !== "granted") return;
    const direction = alert.newScore > alert.oldScore ? "increased" : "decreased";
    new Notification("WalletGuard Risk Alert", {
      body: `${alert.walletLabel} risk score ${direction} from ${alert.oldScore} to ${alert.newScore} (${alert.riskLabel})`,
      icon: "/favicon.ico",
      tag: alert.id,
    });
  }, []);

  const checkWallets = useCallback(async () => {
    const wallets = getWatchedWallets();
    if (wallets.length === 0) return;

    const currentSettings = getAlertSettings();
    if (!currentSettings.enabled) return;

    const newAlerts: Alert[] = [];

    for (const wallet of wallets) {
      try {
        const res = await fetch("/api/scan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ walletAddress: wallet.address, chainId: 84532 }),
        });
        if (!res.ok) continue;
        const data = await res.json();
        const newScore: number = data.riskScore;

        if (
          wallet.lastScore !== null &&
          Math.abs(newScore - wallet.lastScore) >= currentSettings.threshold
        ) {
          const alert: Alert = {
            id: `${wallet.address}-${Date.now()}`,
            walletAddress: wallet.address,
            walletLabel: wallet.label,
            oldScore: wallet.lastScore,
            newScore,
            riskLabel: data.riskLabel,
            triggeredAt: Date.now(),
            read: false,
          };
          newAlerts.push(alert);
          if (currentSettings.pushEnabled) sendPushNotification(alert);
        }

        updateWatchedWallet(wallet.address, {
          lastScore: newScore,
          lastScannedAt: Date.now(),
        });
      } catch { /* skip failed wallet */ }
    }

    if (newAlerts.length > 0) {
      setAlerts(prev => [...newAlerts, ...prev].slice(0, 50));
    }
  }, [sendPushNotification]);

  // Start/stop interval based on settings
  useEffect(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    if (settings.enabled) {
      intervalRef.current = setInterval(checkWallets, settings.intervalMinutes * 60 * 1000);
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [settings.enabled, settings.intervalMinutes, checkWallets]);

  const updateSettings = useCallback((updates: Partial<AlertSettings>) => {
    saveAlertSettings(updates);
    setSettings(prev => ({ ...prev, ...updates }));
  }, []);

  const dismissAlert = useCallback((id: string) => {
    setAlerts(prev => prev.map(a => a.id === id ? { ...a, read: true } : a));
  }, []);

  const unreadCount = alerts.filter(a => !a.read).length;

  return { alerts, unreadCount, settings, updateSettings, requestPushPermission, dismissAlert, checkWallets };
}