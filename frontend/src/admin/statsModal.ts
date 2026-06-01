import {
  computeAnalytics,
  drawHeatmap,
  formatDuration,
  type AnalyticsResult,
} from "./analytics";
import { fetchAllBehaviorMetrics } from "./api";

function escapeHtml(text: string): string {
  const d = document.createElement("div");
  d.textContent = text;
  return d.innerHTML;
}

function statsCardsHtml(periods: AnalyticsResult["periods"]): string {
  return periods
    .map(
      (p) => `
    <article class="stats-card">
      <h3 class="stats-card__title">${escapeHtml(p.label)}</h3>
      <dl class="stats-card__metrics">
        <div>
          <dt>Среднее время визита</dt>
          <dd>${escapeHtml(formatDuration(p.avgSec))}</dd>
        </div>
        <div>
          <dt>Максимальное время</dt>
          <dd>${escapeHtml(formatDuration(p.maxSec))}</dd>
        </div>
        <div>
          <dt>Визитов</dt>
          <dd>${p.visits}</dd>
        </div>
      </dl>
    </article>`
    )
    .join("");
}

function clicksHtml(clicks: AnalyticsResult["topClicks"]): string {
  if (!clicks.length) {
    return `<p class="stats-muted">Клики по кнопкам пока не зафиксированы.</p>`;
  }
  return `
    <ul class="stats-clicks">
      ${clicks
        .map(
          (c) =>
            `<li><span class="stats-clicks__id">${escapeHtml(c.id)}</span><span class="stats-clicks__count">${c.count}</span></li>`
        )
        .join("")}
    </ul>`;
}

function modalShell(content: string, loading = false): string {
  return `
    <div class="stats-modal" id="stats-modal" role="dialog" aria-modal="true" aria-labelledby="stats-modal-title">
      <div class="stats-modal__backdrop" data-close-stats></div>
      <div class="stats-modal__panel">
        <header class="stats-modal__header">
          <div>
            <h2 id="stats-modal-title" class="stats-modal__title">Статистика страницы заказа</h2>
            <p class="stats-modal__lead">Поведение пользователей на главной (форма заявки)</p>
          </div>
          <button type="button" class="stats-modal__close" data-close-stats aria-label="Закрыть">×</button>
        </header>
        <div class="stats-modal__body">
          ${loading ? `<p class="stats-loading">Загрузка метрик…</p>` : content}
        </div>
      </div>
    </div>`;
}

function renderContent(data: AnalyticsResult): string {
  return `
    <p class="stats-meta">Снимков: ${data.totalSnapshots} · Сессий: ${data.sessions.length} · Точек курсора: ${data.heatmapPoints.length}</p>
    <section class="stats-section">
      <h3 class="stats-section__title">Время на странице</h3>
      <div class="stats-cards">${statsCardsHtml(data.periods)}</div>
    </section>
    <section class="stats-section">
      <h3 class="stats-section__title">Хит-карта курсора</h3>
      <p class="stats-muted">Яркие области — где пользователи чаще водят мышью. Координаты нормализованы к размеру окна (0–1).</p>
      <div class="stats-heatmap-wrap">
        <canvas id="stats-heatmap" class="stats-heatmap" aria-label="Хит-карта курсора"></canvas>
      </div>
    </section>
    <section class="stats-section">
      <h3 class="stats-section__title">Популярные клики</h3>
      ${clicksHtml(data.topClicks)}
    </section>
  `;
}

function bindClose(modal: HTMLElement): void {
  const close = () => modal.remove();
  modal.querySelectorAll("[data-close-stats]").forEach((el) => {
    el.addEventListener("click", close);
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape") {
      close();
      document.removeEventListener("keydown", onKey);
    }
  };
  document.addEventListener("keydown", onKey);
}

export async function openBehaviorStatsModal(): Promise<void> {
  const existing = document.getElementById("stats-modal");
  existing?.remove();

  const wrapper = document.createElement("div");
  wrapper.innerHTML = modalShell("", true);
  document.body.appendChild(wrapper.firstElementChild!);
  const modal = document.getElementById("stats-modal")!;
  bindClose(modal);

  try {
    const metrics = await fetchAllBehaviorMetrics();
    const data = computeAnalytics(metrics);
    const body = modal.querySelector(".stats-modal__body")!;
    body.innerHTML = renderContent(data);

    const canvas = document.getElementById("stats-heatmap") as HTMLCanvasElement;
    const paint = () => drawHeatmap(canvas, data.heatmapPoints);
    paint();
    window.addEventListener("resize", paint, { once: true });
    requestAnimationFrame(paint);
  } catch (err) {
    const body = modal.querySelector(".stats-modal__body")!;
    body.innerHTML = `<div class="admin-msg admin-msg--error">${escapeHtml(
      err instanceof Error ? err.message : "Не удалось загрузить метрики"
    )}</div>`;
  }
}
