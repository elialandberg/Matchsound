import { useEffect, useState } from "react";
import { CloudDownload, Download, HardDrive, Smartphone } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const STORAGE_KEY = "matchsound-first-run-guide-v1";

export function FirstRunGuide() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      if (!localStorage.getItem(STORAGE_KEY)) setOpen(true);
    } catch {
      setOpen(true);
    }
  }, []);

  const dismiss = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "seen");
    } catch {
      // The guide can still be dismissed for this visit when storage is unavailable.
    }
    setOpen(false);
  };

  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="max-w-[calc(100vw-2rem)] rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-3xl tracking-wide">
            Welcome to MatchSound
          </AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div className="space-y-3 text-left text-sm text-muted-foreground">
              <p className="flex gap-3">
                <CloudDownload className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                Open MatchSound with an internet connection the first time so it can be saved for
                offline use.
              </p>
              <p className="flex gap-3">
                <Download className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                Install it on your home screen before importing sounds.
              </p>
              <p className="flex gap-3">
                <HardDrive className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                Your sounds are stored only on this device. No account is needed.
              </p>
              <p className="flex gap-3">
                <Smartphone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                Your library does not transfer automatically to another phone. Use Settings →
                Backup to move a copy yourself.
              </p>
            </div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogAction onClick={dismiss} className="h-12 font-condensed text-lg uppercase">
            Got it
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
