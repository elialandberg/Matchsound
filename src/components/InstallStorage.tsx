import { Link } from "@tanstack/react-router";
import { CheckCircle2, Download, HardDrive, Info, ShieldCheck, TriangleAlert } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { useInstallStatus, useStorageStatus } from "@/lib/install-status";

export function InstallNotice() {
  const status = useInstallStatus();
  if (status !== "browser") return null;

  return (
    <Link
      to="/settings"
      className="flex shrink-0 items-center gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-xs text-muted-foreground active:bg-accent"
    >
      <Download className="size-4 shrink-0 text-primary" aria-hidden />
      <span>
        MatchSound is not installed.{" "}
        <strong className="text-foreground">Install before importing.</strong>
      </span>
      <span className="ml-auto shrink-0 font-condensed font-bold uppercase text-primary">How</span>
    </Link>
  );
}

export function InstallStorageSettings() {
  const installStatus = useInstallStatus();
  const { status: storageStatus, request } = useStorageStatus();

  return (
    <div className="space-y-5">
      <section aria-labelledby="install-heading" className="rounded-2xl bg-surface p-4">
        <h2
          id="install-heading"
          className="flex items-center gap-2 font-display text-2xl tracking-wide"
        >
          <Download className="size-5 text-primary" aria-hidden />
          Installation
        </h2>
        <p className="mt-2 flex items-start gap-2 text-sm">
          {installStatus === "installed" ? (
            <>
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <span>MatchSound is running as an installed app.</span>
            </>
          ) : (
            <>
              <Info className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden />
              <span>
                {installStatus === "browser"
                  ? "MatchSound is running in a browser. Install it before importing your sounds."
                  : "Checking whether MatchSound is installed…"}
              </span>
            </>
          )}
        </p>

        <Accordion type="single" collapsible className="mt-2">
          <AccordionItem value="android">
            <AccordionTrigger className="font-condensed text-lg font-bold uppercase tracking-wide">
              Android
            </AccordionTrigger>
            <AccordionContent>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                <li>Open MatchSound in Chrome with an internet connection.</li>
                <li>Tap the browser menu (⋮), then “Add to Home screen” or “Install app”.</li>
                <li>Confirm, then open MatchSound from its home-screen icon.</li>
              </ol>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="iphone">
            <AccordionTrigger className="font-condensed text-lg font-bold uppercase tracking-wide">
              iPhone
            </AccordionTrigger>
            <AccordionContent>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                <li>Open MatchSound in Safari with an internet connection.</li>
                <li>Tap Share, then “Add to Home Screen”.</li>
                <li>Tap Add, then open MatchSound from its home-screen icon before importing.</li>
              </ol>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="computer">
            <AccordionTrigger className="font-condensed text-lg font-bold uppercase tracking-wide">
              Computer
            </AccordionTrigger>
            <AccordionContent>
              <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
                <li>Open MatchSound in Chrome or Edge with an internet connection.</li>
                <li>
                  Click the install icon in the address bar, or open the browser menu and choose
                  “Install MatchSound”.
                </li>
                <li>Confirm Install and launch the installed app.</li>
              </ol>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </section>

      <section aria-labelledby="storage-heading" className="rounded-2xl bg-surface p-4">
        <h2
          id="storage-heading"
          className="flex items-center gap-2 font-display text-2xl tracking-wide"
        >
          <HardDrive className="size-5 text-primary" aria-hidden />
          Local storage
        </h2>
        <div className="mt-3 flex items-start gap-2 text-sm" role="status">
          {storageStatus === "persistent" ? (
            <>
              <ShieldCheck className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
              <p>
                <strong className="block text-primary">Permanent storage granted</strong>
                The browser has agreed to protect this library from automatic storage cleanup.
              </p>
            </>
          ) : storageStatus === "not-persistent" ? (
            <>
              <TriangleAlert className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
              <p>
                <strong className="block text-warning">Permanent storage not granted</strong>
                Your sounds remain on this device, but the browser may remove them if it needs
                space.
              </p>
            </>
          ) : storageStatus === "unsupported" ? (
            <>
              <Info className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden />
              <p>
                <strong className="block text-warning">Storage protection unavailable</strong>
                This browser does not support permanent storage requests. Sounds are still stored
                locally.
              </p>
            </>
          ) : (
            <p className="text-muted-foreground">Checking storage protection…</p>
          )}
        </div>
        {storageStatus === "not-persistent" && (
          <button
            type="button"
            onClick={() => void request()}
            className="mt-4 h-11 w-full rounded-xl bg-secondary px-3 font-condensed text-lg font-bold uppercase tracking-wide text-secondary-foreground active:bg-accent"
          >
            Request permanent storage
          </button>
        )}
        <p className="mt-4 rounded-xl border border-warning/40 bg-warning/10 p-3 text-xs text-muted-foreground">
          Clearing browser data, uninstalling the app or changing devices can delete the library.
          Keep a ZIP backup in a safe place. No sounds are uploaded anywhere.
        </p>
      </section>
    </div>
  );
}
