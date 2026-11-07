import { detectAudioFormat, displayName, FORMAT_MIME } from "./audio-format";
import type { CategoryId } from "./categories";
import { isQuotaError, type SoundRecord } from "./sound-db";
import { addSound } from "./sound-store";

export type ImportResult =
  | { ok: true; fileName: string; record: SoundRecord }
  | { ok: false; fileName: string; reason: string };

/** Load the blob into an audio element to make sure this phone can actually decode it. */
function probeDuration(blob: Blob): Promise<number | null> {
  return new Promise((resolve, reject) => {
    const el = document.createElement("audio");
    const url = URL.createObjectURL(blob);
    let done = false;
    const finish = (fn: () => void) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      el.removeAttribute("src");
      el.load();
      URL.revokeObjectURL(url);
      fn();
    };
    const timer = setTimeout(
      () => finish(() => reject(new Error("The file took too long to read."))),
      15000,
    );
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      const d = el.duration;
      finish(() => resolve(Number.isFinite(d) ? d : null));
    };
    el.onerror = () =>
      finish(() =>
        reject(new Error("This phone can't play the file. It may be damaged or use an unusual encoding.")),
      );
    el.src = url;
  });
}

function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function importAudioFile(file: File, category: CategoryId): Promise<ImportResult> {
  const fileName = file.name || "Unnamed file";
  const format = detectAudioFormat(fileName, file.type);
  if (!format) {
    return {
      ok: false,
      fileName,
      reason: "Unsupported file type. Only MP3, WAV and M4A files can be added.",
    };
  }
  if (file.size === 0) {
    return { ok: false, fileName, reason: "The file is empty." };
  }

  // Copy the real bytes so the sound survives after the picker's temporary file is gone.
  let bytes: ArrayBuffer;
  try {
    bytes = await file.arrayBuffer();
  } catch {
    return {
      ok: false,
      fileName,
      reason: "The file couldn't be read from the phone. Try picking it again.",
    };
  }
  const mimeType = FORMAT_MIME[format];
  const blob = new Blob([bytes], { type: mimeType });

  let duration: number | null;
  try {
    duration = await probeDuration(blob);
  } catch (err) {
    return {
      ok: false,
      fileName,
      reason: err instanceof Error ? err.message : "The file couldn't be played.",
    };
  }

  const record: SoundRecord = {
    id: newId(),
    name: displayName(fileName),
    fileName,
    category,
    mimeType,
    size: blob.size,
    duration,
    createdAt: Date.now(),
    blob,
  };

  try {
    await addSound(record);
  } catch (err) {
    return {
      ok: false,
      fileName,
      reason: isQuotaError(err)
        ? "Not enough storage space on this phone. Delete some sounds and try again."
        : "The sound couldn't be saved on this phone.",
    };
  }
  return { ok: true, fileName, record };
}
