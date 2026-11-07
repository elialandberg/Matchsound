import { describe, expect, it } from "vitest";

import { detectAudioFormat } from "./audio-format";

describe("detectAudioFormat", () => {
  it("accepts MP3, WAV and M4A by extension", () => {
    expect(detectAudioFormat("goal.mp3", "")).toBe("mp3");
    expect(detectAudioFormat("horn.WAV", "")).toBe("wav");
    expect(detectAudioFormat("break.m4a", "")).toBe("m4a");
  });

  it("falls back to the MIME type when the name has no extension", () => {
    expect(detectAudioFormat("recording", "audio/mpeg")).toBe("mp3");
    expect(detectAudioFormat("recording", "audio/x-wav")).toBe("wav");
    expect(detectAudioFormat("recording", "audio/mp4")).toBe("m4a");
  });

  it("rejects other formats", () => {
    expect(detectAudioFormat("song.ogg", "audio/ogg")).toBeNull();
    expect(detectAudioFormat("song.flac", "audio/flac")).toBeNull();
    expect(detectAudioFormat("photo.jpg", "image/jpeg")).toBeNull();
    expect(detectAudioFormat("notes", "")).toBeNull();
  });
});
