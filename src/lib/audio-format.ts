export type SupportedFormat = "mp3" | "wav" | "m4a";

const EXT_TO_FORMAT: Record<string, SupportedFormat> = {
  mp3: "mp3",
  wav: "wav",
  wave: "wav",
  m4a: "m4a",
};

const MIME_TO_FORMAT: Record<string, SupportedFormat> = {
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/mpeg3": "mp3",
  "audio/x-mpeg-3": "mp3",
  "audio/wav": "wav",
  "audio/wave": "wav",
  "audio/x-wav": "wav",
  "audio/vnd.wave": "wav",
  "audio/mp4": "m4a",
  "audio/x-m4a": "m4a",
  "audio/m4a": "m4a",
  "audio/aac": "m4a",
};

export const FORMAT_MIME: Record<SupportedFormat, string> = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  m4a: "audio/mp4",
};

export const ACCEPT_ATTR = "audio/*,.mp3,.wav,.m4a";

/**
 * Work out which supported format a picked file is, from its extension first
 * (Android often reports empty or generic MIME types), then its MIME type.
 * Returns null when the file is not MP3, WAV or M4A.
 */
export function detectAudioFormat(fileName: string, mimeType: string): SupportedFormat | null {
  const match = /\.([a-z0-9]+)$/i.exec(fileName.trim());
  const ext = match?.[1]?.toLowerCase();
  if (ext && EXT_TO_FORMAT[ext]) return EXT_TO_FORMAT[ext];
  const mime = (mimeType.toLowerCase().split(";")[0] ?? "").trim();
  if (mime && MIME_TO_FORMAT[mime]) return MIME_TO_FORMAT[mime];
  return null;
}

/** File name without extension, for display. */
export function displayName(fileName: string): string {
  const base = fileName.replace(/\.[a-z0-9]+$/i, "").trim();
  return base || fileName || "Untitled sound";
}

export function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return "–:––";
  const total = Math.round(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
