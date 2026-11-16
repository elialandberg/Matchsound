import { useSyncExternalStore } from "react";

import type { CategoryId } from "./categories";
import {
  deleteSound as dbDelete,
  getAllSounds,
  putSound,
  setSoundCategory,
  writeRestoredSounds,
  type SoundRecord,
} from "./sound-db";

type State = {
  status: "idle" | "loading" | "ready" | "error";
  sounds: SoundRecord[];
  error: string | null;
};

const SERVER_STATE: State = { status: "idle", sounds: [], error: null };

let state: State = SERVER_STATE;
const listeners = new Set<() => void>();

function setState(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

export async function reloadSounds(): Promise<void> {
  if (state.status === "idle") setState({ status: "loading" });
  try {
    const sounds = await getAllSounds();
    setState({ status: "ready", sounds, error: null });
  } catch (err) {
    setState({
      status: "error",
      error: err instanceof Error ? err.message : "Could not load your sounds.",
    });
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (state.status === "idle") void reloadSounds();
  return () => listeners.delete(listener);
}

export function useSoundLibrary(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => SERVER_STATE,
  );
}

export function getSoundsSnapshot(): SoundRecord[] {
  return state.sounds;
}

export async function addSound(record: SoundRecord) {
  await putSound(record);
  setState({ sounds: [...state.sounds, record] });
}

export async function removeSound(id: string) {
  await dbDelete(id);
  setState({ sounds: state.sounds.filter((s) => s.id !== id) });
}

export async function moveSound(id: string, category: CategoryId) {
  await setSoundCategory(id, category);
  setState({ sounds: state.sounds.map((s) => (s.id === id ? { ...s, category } : s)) });
}

export async function restoreSoundLibrary(records: SoundRecord[], mode: "add" | "replace") {
  await writeRestoredSounds(records, mode);
  const sounds = (mode === "replace" ? records : [...state.sounds, ...records]).sort(
    (a, b) => a.createdAt - b.createdAt,
  );
  setState({ status: "ready", sounds, error: null });
}
