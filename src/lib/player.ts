import { useSyncExternalStore } from "react";

import { pickStartPosition } from "./break-start";
import type { CategoryId } from "./categories";
import { pickNextSound } from "./random-pick";
import type { SoundRecord } from "./sound-db";

/**
 * Single audio engine for the whole app: exactly one sound plays at a time.
 * Starting any sound (board or library preview) stops the previous one.
 */

export type NowPlaying = {
  soundId: string;
  name: string;
  category: CategoryId;
  source: "board" | "preview";
} | null;

type PlayOptions = {
  /** Loop the whole file from 00:00 after it reaches the end. */
  loop?: boolean;
  /** Choose where to start once the real length of the file is known. */
  pickStart?: (duration: number) => number;
  /** Fade the volume in from silence over this many milliseconds. */
  fadeInMs?: number;
};

let audio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;
let nowPlaying: NowPlaying = null;
let pendingSeek: (() => void) | null = null;
let fadeFrame: number | null = null;

function clearFade() {
  if (fadeFrame !== null) cancelAnimationFrame(fadeFrame);
  fadeFrame = null;
  if (audio) audio.volume = 1;
}

function startFade(el: HTMLAudioElement, url: string, ms: number) {
  const begin = performance.now();
  const step = (now: number) => {
    if (currentUrl !== url) return;
    const t = Math.min(1, (now - begin) / ms);
    el.volume = t;
    fadeFrame = t < 1 ? requestAnimationFrame(step) : null;
  };
  fadeFrame = requestAnimationFrame(step);
}
const lastPlayed = new Map<CategoryId, string>();
let lastBreakStart: { soundId: string; start: number } | null = null;
const listeners = new Set<() => void>();

function emit(next: NowPlaying) {
  nowPlaying = next;
  listeners.forEach((l) => l());
}

function getAudio(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio();
    audio.preload = "auto";
    audio.addEventListener("ended", () => {
      // Looping sounds never fire "ended"; this only ends one-shot sounds.
      releaseUrl();
      emit(null);
    });
  }
  return audio;
}

function releaseUrl() {
  if (currentUrl) {
    URL.revokeObjectURL(currentUrl);
    currentUrl = null;
  }
}

function clearPendingSeek() {
  if (audio && pendingSeek) audio.removeEventListener("loadedmetadata", pendingSeek);
  pendingSeek = null;
}

export function stopAll() {
  clearPendingSeek();
  clearFade();
  if (audio) {
    audio.pause();
    audio.loop = false;
    audio.removeAttribute("src");
    audio.load();
  }
  releaseUrl();
  if (nowPlaying) emit(null);
}

export class PlaybackError extends Error {}

export async function playSound(
  sound: SoundRecord,
  source: "board" | "preview",
  options: PlayOptions = {},
): Promise<void> {
  stopAll();
  const el = getAudio();
  const url = URL.createObjectURL(sound.blob);
  currentUrl = url;
  el.loop = options.loop ?? false;
  el.src = url;
  el.currentTime = 0;

  const { pickStart } = options;
  if (pickStart) {
    // Seek as soon as the length is known — before any audio is heard.
    const seek = () => {
      pendingSeek = null;
      if (currentUrl !== url) return;
      const start = pickStart(el.duration);
      if (start > 0) {
        try {
          el.currentTime = start;
        } catch {
          // Seeking failed — just play from the beginning.
        }
      }
    };
    pendingSeek = seek;
    el.addEventListener("loadedmetadata", seek, { once: true });
  }

  emit({ soundId: sound.id, name: sound.name, category: sound.category, source });
  if (options.fadeInMs) el.volume = 0;
  try {
    await el.play();
    if (options.fadeInMs && currentUrl === url) startFade(el, url, options.fadeInMs);
  } catch (err) {
    // A newer play/stop interrupted this one — not an error for the user.
    if (err instanceof DOMException && err.name === "AbortError") return;
    if (currentUrl === url) stopAll();
    if (err instanceof DOMException && err.name === "NotAllowedError") {
      throw new PlaybackError("The phone blocked playback. Tap the button again.");
    }
    throw new PlaybackError(
      `“${sound.name}” could not be played. The file may be damaged or in a format this phone can't play.`,
    );
  }
}

/** Play a random sound from the category, never repeating the last one if possible. */
export async function playCategory(category: CategoryId, sounds: SoundRecord[]) {
  const inCategory = sounds.filter((s) => s.category === category);
  const nextId = pickNextSound(
    inCategory.map((s) => s.id),
    lastPlayed.get(category),
  );
  const next = inCategory.find((s) => s.id === nextId);
  if (!next) return;
  lastPlayed.set(category, next.id);

  if (category === "break") {
    // Break music: random start point, then loop the whole mix from 00:00.
    await playSound(next, "board", {
      loop: true,
      fadeInMs: 1000,
      pickStart: (duration) => {
        const previous = lastBreakStart?.soundId === next.id ? lastBreakStart.start : null;
        const start = pickStartPosition(
          Number.isFinite(duration) ? duration : next.duration,
          previous,
        );
        lastBreakStart = { soundId: next.id, start };
        return start;
      },
    });
    return;
  }

  await playSound(next, "board");
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useNowPlaying(): NowPlaying {
  return useSyncExternalStore(
    subscribe,
    () => nowPlaying,
    () => null,
  );
}
