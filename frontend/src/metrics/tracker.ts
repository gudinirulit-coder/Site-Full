const STORAGE_KEY = "autello_visit_count";
const BEHAVIOR_API = "/api/behavior-metrics/";

export type CursorPoint = {
  t: number;
  x: number;
  y: number;
  xp: number;
  yp: number;
};

export class MetricsTracker {
  private readonly startedAt = Date.now();
  private readonly buttonClicks: Record<string, number> = {};
  private readonly sectionHovers: Record<string, number> = {};
  private readonly fieldsFocused: Record<string, number> = {};
  private readonly cursorPositions: CursorPoint[] = [];

  private lastCursor = { x: 0, y: 0, xp: 0, yp: 0 };
  private cursorSampleTimer: ReturnType<typeof setInterval> | null = null;
  private flushTimer: ReturnType<typeof setInterval> | null = null;
  private applicationId = 0;

  constructor() {
    this.initVisitCount();
    this.bindGlobalClicks();
    this.bindCursorTracking();
  }

  private initVisitCount(): void {
    const prev = Number(sessionStorage.getItem(STORAGE_KEY) || "0");
    sessionStorage.setItem(STORAGE_KEY, String(prev + 1));
  }

  private bindCursorTracking(): void {
    document.addEventListener("mousemove", (e) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      this.lastCursor = {
        x: Math.round(e.clientX),
        y: Math.round(e.clientY),
        xp: Math.round((e.clientX / w) * 1000) / 1000,
        yp: Math.round((e.clientY / h) * 1000) / 1000,
      };
    });
  }

  private bindGlobalClicks(): void {
    document.addEventListener(
      "click",
      (e) => {
        const el = (e.target as HTMLElement).closest<HTMLElement>(
          "button, a, [role='button'], .service-card, [data-track]"
        );
        if (!el) return;
        const id = this.clickKey(el);
        this.trackClick(id);
      },
      true
    );
  }

  private clickKey(el: HTMLElement): string {
    if (el.dataset.track) return el.dataset.track;
    if (el.dataset.serviceId) return `service_${el.dataset.serviceId}`;
    const name = (el as HTMLInputElement).name;
    if (name) return name;
    if (el.id) return el.id;
    const label = el.textContent?.trim().slice(0, 40);
    if (label) return `${el.tagName.toLowerCase()}:${label}`;
    return el.tagName.toLowerCase();
  }

  /** Запуск сэмпла курсора и отправки на сервер раз в секунду. */
  startBehaviorSync(): void {
    if (this.cursorSampleTimer || this.flushTimer) return;

    this.cursorSampleTimer = setInterval(() => {
      this.cursorPositions.push({
        t: Math.floor((Date.now() - this.startedAt) / 1000),
        ...this.lastCursor,
      });
    }, 1000);

    this.flushTimer = setInterval(() => {
      void this.flushBehaviorMetrics();
    }, 1000);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") {
        void this.flushBehaviorMetrics(true);
      }
    });

    window.addEventListener("pagehide", () => {
      this.flushBehaviorMetricsBeacon();
    });
  }

  stopBehaviorSync(): void {
    if (this.cursorSampleTimer) clearInterval(this.cursorSampleTimer);
    if (this.flushTimer) clearInterval(this.flushTimer);
    this.cursorSampleTimer = null;
    this.flushTimer = null;
  }

  setApplicationId(id: number): void {
    this.applicationId = id;
  }

  getTimeOnPageSeconds(): number {
    return Math.floor((Date.now() - this.startedAt) / 1000);
  }

  getButtonsClickedString(): string {
    return JSON.stringify({ ...this.buttonClicks });
  }

  getCursorPositionsString(): string {
    return JSON.stringify(this.cursorPositions);
  }

  buildBehaviorPayload(): {
    application_id: number;
    time_on_page: number;
    buttons_clicked: string;
    cursor_positions: string;
    return_frequency: number;
  } {
    return {
      application_id: this.applicationId,
      time_on_page: this.getTimeOnPageSeconds(),
      buttons_clicked: this.getButtonsClickedString(),
      cursor_positions: this.getCursorPositionsString(),
      return_frequency: 0,
    };
  }

  async flushBehaviorMetrics(force = false): Promise<void> {
    const payload = this.buildBehaviorPayload();
    try {
      await fetch(BEHAVIOR_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: force,
      });
    } catch {
      /* не мешаем работе формы */
    }
  }

  flushBehaviorMetricsBeacon(): void {
    const payload = this.buildBehaviorPayload();
    const blob = new Blob([JSON.stringify(payload)], { type: "application/json" });
    navigator.sendBeacon(BEHAVIOR_API, blob);
  }

  trackClick(id: string): void {
    this.buttonClicks[id] = (this.buttonClicks[id] || 0) + 1;
  }

  trackFieldFocus(field: string): void {
    this.fieldsFocused[field] = (this.fieldsFocused[field] || 0) + 1;
    this.trackClick(`field_focus:${field}`);
  }

  trackSectionHover(section: string): void {
    this.sectionHovers[section] = (this.sectionHovers[section] || 0) + 1;
  }

  bindSectionHover(section: string, element: HTMLElement): void {
    element.addEventListener("mouseenter", () => this.trackSectionHover(section));
  }

  getMetrics(extra: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      time_on_page_seconds: this.getTimeOnPageSeconds(),
      button_clicks: { ...this.buttonClicks },
      section_hovers: { ...this.sectionHovers },
      fields_focused: { ...this.fieldsFocused },
      cursor_positions: [...this.cursorPositions],
      return_visit_count: Number(sessionStorage.getItem(STORAGE_KEY) || "1"),
      page_url: location.href,
      referrer: document.referrer || null,
      screen: { w: window.innerWidth, h: window.innerHeight },
      language: navigator.language,
      ...extra,
    };
  }
}
