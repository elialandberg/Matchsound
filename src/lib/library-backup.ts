import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

import { detectAudioFormat, displayName, FORMAT_MIME, type SupportedFormat } from "./audio-format";
import { CATEGORIES, isCategoryId, type CategoryId } from "./categories";
import type { SoundRecord } from "./sound-db";

const BACKUP_FORMAT = "matchsound-sound-library";
const BACKUP_VERSION = 1;
const MANIFEST_PATH = "manifest.json";

export type LibrarySettings = {
  categories: CategoryId[];
};

export type BackupPlan = {
  exportedAt: string;
  settings: LibrarySettings;
  records: SoundRecord[];
  counts: Record<CategoryId, number>;
};

type BackupSound = {
  id: string;
  name: string;
  fileName: string;
  category: CategoryId;
  mimeType: string;
  size: number;
  duration: number | null;
  createdAt: number;
  file: string;
};

type BackupManifest = {
  format: typeof BACKUP_FORMAT;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  settings: LibrarySettings;
  sounds: BackupSound[];
};

function emptyCounts(): Record<CategoryId, number> {
  return { home: 0, away: 0, penalty: 0, start: 0, break: 0 };
}

function readBlob(blob: Blob): Promise<ArrayBuffer> {
  if (typeof blob.arrayBuffer === "function") return blob.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error ?? new Error("The audio data could not be read."));
    reader.readAsArrayBuffer(blob);
  });
}

export function backupFileName(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `matchsound-backup-${year}-${month}-${day}.zip`;
}

/** Build a ZIP entirely in memory; audio is already compressed, so store it as-is. */
export async function createLibraryBackup(
  sounds: SoundRecord[],
  exportedAt = new Date(),
): Promise<Uint8Array> {
  const files: Record<string, Uint8Array> = {};
  const metadata: BackupSound[] = [];

  for (const [index, sound] of sounds.entries()) {
    const format = detectAudioFormat(sound.fileName, sound.mimeType);
    if (!format) throw new Error(`“${sound.fileName}” is not a supported audio file.`);
    const bytes = new Uint8Array(await readBlob(sound.blob));
    if (bytes.byteLength === 0) throw new Error(`“${sound.fileName}” is empty.`);
    const path = `audio/${String(index + 1).padStart(3, "0")}.${format}`;
    files[path] = bytes;
    metadata.push({
      id: sound.id,
      name: sound.name,
      fileName: sound.fileName,
      category: sound.category,
      mimeType: FORMAT_MIME[format],
      size: bytes.byteLength,
      duration: sound.duration,
      createdAt: sound.createdAt,
      file: path,
    });
  }

  const manifest: BackupManifest = {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: exportedAt.toISOString(),
    settings: { categories: CATEGORIES.map((category) => category.id) },
    sounds: metadata,
  };
  files[MANIFEST_PATH] = strToU8(JSON.stringify(manifest, null, 2));
  return zipSync(files, { level: 0 });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validSettings(value: unknown): value is LibrarySettings {
  if (!isRecord(value) || !Array.isArray(value["categories"])) return false;
  const categories = value["categories"];
  return (
    categories.length === CATEGORIES.length &&
    categories.every(isCategoryId) &&
    new Set(categories).size === CATEGORIES.length
  );
}

function validateSound(value: unknown): BackupSound {
  if (!isRecord(value)) throw new Error("The backup contains invalid sound metadata.");
  const sound = value as Partial<BackupSound>;
  if (
    typeof sound.id !== "string" ||
    sound.id.length === 0 ||
    typeof sound.name !== "string" ||
    typeof sound.fileName !== "string" ||
    !isCategoryId(sound.category) ||
    typeof sound.mimeType !== "string" ||
    typeof sound.size !== "number" ||
    !Number.isSafeInteger(sound.size) ||
    sound.size <= 0 ||
    (sound.duration !== null &&
      (typeof sound.duration !== "number" ||
        !Number.isFinite(sound.duration) ||
        sound.duration < 0)) ||
    typeof sound.createdAt !== "number" ||
    !Number.isFinite(sound.createdAt) ||
    typeof sound.file !== "string" ||
    !/^audio\/[^/]+$/.test(sound.file) ||
    sound.file.includes("..")
  ) {
    throw new Error("The backup contains invalid sound metadata.");
  }
  return sound as BackupSound;
}

/** Validate the manifest and read every audio payload before anything is written. */
export async function readLibraryBackup(input: ArrayBuffer | Uint8Array): Promise<BackupPlan> {
  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(input instanceof Uint8Array ? input : new Uint8Array(input));
  } catch {
    throw new Error("This file is not a readable ZIP archive.");
  }

  const manifestBytes = files[MANIFEST_PATH];
  if (!manifestBytes)
    throw new Error("This ZIP is not a MatchSound backup (manifest.json is missing).");

  let raw: unknown;
  try {
    raw = JSON.parse(strFromU8(manifestBytes));
  } catch {
    throw new Error("The backup manifest could not be read.");
  }
  if (!isRecord(raw) || raw["format"] !== BACKUP_FORMAT || raw["version"] !== BACKUP_VERSION) {
    throw new Error("This backup has an unsupported format or version.");
  }
  if (
    typeof raw["exportedAt"] !== "string" ||
    !Number.isFinite(Date.parse(raw["exportedAt"])) ||
    !validSettings(raw["settings"]) ||
    !Array.isArray(raw["sounds"])
  ) {
    throw new Error("The backup manifest is incomplete or invalid.");
  }

  const counts = emptyCounts();
  const records: SoundRecord[] = [];
  const ids = new Set<string>();
  const paths = new Set<string>();

  for (const item of raw["sounds"]) {
    const sound = validateSound(item);
    const format: SupportedFormat | null = detectAudioFormat(sound.fileName, sound.mimeType);
    if (!format) throw new Error(`“${sound.fileName}” is not an MP3, WAV or M4A file.`);
    if (ids.has(sound.id) || paths.has(sound.file)) {
      throw new Error("The backup contains duplicate sound entries.");
    }
    ids.add(sound.id);
    paths.add(sound.file);

    const bytes = files[sound.file];
    if (!bytes) throw new Error(`The audio data for “${sound.fileName}” is missing.`);
    if (bytes.byteLength !== sound.size) {
      throw new Error(`The audio data for “${sound.fileName}” is incomplete.`);
    }

    // Copy and read the bytes back before restore, so no object URLs or temporary paths are used.
    const copy = bytes.slice().buffer as ArrayBuffer;
    const blob = new Blob([copy], { type: FORMAT_MIME[format] });
    const readable = await readBlob(blob);
    if (readable.byteLength !== sound.size) {
      throw new Error(`The audio data for “${sound.fileName}” could not be read.`);
    }

    records.push({
      id: sound.id,
      name: sound.name || displayName(sound.fileName),
      fileName: sound.fileName,
      category: sound.category,
      mimeType: FORMAT_MIME[format],
      size: sound.size,
      duration: sound.duration,
      createdAt: sound.createdAt,
      blob,
    });
    counts[sound.category]++;
  }

  return { exportedAt: raw["exportedAt"], settings: raw["settings"], records, counts };
}
