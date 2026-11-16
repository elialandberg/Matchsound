import { createFileRoute, Link } from "@tanstack/react-router";
import { Library, Settings, Square } from "lucide-react";
import { toast } from "sonner";

import { AppHeader, Wordmark } from "@/components/AppHeader";
import { Equalizer } from "@/components/Equalizer";
import { FirstRunGuide } from "@/components/FirstRunGuide";
import { InstallNotice } from "@/components/InstallStorage";
import { CATEGORIES, type CategoryId } from "@/lib/categories";
import { playCategory, stopAll, useNowPlaying } from "@/lib/player";
import { useSoundLibrary } from "@/lib/sound-store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "MatchSound — Soundboard" },
      {
        name: "description",
        content:
          "Tap to play goal horns, penalty stings and break music at youth matches — offline.",
      },
      { property: "og:title", content: "MatchSound — Soundboard" },
      {
        property: "og:description",
        content:
          "Tap to play goal horns, penalty stings and break music at youth matches — offline.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Soundboard,
});

const LAYOUT: Record<CategoryId, string> = {
  home: "col-span-1 row-span-1",
  away: "col-span-1 row-span-1",
  penalty: "col-span-1",
  start: "col-span-1",
  break: "col-span-2",
};

function Soundboard() {
  const { sounds, status } = useSoundLibrary();
  const nowPlaying = useNowPlaying();
  const totalSounds = sounds.length;

  const counts = CATEGORIES.reduce(
    (acc, c) => ({ ...acc, [c.id]: sounds.filter((s) => s.category === c.id).length }),
    {} as Record<CategoryId, number>,
  );

  const handlePlay = async (id: CategoryId) => {
    try {
      await playCategory(id, sounds);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Playback failed.");
    }
  };

  return (
    <div className="mx-auto flex h-dvh max-w-md flex-col">
      <AppHeader
        left={<Wordmark />}
        right={
          <>
            <Link
              to="/settings"
              aria-label="Settings and backup"
              className="inline-flex size-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground active:bg-accent"
            >
              <Settings className="size-5" aria-hidden />
            </Link>
            <Link
              to="/library"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-secondary px-3 font-condensed text-base font-bold uppercase tracking-wide text-secondary-foreground active:bg-accent"
            >
              <Library className="size-5" aria-hidden />
              Library
            </Link>
          </>
        }
      />

      <main className="flex min-h-0 flex-1 flex-col gap-3 px-3 pb-3">
        <InstallNotice />
        {status === "ready" && totalSounds === 0 && (
          <Link
            to="/library"
            className="rounded-xl border border-dashed border-primary/60 bg-surface px-4 py-3 text-center font-condensed text-base font-semibold uppercase tracking-wide text-primary"
          >
            No sounds yet — tap here to add some
          </Link>
        )}

        <div className="grid min-h-0 flex-1 grid-cols-2 grid-rows-[1.25fr_1fr_0.8fr] gap-3">
          {CATEGORIES.map((c) => {
            const count = counts[c.id];
            const playing = nowPlaying?.source === "board" && nowPlaying.category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                data-cat={c.id}
                data-playing={playing}
                disabled={count === 0}
                onClick={() => handlePlay(c.id)}
                className={cn("pad p-4 text-left", LAYOUT[c.id])}
                aria-label={`${c.label}, ${count} ${count === 1 ? "sound" : "sounds"}`}
              >
                <span className="relative flex items-center justify-between font-condensed text-sm font-bold uppercase tracking-wider opacity-80">
                  <span>
                    {count} {count === 1 ? "sound" : "sounds"}
                  </span>
                  {playing && <Equalizer />}
                </span>
                <span
                  className={cn(
                    "pad-label relative block",
                    c.id === "break" ? "text-5xl" : "text-[2.75rem] sm:text-5xl",
                  )}
                >
                  {c.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex h-6 items-center justify-center gap-2 font-condensed text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          {nowPlaying ? (
            <>
              <span data-cat={nowPlaying.category} className="cat-accent-text">
                <Equalizer />
              </span>
              <span className="truncate">Playing: {nowPlaying.name}</span>
            </>
          ) : (
            <span>Ready</span>
          )}
        </div>

        <button
          type="button"
          onClick={stopAll}
          className="stop-button flex h-24 shrink-0 items-center justify-center gap-3 text-5xl"
          style={{ marginBottom: "env(safe-area-inset-bottom)" }}
        >
          <Square className="size-9 fill-current" aria-hidden />
          Stop all
        </button>
      </main>
      <FirstRunGuide />
    </div>
  );
}
