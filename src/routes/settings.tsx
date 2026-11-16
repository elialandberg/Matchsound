import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { AppHeader } from "@/components/AppHeader";
import { BackupSettings } from "@/components/BackupSettings";
import { InstallStorageSettings } from "@/components/InstallStorage";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings & Backup — MatchSound" },
      {
        name: "description",
        content:
          "Install MatchSound, protect local sound storage, and export or restore an offline ZIP backup.",
      },
      { property: "og:title", content: "Settings & Backup — MatchSound" },
      {
        property: "og:description",
        content:
          "Install MatchSound, protect local sound storage, and export or restore an offline ZIP backup.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <AppHeader
        left={
          <>
            <Link
              to="/"
              aria-label="Back to soundboard"
              className="inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground active:bg-accent"
            >
              <ArrowLeft className="size-6" />
            </Link>
            <h1 className="font-display text-3xl leading-none tracking-wide">Settings</h1>
          </>
        }
      />
      <main className="flex flex-1 flex-col gap-5 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <InstallStorageSettings />
        <BackupSettings />
      </main>
    </div>
  );
}
