"use client";

import { useEffect } from "react";

export function PWAInstallBanner() {
  useEffect(() => {
    // Unregister legacy service workers so redeploys never serve stale HTML/CSS hashes
    if (typeof window !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          registrations.forEach((registration) => {
            registration.unregister().catch(() => {});
          });
        })
        .catch(() => {});
    }

    if (typeof window !== "undefined" && "caches" in window) {
      caches
        .keys()
        .then((keys) => {
          keys
            .filter((key) => key.startsWith("taqwalens-pwa-"))
            .forEach((key) => {
              caches.delete(key).catch(() => {});
            });
        })
        .catch(() => {});
    }
  }, []);

  // Auto-popup floating banner disabled so it never overlaps page content or the footer
  return null;
}
