import { useSyncExternalStore } from "react";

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

let audio: HTMLAudioElement | null = null;
let currentUrl: string | null = null;
let nowPlaying: NowPlaying = null;
const lastPlayed = new Map<CategoryId, string>();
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

export function stopAll() {
  if (audio) {
    audio.pause();
    audio.removeAttribute("src");
    audio.load();
  }
  releaseUrl();
  if (nowPlaying) emit(null);
}

export class PlaybackError extends Error {}

export async function playSound(sound: SoundRecord, source: "board" | "preview"): Promise<void> {
  stopAll();
  const el = getAudio();
  const url = URL.createObjectURL(sound.blob);
  currentUrl = url;
  el.src = url;
  el.currentTime = 0;
  emit({ soundId: sound.id, name: sound.name, category: sound.category, source });
  try {
    await el.play();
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
