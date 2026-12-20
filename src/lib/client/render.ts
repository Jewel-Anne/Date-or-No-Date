import type { GameEvent, ReplayData } from "@/lib/types";

const C = {
  ink: "#0b0607",
  night: "#150a0c",
  wine: "#3a0a12",
  crimson: "#b3121f",
  scarlet: "#e0182d",
  rose: "#ff5c74",
  cream: "#f7e9dc",
  gold: "#e2b77a",
};

// next/font serves fonts under generated family names, exposed as CSS variables.
const fonts = { display: "Georgia, serif", sans: "system-ui, sans-serif", script: "cursive" };

function loadFonts() {
  const css = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => {
    const value = css.getPropertyValue(name).trim();
    return value ? `${value}, ${fallback}` : fallback;
  };
  fonts.display = read("--font-playfair", "Georgia, serif");
  fonts.sans = read("--font-inter", "system-ui, sans-serif");
  fonts.script = read("--font-greatvibes", "cursive");
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  opts: { size: number; font?: string; color?: string; weight?: string; maxWidth?: number; lineHeight?: number },
) {
  ctx.font = `${opts.weight ?? "400"} ${opts.size}px ${opts.font ?? fonts.sans}`;
  ctx.fillStyle = opts.color ?? C.cream;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lines = opts.maxWidth ? wrap(ctx, text, opts.maxWidth) : [text];
  const lh = opts.lineHeight ?? opts.size * 1.25;
  const start = y - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => ctx.fillText(l, x, start + i * lh));
}

function heart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const s = size / 32;
  ctx.save();
  ctx.translate(x - 16 * s, y - 17 * s);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.fill(new Path2D("M16 28s-11-6.6-11-14.2C5 9.4 8.2 6.5 11.6 6.5c2 0 3.6 1 4.4 2.5.8-1.5 2.4-2.5 4.4-2.5 3.4 0 6.6 2.9 6.6 7.3C27 21.4 16 28 16 28z"));
  ctx.restore();
}

function background(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w / 2, -h * 0.1, 0, w / 2, -h * 0.1, h);
  g.addColorStop(0, "rgba(179,18,31,0.55)");
  g.addColorStop(1, "rgba(11,6,7,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function envelope(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  n: number,
  state: "sealed" | "chosen" | "opened",
  idea?: string,
) {
  ctx.save();
  if (state === "opened") {
    ctx.fillStyle = C.night;
    ctx.strokeStyle = "rgba(247,233,220,0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();
    drawText(ctx, `No. ${n}`, x + w / 2, y + 18, { size: 12, color: "rgba(247,233,220,0.4)" });
    if (idea) {
      drawText(ctx, idea, x + w / 2, y + h / 2 + 8, {
        size: 14, font: fonts.display, color: "rgba(247,233,220,0.7)", maxWidth: w - 16, lineHeight: 17,
      });
    }
    ctx.restore();
    return;
  }

  if (state === "chosen") {
    ctx.shadowColor = C.gold;
    ctx.shadowBlur = 24;
  }
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, C.crimson);
  g.addColorStop(1, C.wine);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (state === "chosen") {
    ctx.strokeStyle = C.gold;
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  // flap
  ctx.fillStyle = "#c5162a";
  ctx.beginPath();
  ctx.moveTo(x + 4, y + 2);
  ctx.lineTo(x + w - 4, y + 2);
  ctx.lineTo(x + w / 2, y + h / 2);
  ctx.closePath();
  ctx.fill();
  // seal
  ctx.fillStyle = "#1a1214";
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.22, 0, Math.PI * 2);
  ctx.fill();
  heart(ctx, x + w / 2, y + h / 2, Math.min(w, h) * 0.36, "rgba(179,18,31,0.45)");
  drawText(ctx, String(n), x + w / 2, y + h / 2 + 1, { size: 22, font: fonts.display, weight: "700" });
  ctx.restore();
}

