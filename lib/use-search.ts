"use client";
import { useSyncExternalStore } from "react";

const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
};

/** The page's query string, read without a setState-in-effect round trip. Empty on the server. */
export function useSearchString(): string {
  return useSyncExternalStore(subscribe, () => window.location.search, () => "");
}

export function useSearch(): URLSearchParams {
  return new URLSearchParams(useSearchString());
}

/** True when the visitor is on Apple hardware (for the keyboard hint). Defaults to true on the server. */
export function useIsMac(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent),
    () => true,
  );
}
