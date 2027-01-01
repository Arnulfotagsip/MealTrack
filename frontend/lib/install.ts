"use client";
import { useSyncExternalStore } from "react";

interface InstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}
declare global {
  interface Window {
    installPrompt?: InstallPromptEvent | null;
    appInstalled?: boolean;
  }
}

export type InstallStatus = "unknown" | "installed" | "ready" | "ios" | "manual";

const subscribe = (listener: () => void) => {
  window.addEventListener("installchange", listener);
  return () => window.removeEventListener("installchange", listener);
};

// iPads report themselves as Macs, but Macs have no touch screen.
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

function getStatus(): InstallStatus {
  if (window.appInstalled || matchMedia("(display-mode: standalone)").matches || ("standalone" in navigator && navigator.standalone === true)) return "installed";
  if (window.installPrompt) return "ready";
  return isIOS() ? "ios" : "manual";
}

async function install() {
  const event = window.installPrompt;
  if (!event) return;
  // The browser allows each offer to be used once.
  window.installPrompt = null;
  await event.prompt();
  window.dispatchEvent(new Event("installchange"));
}

export function useInstall() {
  const status = useSyncExternalStore<InstallStatus>(subscribe, getStatus, () => "unknown");
  return { status, install };
}