function formatClock(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/* ------------------------------------------------------------------------- */
/* Result card (PNG)                                                          */
/* ------------------------------------------------------------------------- */

export function drawResultCard(canvas: HTMLCanvasElement, data: ReplayData) {
  const w = 1080;
  const h = 1350;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  loadFonts();
  background(ctx, w, h);

  ctx.strokeStyle = "rgba(226,183,122,0.5)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(50, 50, w - 100, h - 100, 28);
  ctx.stroke();

  heart(ctx, w / 2, 230, 150, C.scarlet);
  drawText(ctx, "It's a date!", w / 2, 410, { size: 110, font: fonts.script, color: C.rose });
  drawText(ctx, `${data.playerName}  &  ${data.hostName}`, w / 2, 520, { size: 38, font: fonts.display, color: C.gold });

  ctx.fillStyle = "rgba(179,18,31,0.18)";
  ctx.beginPath();
  ctx.roundRect(130, 600, w - 260, 380, 24);
  ctx.fill();
  drawText(ctx, data.result?.idea ?? "", w / 2, 790, {
    size: 64, font: fonts.display, weight: "700", maxWidth: w - 340, lineHeight: 78,
  });

  if (data.result) {
    drawText(
      ctx,
      data.result.swapped ? "They swapped envelopes, and fate agreed." : "They kept their envelope till the end.",
      w / 2,
      1060,
      { size: 32, color: "rgba(247,233,220,0.7)" },
    );
  }
  drawText(ctx, data.gameTitle, w / 2, 1150, { size: 30, font: fonts.display, color: "rgba(247,233,220,0.5)" });
  drawText(
    ctx,
    `Date or No Date · ${new Date(data.finishedAt ?? data.startedAt).toLocaleDateString()}`,
    w / 2,
    1225,
    { size: 24, color: "rgba(247,233,220,0.4)" },
  );
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ------------------------------------------------------------------------- */
/* Replay video                                                               */
/* ------------------------------------------------------------------------- */

const INTRO = 2.5;
const STEP = 0.9;
const OFFER = 3;
const DECIDE = 2;
const OUTRO = 3.5;

interface Timeline {
  boardEvents: Extract<GameEvent, { type: "choose" | "eliminate" }>[];
  offer?: Extract<GameEvent, { type: "offer" }>;
  decide?: Extract<GameEvent, { type: "decide" }>;
  duration: number;
}

function buildTimeline(data: ReplayData): Timeline {
  const boardEvents = data.events.filter(
    (e): e is Extract<GameEvent, { type: "choose" | "eliminate" }> => e.type === "choose" || e.type === "eliminate",
  );
  const offer = data.events.find((e): e is Extract<GameEvent, { type: "offer" }> => e.type === "offer");
  const decide = data.events.find((e): e is Extract<GameEvent, { type: "decide" }> => e.type === "decide");
  const duration = INTRO + boardEvents.length * STEP + (offer ? OFFER : 0) + (decide ? DECIDE + OUTRO : 0);
  return { boardEvents, offer, decide, duration };
}

function drawReplayFrame(ctx: CanvasRenderingContext2D, data: ReplayData, tl: Timeline, t: number, size: number) {
  background(ctx, size, size);
  const cx = size / 2;

  if (t < INTRO) {
    const a = Math.min(1, t / 0.6);
    ctx.globalAlpha = a;
    heart(ctx, cx, size * 0.3, 90, C.scarlet);
    drawText(ctx, data.gameTitle, cx, size * 0.47, { size: 46, font: fonts.display, weight: "700", maxWidth: size - 120 });
    drawText(ctx, `${data.playerName} plays ${data.hostName}'s game`, cx, size * 0.58, { size: 26, color: C.gold });
    drawText(ctx, "Date or No Date", cx, size * 0.68, { size: 40, font: fonts.script, color: C.rose });
    ctx.globalAlpha = 1;
    return;
  }

  const boardEnd = INTRO + tl.boardEvents.length * STEP;
  const shown = Math.min(tl.boardEvents.length, Math.floor((t - INTRO) / STEP) + 1);
  const visible = tl.boardEvents.slice(0, shown);
  const chosen = visible.find((e) => e.type === "choose")?.number;
  const opened = new Map(
    visible.filter((e): e is Extract<GameEvent, { type: "eliminate" }> => e.type === "eliminate").map((e) => [e.number, e.idea]),
  );

  if (t < boardEnd) {
    const current = visible[visible.length - 1];
    drawText(ctx, data.gameTitle, cx, 50, { size: 28, font: fonts.display, color: "rgba(247,233,220,0.7)" });
    const label =
      current.type === "choose"
        ? `${data.playerName} picks envelope ${current.number}`
        : `Opening envelope ${current.number}…`;
    drawText(ctx, label, cx, 100, { size: 30, weight: "600", color: C.rose });

    const cols = 5;
    const gap = 16;
    const ew = (size - 80 - gap * (cols - 1)) / cols;
    const eh = ew * 0.8;
    const top = 170;
    for (let n = 1; n <= 10; n++) {
      const col = (n - 1) % cols;
      const row = Math.floor((n - 1) / cols);
      const x = 40 + col * (ew + gap);
      const y = top + row * (eh + gap + 10);
      const state = opened.has(n) ? "opened" : n === chosen ? "chosen" : "sealed";
      envelope(ctx, x, y, ew, eh, n, state, opened.get(n));
    }

    drawText(ctx, `Opened ${opened.size} of 8`, cx, size - 120, { size: 24, color: "rgba(247,233,220,0.6)" });
    drawText(ctx, `⏱ ${formatClock(current.t)}`, cx, size - 70, { size: 22, color: C.gold });
    return;
  }

  const offerEnd = boardEnd + (tl.offer ? OFFER : 0);
  if (tl.offer && t < offerEnd) {
    drawText(ctx, "Two envelopes left", cx, 110, { size: 40, font: fonts.display, weight: "700" });
    drawText(ctx, "One is theirs. Which is which?", cx, 165, { size: 26, color: C.gold });
    tl.offer.pair.forEach((idea, i) => {
      const x = 60 + i * (size / 2 - 30);
      ctx.fillStyle = "rgba(179,18,31,0.25)";
      ctx.beginPath();
      ctx.roundRect(x, 240, size / 2 - 90, 280, 20);
      ctx.fill();
      drawText(ctx, "?", x + (size / 2 - 90) / 2, 290, { size: 40, font: fonts.display, color: C.rose });
      drawText(ctx, idea, x + (size / 2 - 90) / 2, 400, {
        size: 28, font: fonts.display, maxWidth: size / 2 - 130, lineHeight: 34,
      });
    });
    drawText(ctx, "Keep or swap?", cx, size - 120, { size: 44, font: fonts.script, color: C.rose });
    return;
  }

  if (!tl.decide) return;
  const decideEnd = offerEnd + DECIDE;
  if (t < decideEnd) {
    drawText(ctx, tl.decide.swapped ? "SWAP!" : "KEEP!", cx, size * 0.42, {
      size: 120, font: fonts.display, weight: "700", color: tl.decide.swapped ? C.rose : C.gold,
    });
    drawText(ctx, `Decided at ${formatClock(tl.decide.t)}`, cx, size * 0.6, { size: 26, color: "rgba(247,233,220,0.6)" });
    return;
  }

  heart(ctx, cx, size * 0.2, 90, C.scarlet);
  drawText(ctx, "It's a date!", cx, size * 0.35, { size: 80, font: fonts.script, color: C.rose });
  drawText(ctx, tl.decide.idea, cx, size * 0.55, {
    size: 48, font: fonts.display, weight: "700", maxWidth: size - 140, lineHeight: 58,
  });
  drawText(ctx, `${data.playerName} & ${data.hostName}`, cx, size * 0.8, { size: 28, color: C.gold });
}

function pickMimeType(): string | undefined {
  const candidates = ["video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm"];
  return candidates.find((m) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m));
}

export function canRecordVideo(): boolean {
  return typeof window !== "undefined" && "MediaRecorder" in window && Boolean(pickMimeType());
}

/**
 * Renders an animated replay of the game onto a canvas and records it.
 * Runs in real time (roughly 15 to 20 seconds) and reports progress from 0 to 1.
 */
export async function renderReplayVideo(
  data: ReplayData,
  onProgress?: (p: number) => void,
): Promise<{ blob: Blob; extension: string }> {
  const mimeType = pickMimeType();
  if (!mimeType) throw new Error("Video recording is not supported in this browser.");

  const size = 720;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const tl = buildTimeline(data);

  await document.fonts?.ready;
  loadFonts();
  drawReplayFrame(ctx, data, tl, 0, size);

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 4_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
  const stopped = new Promise<void>((resolve) => (recorder.onstop = () => resolve()));

  recorder.start(250);
  const start = performance.now();
  await new Promise<void>((resolve) => {
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      drawReplayFrame(ctx, data, tl, Math.min(t, tl.duration), size);
      onProgress?.(Math.min(1, t / tl.duration));
      if (t >= tl.duration) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  recorder.stop();
  stream.getTracks().forEach((track) => track.stop());
  await stopped;

  const type = mimeType.split(";")[0];
  return { blob: new Blob(chunks, { type }), extension: type === "video/mp4" ? "mp4" : "webm" };
}
