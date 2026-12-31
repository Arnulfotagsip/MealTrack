"use client";
import { useSyncExternalStore } from "react";

/** Display preferences for this device only. Meal data is never kept in the browser. */
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};
const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Private browsing can refuse storage; the preference just isn't remembered.
  }
  listeners.forEach((listener) => listener());
};

export type Theme = "light" | "dark" | "system";

export function useTheme() {
  const stored = useSyncExternalStore(subscribe, () => read("theme"), () => null);
  const theme: Theme = stored === "light" || stored === "dark" ? stored : "system";
  const setTheme = (next: Theme) => {
    write("theme", next);
    window.dispatchEvent(new Event("themechange"));
  };
  return { theme, setTheme };
}

export function useSidebarCollapsed() {
  const collapsed = useSyncExternalStore(subscribe, () => read("sidebar") === "collapsed", () => false);
  return [collapsed, () => write("sidebar", collapsed ? "open" : "collapsed")] as const;
}
