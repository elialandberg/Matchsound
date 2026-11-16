import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";

import { backupFileName, createLibraryBackup, readLibraryBackup } from "./library-backup";
import type { SoundRecord } from "./sound-db";

function bytesOf(blob: Blob): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
}

function sound(overrides: Partial<SoundRecord> = {}): SoundRecord {
  const bytes = new Uint8Array([1, 2, 3, 4]);
  return {
    id: "sound-1",
    name: "Goal",
    fileName: "goal.mp3",
    category: "home",
    mimeType: "audio/mpeg",
    size: bytes.byteLength,
    duration: 12.5,
    createdAt: 1234,
    blob: new Blob([bytes], { type: "audio/mpeg" }),
    ...overrides,
  };
}

describe("local library backup", () => {
  it("round-trips audio bytes, metadata and category settings", async () => {
    const original = sound();
    const zip = await createLibraryBackup([original], new Date("2026-11-15T12:00:00Z"));
    const plan = await readLibraryBackup(zip);

    expect(plan.exportedAt).toBe("2026-11-15T12:00:00.000Z");
    expect(plan.settings.categories).toEqual(["home", "away", "penalty", "start", "break"]);
    expect(plan.counts.home).toBe(1);
    expect(plan.records).toHaveLength(1);
    expect(plan.records[0]).toMatchObject({
      id: "sound-1",
      name: "Goal",
      fileName: "goal.mp3",
      category: "home",
      duration: 12.5,
      createdAt: 1234,
    });
    expect(new Uint8Array(await bytesOf(plan.records[0]!.blob))).toEqual(
      new Uint8Array([1, 2, 3, 4]),
    );
  });

  it.each([
    { fileName: "goal.mp3", mimeType: "audio/mpeg" },
    { fileName: "goal.wav", mimeType: "audio/wav" },
    { fileName: "goal.m4a", mimeType: "audio/mp4" },
  ])("keeps $fileName supported through export and restore", async ({ fileName, mimeType }) => {
    const zip = await createLibraryBackup([sound({ fileName, mimeType })]);
    const plan = await readLibraryBackup(zip);
    expect(plan.records[0]?.fileName).toBe(fileName);
    expect(plan.records[0]?.mimeType).toBe(mimeType);
  });

  it("uses a clear local-date file name", () => {
    expect(backupFileName(new Date(2026, 10, 15, 23, 59))).toBe("matchsound-backup-2026-11-15.zip");
  });

  it("rejects a ZIP without a MatchSound manifest", async () => {
    const zip = zipSync({ "hello.txt": strToU8("hello") });
    await expect(readLibraryBackup(zip)).rejects.toThrow("manifest.json is missing");
  });

  it("rejects a backup whose audio bytes are missing", async () => {
    const zip = await createLibraryBackup([sound()]);
    const { unzipSync, zipSync: rezip } = await import("fflate");
    const files = unzipSync(zip);
    delete files["audio/001.mp3"];
    await expect(readLibraryBackup(rezip(files))).rejects.toThrow("audio data");
  });

  it("rejects a backup whose declared size does not match its audio bytes", async () => {
    const zip = await createLibraryBackup([sound()]);
    const { strFromU8, unzipSync, zipSync: rezip } = await import("fflate");
    const files = unzipSync(zip);
    const manifest = JSON.parse(strFromU8(files["manifest.json"]!));
    manifest.sounds[0].size = 99;
    files["manifest.json"] = strToU8(JSON.stringify(manifest));
    await expect(readLibraryBackup(rezip(files))).rejects.toThrow("incomplete");
  });
});
