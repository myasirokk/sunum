"use client";
import { useEffect } from "react";
export default function PwaRegistration() {
  useEffect(() => {
    if (
      process.env.NODE_ENV === "production" &&
      window.isSecureContext &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => console.warn("Çevrimdışı sayfa etkinleştirilemedi."));
    }
  }, []);
  return null;
}
