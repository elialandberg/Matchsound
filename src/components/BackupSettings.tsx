import { useRef, useState } from "react";
import { AlertTriangle, ArchiveRestore, Download, FileArchive, Loader2 } from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { CATEGORIES } from "@/lib/categories";
import {
  backupFileName,
  createLibraryBackup,
  readLibraryBackup,
  type BackupPlan,
} from "@/lib/library-backup";
import { stopAll } from "@/lib/player";
import { isQuotaError, type SoundRecord } from "@/lib/sound-db";
import { restoreSoundLibrary, useSoundLibrary } from "@/lib/sound-store";

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function BackupSettings() {
  const { sounds } = useSoundLibrary();
  const [exporting, setExporting] = useState(false);
  const [reading, setReading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [plan, setPlan] = useState<BackupPlan | null>(null);
  const [sourceName, setSourceName] = useState("");
  const [mode, setMode] = useState<"add" | "replace">("add");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const exportLibrary = async () => {
    setExporting(true);
    setError(null);
    try {
      const bytes = await createLibraryBackup(sounds);
      const copy = bytes.slice().buffer as ArrayBuffer;
      const url = URL.createObjectURL(new Blob([copy], { type: "application/zip" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = backupFileName();
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(
        `Backup created with ${sounds.length} ${sounds.length === 1 ? "sound" : "sounds"}`,
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : "The backup could not be created.";
      setError(message);
      toast.error(message);
    } finally {
      setExporting(false);
    }
  };

  const chooseBackup = async (file: File | undefined) => {
    if (!file) return;
    setReading(true);
    setError(null);
    setPlan(null);
    try {
      const nextPlan = await readLibraryBackup(await file.arrayBuffer());
      setPlan(nextPlan);
      setSourceName(file.name);
      setMode("add");
    } catch (err) {
      setError(err instanceof Error ? err.message : "The backup could not be read.");
    } finally {
      setReading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const restore = async () => {
    if (!plan) return;
    setRestoring(true);
    setError(null);
    stopAll();
    try {
      // Adding never overwrites an existing internal sound id, even from the same backup.
      const records: SoundRecord[] = plan.records.map((record) => ({
        ...record,
        id: mode === "add" ? newId() : record.id,
      }));
      await restoreSoundLibrary(records, mode);
      toast.success(
        `${mode === "replace" ? "Library replaced" : "Backup added"} · ${records.length} ${records.length === 1 ? "sound" : "sounds"} restored`,
      );
      setPlan(null);
      setSourceName("");
    } catch (err) {
      const message = isQuotaError(err)
        ? "Not enough storage space. Nothing was restored and your previous library is unchanged."
        : err instanceof Error
          ? `${err.message} Your previous library is unchanged.`
          : "The restore failed. Your previous library is unchanged.";
      setError(message);
      toast.error("Restore failed — previous library unchanged");
    } finally {
      setRestoring(false);
    }
  };

  return (
    <section aria-labelledby="backup-heading" className="rounded-2xl bg-surface p-4">
      <h2
        id="backup-heading"
        className="flex items-center gap-2 font-display text-2xl tracking-wide"
      >
        <FileArchive className="size-5 text-primary" aria-hidden />
        Backup
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Save all audio files, categories and library settings in one ZIP. Everything stays on this
        device — no cloud or server is used.
      </p>

      <h3 className="mt-5 font-condensed text-lg font-bold uppercase tracking-wide">
        Export library
      </h3>
      <button
        type="button"
        disabled={exporting || restoring}
        onClick={() => void exportLibrary()}
        className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-condensed text-lg font-bold uppercase tracking-wide text-primary-foreground active:translate-y-0.5 disabled:opacity-60"
      >
        {exporting ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : (
          <Download className="size-5" aria-hidden />
        )}
        {exporting
          ? "Creating ZIP…"
          : `Export ${sounds.length} ${sounds.length === 1 ? "sound" : "sounds"}`}
      </button>

      <div className="my-5 border-t border-border" />

      <h3 className="font-condensed text-lg font-bold uppercase tracking-wide">Restore library</h3>
      <input
        ref={inputRef}
        type="file"
        accept=".zip,application/zip"
        className="sr-only"
        aria-label="Choose MatchSound backup ZIP"
        onChange={(event) => void chooseBackup(event.target.files?.[0])}
      />
      <button
        type="button"
        disabled={reading || restoring || exporting}
        onClick={() => inputRef.current?.click()}
        className="mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-secondary font-condensed text-lg font-bold uppercase tracking-wide text-secondary-foreground active:bg-accent disabled:opacity-60"
      >
        {reading ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : (
          <ArchiveRestore className="size-5" aria-hidden />
        )}
        {reading ? "Checking backup…" : "Choose backup ZIP"}
      </button>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-destructive/60 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {error}
        </p>
      )}

      {plan && (
        <div className="mt-4 rounded-xl border border-border bg-surface-raised p-3">
          <p className="break-all text-sm font-semibold">{sourceName}</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Valid backup · {plan.records.length} {plan.records.length === 1 ? "sound" : "sounds"}
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {CATEGORIES.map((category) => (
              <li key={category.id} className="flex justify-between gap-3">
                <span>{category.label}</span>
                <strong>{plan.counts[category.id]}</strong>
              </li>
            ))}
          </ul>

          <RadioGroup
            value={mode}
            onValueChange={(value) => setMode(value === "replace" ? "replace" : "add")}
            className="mt-4"
            aria-label="Restore mode"
          >
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm">
              <RadioGroupItem value="add" id="restore-add" />
              <span>Add these sounds to my current library</span>
            </label>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm">
              <RadioGroupItem value="replace" id="restore-replace" />
              <span>Replace my current library</span>
            </label>
          </RadioGroup>

          {mode === "replace" && (
            <p className="mt-2 flex gap-2 rounded-lg bg-warning/10 p-2 text-xs text-warning">
              <AlertTriangle className="size-4 shrink-0" aria-hidden />
              Replacing removes the sounds currently stored on this device after the backup has been
              fully validated.
            </p>
          )}

          {mode === "add" ? (
            <button
              type="button"
              disabled={restoring}
              onClick={() => void restore()}
              className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary font-condensed text-lg font-bold uppercase tracking-wide text-primary-foreground disabled:opacity-60"
            >
              {restoring && <Loader2 className="size-5 animate-spin" aria-hidden />}
              {restoring ? "Restoring…" : "Add to library"}
            </button>
          ) : (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <button
                  type="button"
                  disabled={restoring}
                  className="mt-4 h-12 w-full rounded-xl bg-destructive font-condensed text-lg font-bold uppercase tracking-wide text-destructive-foreground disabled:opacity-60"
                >
                  Replace library
                </button>
              </AlertDialogTrigger>
              <AlertDialogContent className="max-w-[calc(100vw-2rem)] rounded-2xl">
                <AlertDialogHeader>
                  <AlertDialogTitle>Replace the current library?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This removes your current sounds and restores {plan.records.length} sounds from
                    “{sourceName}”. Export a backup first if you may need the current library again.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => void restore()}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Replace library
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      )}
    </section>
  );
}
