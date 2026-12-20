"use client";

import { useState } from "react";
import { canRecordVideo, downloadBlob, drawResultCard, renderReplayVideo } from "@/lib/client/render";
import type { ReplayData } from "@/lib/types";

async function fetchReplay(playId: string): Promise<ReplayData> {
  const res = await fetch(`/api/plays/${playId}/replay`, { cache: "no-store" });
  if (!res.ok) throw new Error("Could not load this result.");
  return res.json();
}

function slug(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "date";
}

export function ResultDownloads({ playId, compact = false }: { playId: string; compact?: boolean }) {
  const [busy, setBusy] = useState<"image" | "video" | null>(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  async function downloadImage() {
    setBusy("image");
    setError(null);
    try {
      const data = await fetchReplay(playId);
      await document.fonts?.ready;
      const canvas = document.createElement("canvas");
      drawResultCard(canvas, data);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
      if (!blob) throw new Error("Could not create the image.");
      downloadBlob(blob, `date-${slug(data.result?.idea ?? "")}.png`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  async function downloadVideo() {
    setBusy("video");
    setProgress(0);
    setError(null);
    try {
      const data = await fetchReplay(playId);
      const { blob, extension } = await renderReplayVideo(data, setProgress);
      downloadBlob(blob, `date-or-no-date-replay.${extension}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(null);
    }
  }

  const videoSupported = typeof window === "undefined" || canRecordVideo();

  return (
    <div className="space-y-2">
      <div className={`flex flex-wrap gap-3 ${compact ? "" : "justify-center"}`}>
        <button type="button" onClick={downloadImage} disabled={busy !== null} className={compact ? "btn-ghost" : "btn-primary"}>
          {busy === "image" ? "Preparing…" : "Download date card"}
        </button>
        {videoSupported && (
          <button type="button" onClick={downloadVideo} disabled={busy !== null} className="btn-ghost">
            {busy === "video" ? `Recording replay… ${Math.round(progress * 100)}%` : "Download replay video"}
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-rose">{error}</p>}
    </div>
  );
}
