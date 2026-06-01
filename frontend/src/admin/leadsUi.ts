import type { ApplicationsDashboard, LeadApplicationAnalyzed } from "./api";

export type LeadFilter =
  | "all"
  | "hot"
  | "warm"
  | "cool"
  | "cold"
  | "worth_time"
  | "need_manager";

function escapeHtml(text: string): string {
  const d = document.createElement("div");
  d.textContent = text;
  return d.innerHTML;
}

function tierClass(tier: string): string {
  return `lead-tier lead-tier--${tier}`;
}

function profileRow(label: string, value: string | null | undefined): string {
  if (!value) return "";
  return `<div class="lead-detail__row"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
}

function leadCardHtml(app: LeadApplicationAnalyzed): string {
  const a = app.analysis;
  const services =
    app.selected_services?.length > 0
      ? app.selected_services.map((s) => escapeHtml(s.title)).join(" · ")
      : "—";
  const phoneTel = app.phone.replace(/\s/g, "");
  const reasons = a.reasons.map((r) => `<li>${escapeHtml(r)}</li>`).join("");

  return `
    <article
      class="lead-card ${tierClass(a.ice_tier)}"
      data-lead-id="${app.id}"
      data-ice-tier="${a.ice_tier}"
      data-worth-time="${a.worth_time}"
      data-need-manager="${a.personal_manager}"
    >
      <header class="lead-card__head">
        <div class="lead-card__main">
          <span class="lead-card__tier">${escapeHtml(a.ice_tier_label)}</span>
          <span class="lead-card__score">${a.ice_score}/100</span>
          <h3 class="lead-card__name">${escapeHtml(app.name)}</h3>
          <p class="lead-card__meta">${escapeHtml(a.urgency_label)} · ${escapeHtml(a.department)}</p>
        </div>
        <div class="lead-card__actions">
          <a class="admin-btn admin-btn--primary admin-btn--sm" href="tel:${escapeHtml(phoneTel)}">Позвонить</a>
          <a class="admin-btn admin-btn--ghost admin-btn--sm" href="mailto:${escapeHtml(app.email)}">Email</a>
          <button type="button" class="admin-btn admin-btn--ghost admin-btn--sm" data-toggle-lead="${app.id}">
            Подробнее
          </button>
        </div>
      </header>
      <div class="lead-card__badges">
        <span class="lead-badge">${escapeHtml(a.worth_time_label)}</span>
        <span class="lead-badge">${escapeHtml(a.personal_manager_label)}</span>
        <span class="lead-badge">Бюджет: ${escapeHtml(app.budget)}</span>
      </div>
      <div class="lead-card__detail" id="lead-detail-${app.id}" hidden>
        <dl class="lead-detail">
          ${profileRow("Телефон", app.phone)}
          ${profileRow("Email", app.email)}
          ${profileRow("Связь", app.preferred_contact_method)}
          ${profileRow("Ниша", app.business_niche)}
          ${profileRow("Компания", app.company_size)}
          ${profileRow("Объём", app.task_volume)}
          ${profileRow("Роль", app.contact_role)}
          ${profileRow("Срок", app.deadline)}
          ${profileRow("Услуги", services)}
          ${profileRow("Комментарий", app.comments)}
          ${profileRow("Дата", new Date(app.created_at).toLocaleString("ru-RU"))}
        </dl>
        <div class="lead-reasons">
          <h4>Почему такая оценка</h4>
          <ul>${reasons || "<li>Недостаточно сигналов</li>"}</ul>
        </div>
      </div>
    </article>`;
}

function statBtn(
  filter: LeadFilter,
  count: number,
  label: string,
  extraClass = ""
): string {
  return `
    <button
      type="button"
      class="leads-stat leads-stat--filter ${extraClass}"
      data-lead-filter="${filter}"
      aria-pressed="false"
    >
      <span class="leads-stat__n">${count}</span>
      <span>${escapeHtml(label)}</span>
    </button>`;
}

export function dashboardStatsHtml(stats: ApplicationsDashboard["stats"]): string {
  return `
    <div class="leads-stats" role="toolbar" aria-label="Фильтр заявок">
      ${statBtn("all", stats.total, "Всего", "leads-stat--all")}
      ${statBtn("hot", stats.hot, "Горячие", "leads-stat--hot")}
      ${statBtn("warm", stats.warm, "Тёплые", "leads-stat--warm")}
      ${statBtn("cool", stats.cool, "Прохладные", "leads-stat--cool")}
      ${statBtn("cold", stats.cold, "Холодные", "leads-stat--cold")}
      ${statBtn("worth_time", stats.worth_time, "Стоит времени")}
      ${statBtn("need_manager", stats.need_manager, "Нужен менеджер")}
    </div>`;
}

export function applicationsQueueHtml(dashboard: ApplicationsDashboard): string {
  if (!dashboard.applications.length) {
    return `<p class="admin-auth__lead">Заявок пока нет.</p>`;
  }
  return `
    ${dashboardStatsHtml(dashboard.stats)}
    <p class="leads-queue-hint" id="leads-filter-hint">
      Очередь отсортирована по «температуре лида»: срочные и горячие — выше. Нажмите на счётчик, чтобы отфильтровать.
    </p>
    <p class="leads-queue-empty" id="leads-queue-empty" hidden>Нет заявок в этой категории.</p>
    <div class="leads-queue" id="leads-queue">
      ${dashboard.applications.map(leadCardHtml).join("")}
    </div>`;
}

function cardMatchesFilter(card: HTMLElement, filter: LeadFilter): boolean {
  if (filter === "all") return true;
  if (filter === "worth_time") return card.dataset.worthTime === "true";
  if (filter === "need_manager") return card.dataset.needManager === "true";
  return card.dataset.iceTier === filter;
}

function applyLeadFilter(root: ParentNode, filter: LeadFilter): void {
  const cards = root.querySelectorAll<HTMLElement>(".lead-card");
  let visible = 0;
  cards.forEach((card) => {
    const show = cardMatchesFilter(card, filter);
    card.hidden = !show;
    if (show) visible += 1;
  });

  const emptyEl = root.querySelector<HTMLElement>("#leads-queue-empty");
  if (emptyEl) emptyEl.hidden = visible > 0;

  const hint = root.querySelector<HTMLElement>("#leads-filter-hint");
  if (hint && filter !== "all") {
    const label =
      root.querySelector<HTMLButtonElement>(`[data-lead-filter="${filter}"]`)?.textContent
        ?.trim() ?? "";
    hint.textContent = `Фильтр: ${label}. Показано ${visible} из ${cards.length}.`;
  } else if (hint) {
    hint.textContent =
      "Очередь отсортирована по «температуре лида»: срочные и горячие — выше. Нажмите на счётчик, чтобы отфильтровать.";
  }
}

export function bindLeadFilters(root: ParentNode): void {
  let active: LeadFilter | null = null;

  const setActive = (filter: LeadFilter | null) => {
    root.querySelectorAll<HTMLButtonElement>("[data-lead-filter]").forEach((btn) => {
      const on = btn.dataset.leadFilter === filter;
      btn.classList.toggle("leads-stat--active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
  };

  root.querySelectorAll<HTMLButtonElement>("[data-lead-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.leadFilter as LeadFilter;
      if (active === filter) {
        active = null;
        setActive(null);
        applyLeadFilter(root, "all");
        return;
      }
      active = filter;
      setActive(filter);
      applyLeadFilter(root, filter === "all" ? "all" : filter);
    });
  });
}

export function bindLeadCards(root: ParentNode): void {
  root.querySelectorAll("[data-toggle-lead]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = (btn as HTMLElement).dataset.toggleLead;
      const panel = document.getElementById(`lead-detail-${id}`);
      if (!panel) return;
      const open = panel.hasAttribute("hidden");
      if (open) panel.removeAttribute("hidden");
      else panel.setAttribute("hidden", "");
      (btn as HTMLButtonElement).textContent = open ? "Свернуть" : "Подробнее";
    });
  });
}
