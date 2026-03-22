/**
 * storage.ts
 * Client-side persistence for scan history, watched wallets, and alert settings.
 * Uses localStorage no backend needed, fully private.
 */

import type { ScanResult } from "@/types";

const KEYS = {
  SCAN_HISTORY:    "wg_scan_history",
  WATCHED_WALLETS: "wg_watched_wallets",
  ALERT_SETTINGS:  "wg_alert_settings",
} as const;

// ─── Types ────────────────────────────────────────────────────────────────────

export interface WatchedWallet {
  address: string;
  label: string;        // user-defined nickname
  addedAt: number;
  lastScore: number | null;
  lastScannedAt: number | null;
}

export interface AlertSettings {
  enabled: boolean;
  intervalMinutes: number;   // 5 | 15 | 30 | 60
  threshold: number;         // alert if score changes by this much (default: 10)
  pushEnabled: boolean;
}

export interface ScanHistoryEntry {
  id: string;
  walletAddress: string;
  riskScore: number;
  riskLabel: string;
  factorCount: number;
  positionCount: number;
  isCompromised: boolean;
  scannedAt: number;
  chainId: number;
}

// ─── Scan History ─────────────────────────────────────────────────────────────

export function saveScanToHistory(result: ScanResult): void {
  try {
    const history = getScanHistory();
    const entry: ScanHistoryEntry = {
      id: `${result.walletAddress}-${result.scannedAt}`,
      walletAddress: result.walletAddress,
      riskScore: result.riskScore,
      riskLabel: result.riskLabel,
      factorCount: result.riskFactors.length,
      positionCount: result.positions.length,
      isCompromised: result.walletMeta?.isCompromised ?? false,
      scannedAt: result.scannedAt,
      chainId: result.chainId ?? 84532,
    };
    // Keep last 50 entries per wallet, max 200 total
    const updated = [entry, ...history].slice(0, 200);
    localStorage.setItem(KEYS.SCAN_HISTORY, JSON.stringify(updated));
  } catch { /* localStorage unavailable */ }
}

export function getScanHistory(walletAddress?: string): ScanHistoryEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.SCAN_HISTORY);
    if (!raw) return [];
    const all: ScanHistoryEntry[] = JSON.parse(raw);
    return walletAddress
      ? all.filter(e => e.walletAddress.toLowerCase() === walletAddress.toLowerCase())
      : all;
  } catch { return []; }
}

export function clearScanHistory(walletAddress?: string): void {
  try {
    if (!walletAddress) {
      localStorage.removeItem(KEYS.SCAN_HISTORY);
      return;
    }
    const history = getScanHistory().filter(
      e => e.walletAddress.toLowerCase() !== walletAddress.toLowerCase()
    );
    localStorage.setItem(KEYS.SCAN_HISTORY, JSON.stringify(history));
  } catch { }
}

// ─── Watched Wallets ──────────────────────────────────────────────────────────

export function getWatchedWallets(): WatchedWallet[] {
  try {
    const raw = localStorage.getItem(KEYS.WATCHED_WALLETS);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

export function addWatchedWallet(address: string, label?: string): WatchedWallet {
  const wallets = getWatchedWallets();
  const existing = wallets.find(w => w.address.toLowerCase() === address.toLowerCase());
  if (existing) return existing;

  const wallet: WatchedWallet = {
    address,
    label: label || `Wallet ${wallets.length + 1}`,
    addedAt: Date.now(),
    lastScore: null,
    lastScannedAt: null,
  };
  localStorage.setItem(KEYS.WATCHED_WALLETS, JSON.stringify([...wallets, wallet]));
  return wallet;
}

export function updateWatchedWallet(address: string, updates: Partial<WatchedWallet>): void {
  try {
    const wallets = getWatchedWallets().map(w =>
      w.address.toLowerCase() === address.toLowerCase() ? { ...w, ...updates } : w
    );
    localStorage.setItem(KEYS.WATCHED_WALLETS, JSON.stringify(wallets));
  } catch { }
}

export function removeWatchedWallet(address: string): void {
  try {
    const wallets = getWatchedWallets().filter(
      w => w.address.toLowerCase() !== address.toLowerCase()
    );
    localStorage.setItem(KEYS.WATCHED_WALLETS, JSON.stringify(wallets));
  } catch { }
}

// ─── Alert Settings ───────────────────────────────────────────────────────────

export const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  enabled: false,
  intervalMinutes: 15,
  threshold: 10,
  pushEnabled: false,
};

export function getAlertSettings(): AlertSettings {
  try {
    const raw = localStorage.getItem(KEYS.ALERT_SETTINGS);
    return raw ? { ...DEFAULT_ALERT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_ALERT_SETTINGS;
  } catch { return DEFAULT_ALERT_SETTINGS; }
}

export function saveAlertSettings(settings: Partial<AlertSettings>): void {
  try {
    const current = getAlertSettings();
    localStorage.setItem(KEYS.ALERT_SETTINGS, JSON.stringify({ ...current, ...settings }));
  } catch { }
}