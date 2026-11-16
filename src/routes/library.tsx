import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Play,
  Plus,
  Settings,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { AppHeader } from "@/components/AppHeader";
import { Equalizer } from "@/components/Equalizer";
import { InstallNotice } from "@/components/InstallStorage";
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
import { ACCEPT_ATTR, formatBytes, formatDuration } from "@/lib/audio-format";
import { CATEGORIES, isCategoryId, type CategoryId } from "@/lib/categories";
import { importAudioFile } from "@/lib/import-audio";
import { playSound, stopAll, useNowPlaying } from "@/lib/player";
import { requestPersistentStorage, type PersistStatus } from "@/lib/pwa";
import type { SoundRecord } from "@/lib/sound-db";
import { moveSound, removeSound, useSoundLibrary } from "@/lib/sound-store";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "Sound Library — MatchSound" },
      {
        name: "description",
        content:
          "Import MP3, WAV and M4A files from your phone and sort them into soundboard buttons.",
      },
      { property: "og:title", content: "Sound Library — MatchSound" },
      {
        property: "og:description",
        content:
          "Import MP3, WAV and M4A files from your phone and sort them into soundboard buttons.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LibraryPage,
});

type ImportError = { fileName: string; reason: string };

function LibraryPage() {
  const { sounds, status, error } = useSoundLibrary();
  const [target, setTarget] = useState<CategoryId>("home");
  const [importing, setImporting] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<ImportError[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setErrors([]);
    setImporting({ done: 0, total: list.length });
    const failed: ImportError[] = [];
    let added = 0;
    for (const [i, file] of list.entries()) {
      const res = await importAudioFile(file, target);
      if (res.ok) added++;
      else failed.push({ fileName: res.fileName, reason: res.reason });
      setImporting({ done: i + 1, total: list.length });
    }
    setImporting(null);
    setErrors(failed);
    if (inputRef.current) inputRef.current.value = "";
    if (added > 0) {
      const label = CATEGORIES.find((c) => c.id === target)?.label;
      toast.success(`Added ${added} ${added === 1 ? "sound" : "sounds"} to ${label}`);
      void requestPersistentStorage();
    }
    if (failed.length > 0 && added === 0) toast.error("No files were added");
  };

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
            <h1 className="font-display text-3xl leading-none tracking-wide">Library</h1>
          </>
        }
        right={
          <Link
            to="/settings"
            aria-label="Settings and backup"
            className="inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground active:bg-accent"
          >
            <Settings className="size-5" aria-hidden />
          </Link>
        }
      />

      <main className="flex flex-1 flex-col gap-5 px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
        <InstallNotice />
        {/* Import */}
        <section className="rounded-2xl bg-surface p-4">
          <h2 className="font-condensed text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Add sounds to
          </h2>
          <div
            className="mt-2 flex flex-wrap gap-2"
            role="group"
            aria-label="Category for new sounds"
          >
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                data-cat={c.id}
                aria-pressed={target === c.id}
                onClick={() => setTarget(c.id)}
                className="cat-chip h-10 rounded-full px-3 font-condensed text-base font-bold uppercase tracking-wide"
              >
                {c.short}
              </button>
            ))}
          </div>

          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT_ATTR}
            multiple
            className="sr-only"
            onChange={(e) => void handleFiles(e.target.files)}
            aria-label="Choose audio files"
          />
          <button
            type="button"
            disabled={!!importing}
            onClick={() => inputRef.current?.click()}
            className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-primary font-display text-2xl tracking-wide text-primary-foreground active:translate-y-0.5 disabled:opacity-70"
          >
            {importing ? (
              <>
                <Loader2 className="size-6 animate-spin" aria-hidden />
                Importing {importing.done}/{importing.total}
              </>
            ) : (
              <>
                <Plus className="size-6" aria-hidden />
                Import audio files
              </>
            )}
          </button>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            MP3, WAV or M4A · saved on this phone, works offline
          </p>

          {errors.length > 0 && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-destructive/60 bg-destructive/10 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="flex items-center gap-2 font-condensed text-base font-bold uppercase tracking-wide text-destructive">
                  <AlertTriangle className="size-4" aria-hidden />
                  {errors.length} {errors.length === 1 ? "file" : "files"} couldn't be added
                </p>
                <button
                  type="button"
                  onClick={() => setErrors([])}
                  aria-label="Dismiss"
                  className="-m-1 p-1 text-muted-foreground"
                >
                  <X className="size-4" />
                </button>
              </div>
              <ul className="mt-2 space-y-1.5 text-sm">
                {errors.map((e, i) => (
                  <li key={i}>
                    <span className="font-semibold break-all">{e.fileName}</span>
                    <span className="block text-muted-foreground">{e.reason}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {status === "error" && (
          <p role="alert" className="rounded-xl bg-destructive/15 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {/* Categories */}
        {CATEGORIES.map((c) => {
          const items = sounds.filter((s) => s.category === c.id);
          return (
            <section key={c.id} data-cat={c.id} aria-labelledby={`cat-${c.id}`}>
              <div className="flex items-center justify-between">
                <h2
                  id={`cat-${c.id}`}
                  className="flex items-center gap-2 font-display text-2xl tracking-wide"
                >
                  <span className="cat-dot size-3 rounded-full" aria-hidden />
                  {c.label}
                </h2>
                <span className="cat-accent-text font-condensed text-base font-bold uppercase tracking-wide">
                  {items.length} {items.length === 1 ? "sound" : "sounds"}
                </span>
              </div>
              {items.length === 0 ? (
                <p className="mt-1 rounded-xl border border-dashed border-border px-3 py-3 text-sm text-muted-foreground">
                  No sounds yet.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {items.map((s) => (
                    <SoundRow key={s.id} sound={s} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}

        <StorageInfo count={sounds.length} />
      </main>
    </div>
  );
}

function SoundRow({ sound }: { sound: SoundRecord }) {
  const nowPlaying = useNowPlaying();
  const playing = nowPlaying?.soundId === sound.id;

  const togglePreview = async () => {
    if (playing) return stopAll();
    try {
      await playSound(sound, "preview");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Playback failed.");
    }
  };

  const handleMove = async (value: string) => {
    if (!isCategoryId(value)) return;
    try {
      await moveSound(sound.id, value);
    } catch {
      toast.error("Couldn't move the sound. Please try again.");
    }
  };

  const handleDelete = async () => {
    if (playing) stopAll();
    try {
      await removeSound(sound.id);
      toast.success(`Deleted “${sound.name}”`);
    } catch {
      toast.error("Couldn't delete the sound. Please try again.");
    }
  };

  return (
    <li className="flex items-center gap-3 rounded-xl bg-surface p-2 pr-3">
      <button
        type="button"
        onClick={togglePreview}
        aria-label={playing ? `Stop ${sound.name}` : `Preview ${sound.name}`}
        className="pad flex size-12 shrink-0 items-center justify-center rounded-xl"
      >
        {playing ? (
          <Square className="relative size-5 fill-current" />
        ) : (
          <Play className="relative size-5 fill-current" />
        )}
      </button>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 truncate font-semibold">
          <span className="truncate">{sound.name}</span>
          {playing && <Equalizer className="cat-accent-text shrink-0" />}
        </p>
        <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
          <span>{formatDuration(sound.duration)}</span>
          <span aria-hidden>·</span>
          <span>{formatBytes(sound.size)}</span>
          <label className="sr-only" htmlFor={`move-${sound.id}`}>
            Category
          </label>
          <select
            id={`move-${sound.id}`}
            value={sound.category}
            onChange={(e) => void handleMove(e.target.value)}
            className="ml-auto h-8 max-w-[8.5rem] rounded-lg border border-input bg-surface-raised px-2 text-xs font-semibold text-foreground"
          >
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.short}
              </option>
            ))}
          </select>
        </div>
      </div>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <button
            type="button"
            aria-label={`Delete ${sound.name}`}
            className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground active:bg-destructive/20 active:text-destructive"
          >
            <Trash2 className="size-5" />
          </button>
        </AlertDialogTrigger>
        <AlertDialogContent className="max-w-[calc(100vw-2rem)] rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this sound?</AlertDialogTitle>
            <AlertDialogDescription>
              “{sound.name}” will be removed from this phone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}

function StorageInfo({ count }: { count: number }) {
  const [info, setInfo] = useState<{ persist: PersistStatus; usage: number | null } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let persist: PersistStatus = "unsupported";
      if (navigator.storage?.persisted) {
        persist = (await navigator.storage.persisted()) ? "persistent" : "best-effort";
      }
      const est = navigator.storage?.estimate ? await navigator.storage.estimate() : null;
      if (!cancelled) setInfo({ persist, usage: est?.usage ?? null });
    })().catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [count]);

  if (!info) return null;
  return (
    <p className="text-center text-xs text-muted-foreground">
      {count} {count === 1 ? "sound" : "sounds"} stored on this phone
      {info.usage != null && ` · ${formatBytes(info.usage)} used`}
      {info.persist === "persistent" && " · protected storage on"}
    </p>
  );
}
