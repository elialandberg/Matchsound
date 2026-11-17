import type { ReactNode } from "react";
import { WifiOff } from "lucide-react";

import { useOnline } from "@/hooks/use-online";

export function OfflineBadge() {
  const online = useOnline();
  if (online) return null;
  return (
    <span
      role="status"
      className="inline-flex items-center gap-1 rounded-full bg-warning px-2 py-0.5 font-condensed text-xs font-bold uppercase tracking-wide text-warning-foreground"
    >
      <WifiOff className="size-3.5" aria-hidden />
      Offline
    </span>
  );
}

export function AppHeader({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 px-4 pt-[env(safe-area-inset-top)]">
      <div className="flex min-w-0 items-center gap-2">{left}</div>
      <div className="flex items-center gap-2">
        <OfflineBadge />
        {right}
      </div>
    </header>
  );
}

export function Wordmark() {
  return (
    <span className="flex flex-col leading-none">
      <span className="font-display text-3xl leading-none tracking-wide">
        Match<span className="text-primary">Sound</span>
      </span>
      <span className="mt-1 font-condensed text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
        SSK - F13
      </span>
    </span>
  );
}
