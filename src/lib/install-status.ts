import { useEffect, useState } from "react";

export type InstallStatus = "installed" | "browser";
export type StorageStatus = "checking" | "persistent" | "not-persistent" | "unsupported";

function detectInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: window-controls-overlay)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

export function useInstallStatus(): InstallStatus | null {
  const [status, setStatus] = useState<InstallStatus | null>(null);

  useEffect(() => {
    const standalone = window.matchMedia("(display-mode: standalone)");
    const update = () => setStatus(detectInstalled() ? "installed" : "browser");
    update();
    standalone.addEventListener("change", update);
    window.addEventListener("appinstalled", update);
    return () => {
      standalone.removeEventListener("change", update);
      window.removeEventListener("appinstalled", update);
    };
  }, []);

  return status;
}

export function useStorageStatus() {
  const [status, setStatus] = useState<StorageStatus>("checking");

  const refresh = async () => {
    if (!navigator.storage?.persisted || !navigator.storage?.persist) {
      setStatus("unsupported");
      return "unsupported" as const;
    }
    try {
      const persistent = await navigator.storage.persisted();
      setStatus(persistent ? "persistent" : "not-persistent");
      return persistent ? ("persistent" as const) : ("not-persistent" as const);
    } catch {
      setStatus("unsupported");
      return "unsupported" as const;
    }
  };

  const request = async () => {
    if (!navigator.storage?.persist) {
      setStatus("unsupported");
      return "unsupported" as const;
    }
    try {
      const granted = await navigator.storage.persist();
      setStatus(granted ? "persistent" : "not-persistent");
      return granted ? ("persistent" as const) : ("not-persistent" as const);
    } catch {
      setStatus("not-persistent");
      return "not-persistent" as const;
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  return { status, request, refresh };
}
