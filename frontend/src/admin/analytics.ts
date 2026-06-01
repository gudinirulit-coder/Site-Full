import type { BehaviorMetric } from "./api";

export type CursorPoint = { t: number; x: number; y: number; xp: number; yp: number };

export type VisitSession = {
  applicationId: number;
  durationSec: number;
  endedAt: number;
  snapshot: BehaviorMetric;
};

export type PeriodStats = {
  label: string;
  avgSec: number;
  maxSec: number;
  visits: number;
};

export type AnalyticsResult = {
  sessions: VisitSession[];
  periods: PeriodStats[];
  heatmapPoints: CursorPoint[];
  topClicks: { id: string; count: number }[];
  totalSnapshots: number;
};

const MS_DAY = 86_400_000;
const SESSION_GAP_MS = 120_000;

export function formatDuration(sec: number): string {
  if (!sec || sec < 0) return "—";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h} ч ${m} мин ${s} с`;
  if (m > 0) return `${m} мин ${s} с`;
  return `${s} с`;
}

export function parseCursorPositions(raw: string | null): CursorPoint[] {
  if (!raw) return [];
  try {
    const data = JSON.parse(raw) as CursorPoint[];
    return Array.isArray(data) ? data.filter((p) => typeof p.xp === "number") : [];
  } catch {
    return [];
  }
}

export function buildSessions(metrics: BehaviorMetric[]): VisitSession[] {
  const sorted = [...metrics].sort(
    (a, b) => new Date(a.collected_at).getTime() - new Date(b.collected_at).getTime()
  );
  const sessions: VisitSession[] = [];
  let batch: BehaviorMetric[] = [];

  const flush = () => {
    if (!batch.length) return;
    const maxRow = batch.reduce((best, row) =>
      row.time_on_page >= best.time_on_page ? row : best
    );
    sessions.push({
      applicationId: maxRow.application_id,
      durationSec: maxRow.time_on_page,
      endedAt: new Date(batch[batch.length - 1].collected_at).getTime(),
      snapshot: maxRow,
    });
    batch = [];
  };

  for (const row of sorted) {
    const t = new Date(row.collected_at).getTime();
    if (!batch.length) {
      batch.push(row);
      continue;
    }
    const last = batch[batch.length - 1];
    const gap = t - new Date(last.collected_at).getTime();
    const reset = row.time_on_page < last.time_on_page - 3;
    if (gap > SESSION_GAP_MS || reset) flush();
    batch.push(row);
  }
  flush();
  return sessions;
}

function periodStats(
  sessions: VisitSession[],
  days: number,
  label: string,
  now = Date.now()
): PeriodStats {
  const start = now - days * MS_DAY;
  const filtered = sessions.filter((s) => s.endedAt >= start);
  if (!filtered.length) {
    return { label, avgSec: 0, maxSec: 0, visits: 0 };
  }
  const durations = filtered.map((s) => s.durationSec);
  const sum = durations.reduce((a, b) => a + b, 0);
  return {
    label,
    avgSec: Math.round(sum / durations.length),
    maxSec: Math.max(...durations),
    visits: filtered.length,
  };
}

function aggregateClicks(metrics: BehaviorMetric[]): { id: string; count: number }[] {
  const totals: Record<string, number> = {};
  for (const row of metrics) {
    if (!row.buttons_clicked) continue;
    try {
      const clicks = JSON.parse(row.buttons_clicked) as Record<string, number>;
      for (const [key, val] of Object.entries(clicks)) {
        totals[key] = (totals[key] || 0) + (Number(val) || 0);
      }
    } catch {
      /* ignore */
    }
  }
  return Object.entries(totals)
    .map(([id, count]) => ({ id, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 12);
}

export function computeAnalytics(metrics: BehaviorMetric[]): AnalyticsResult {
  const sessions = buildSessions(metrics);
  const now = Date.now();
  const periods = [
    periodStats(sessions, 1, "За сутки", now),
    periodStats(sessions, 7, "За неделю", now),
    periodStats(sessions, 30, "За месяц", now),
  ];

  const heatmapPoints: CursorPoint[] = [];
  for (const session of sessions) {
    heatmapPoints.push(...parseCursorPositions(session.snapshot.cursor_positions));
  }

  return {
    sessions,
    periods,
    heatmapPoints,
    topClicks: aggregateClicks(metrics),
    totalSnapshots: metrics.length,
  };
}

export function drawHeatmap(
  canvas: HTMLCanvasElement,
  points: CursorPoint[]
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(rect.width, 320);
  const h = Math.max(rect.height, 200);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const cols = 40;
  const rows = 24;
  const grid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));

  for (const p of points) {
    const cx = Math.min(cols - 1, Math.max(0, Math.floor(p.xp * cols)));
    const cy = Math.min(rows - 1, Math.max(0, Math.floor(p.yp * rows)));
    grid[cy][cx] += 1;
  }

  let max = 0;
  for (const row of grid) {
    for (const v of row) max = Math.max(max, v);
  }
  if (!max) {
    ctx.fillStyle = "rgba(0,120,212,0.08)";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#5c5c5c";
    ctx.font = "14px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Нет данных о движении курсора", w / 2, h / 2);
    return;
  }

  const cellW = w / cols;
  const cellH = h / rows;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#e8f6fd");
  bg.addColorStop(1, "#f5fbff");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const count = grid[y][x];
      if (!count) continue;
      const intensity = count / max;
      const radius = (Math.min(cellW, cellH) / 2) * (0.35 + intensity * 0.85);
      const cx = x * cellW + cellW / 2;
      const cy = y * cellH + cellH / 2;

      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, `rgba(0, 120, 212, ${0.15 + intensity * 0.55})`);
      grad.addColorStop(0.5, `rgba(14, 165, 233, ${0.08 + intensity * 0.35})`);
      grad.addColorStop(1, "rgba(14, 165, 233, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.fill();

      if (intensity > 0.35) {
        ctx.fillStyle = `rgba(0, 90, 158, ${0.25 + intensity * 0.45})`;
        ctx.beginPath();
        ctx.arc(cx, cy, 3 + intensity * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.strokeStyle = "rgba(0, 120, 212, 0.12)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= cols; x++) {
    ctx.beginPath();
    ctx.moveTo(x * cellW, 0);
    ctx.lineTo(x * cellW, h);
    ctx.stroke();
  }
  for (let y = 0; y <= rows; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * cellH);
    ctx.lineTo(w, y * cellH);
    ctx.stroke();
  }
}
