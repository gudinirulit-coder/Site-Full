import "./styles/main.css";
import { fetchActiveServices, submitLead } from "./api/client";
import type { AdminService } from "./api/types";
import { MetricsTracker } from "./metrics/tracker";
import { getPhoneE164, initPhoneField, resetPhoneField } from "./phone";
import { setFieldError, validateLeadForm } from "./validate";

const BUDGET_MIN = 50_000;
const BUDGET_MAX = 5_000_000;
const BUDGET_STEP = 50_000;

const tracker = new MetricsTracker();
tracker.startBehaviorSync();

function formatBudget(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
  }).format(value);
}

function renderServices(services: AdminService[]): string {
  if (!services.length) {
    return `
      <div class="services-empty">
        <span class="services-empty__icon" aria-hidden="true">◇</span>
        <p>Список услуг обновляется. Вы можете оставить заявку — мы уточним детали при связи.</p>
      </div>`;
  }
  return services
    .map(
      (s) => `
    <article class="service-card" role="listitem" data-service-id="${s.id}" data-track="service_${s.id}" title="${escapeHtml(s.title)}" tabindex="0" aria-pressed="false">
      <span class="service-card__check" aria-hidden="true"></span>
      <h3 class="service-card__title">${escapeHtml(s.title)}</h3>
      <p class="service-card__price">${escapeHtml(s.price)}</p>
    </article>`
    )
    .join("");
}

function escapeHtml(text: string): string {
  const d = document.createElement("div");
  d.textContent = text;
  return d.innerHTML;
}

function normalizeServiceId(id: number | string): number {
  return Number(id);
}

function normalizeServices(list: AdminService[]): AdminService[] {
  return list
    .map((s) => ({ ...s, id: normalizeServiceId(s.id) }))
    .sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}

function showToast(message: string, type: "success" | "error"): void {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.className = `toast toast--${type} toast--visible`;
  setTimeout(() => el.classList.remove("toast--visible"), 5000);
}

function mountApp(rawServices: AdminService[]): void {
  const services = normalizeServices(rawServices);
  const root = document.getElementById("app");
  if (!root) return;

  root.innerHTML = `
    <div class="scene">
      <div class="scene__orb scene__orb--1" aria-hidden="true"></div>
      <div class="scene__orb scene__orb--2" aria-hidden="true"></div>
      <div class="scene__orb scene__orb--3" aria-hidden="true"></div>
      <div class="scene__orb scene__orb--4" aria-hidden="true"></div>

    <div class="shell">
      <header class="site-brand" data-section="hero">
        <div class="site-brand__inner">
          <div class="site-brand__row">
            <span class="site-brand__logo" aria-hidden="true"></span>
            <div class="site-brand__titles">
              <h1 class="site-brand__name">Autéllo Barskiy</h1>
              <p class="site-brand__slogan">Премиальный уход за вашим автомобилем</p>
            </div>
          </div>
          <p class="site-brand__lead">
            Детейлинг, сервис и сопровождение премиум-класса. Оставьте заявку — выберите одну или несколько услуг слева.
          </p>
        </div>
      </header>

      <main class="workspace">
        <section class="card services-pane" data-section="services" aria-labelledby="services-heading">
          <div class="card__header">
            <h2 id="services-heading" class="card__title">Услуги</h2>
            <p class="card__subtitle">Можно выбрать несколько — нажмите повторно, чтобы снять</p>
          </div>
          <div class="services-scroll">
            <div class="services-grid" role="list">${renderServices(services)}</div>
          </div>
        </section>

        <section class="card form-pane" data-section="form">
          <div class="card__header">
            <h2 class="card__title">Заявка</h2>
            <p class="card__subtitle">Поля со звёздочкой обязательны. Данные не покидают сервер.</p>
          </div>

          <form id="lead-form" class="form">
            <div class="form-grid">
              <div class="field">
                <label for="name">Имя <span class="req">*</span></label>
                <input id="name" name="name" type="text" required maxlength="120" autocomplete="name" />
              </div>
              <div class="field">
                <label for="phone">Телефон <span class="req">*</span></label>
                <div class="phone-input" id="phone-wrap">
                  <span class="phone-input__prefix" aria-hidden="true">+7</span>
                  <input
                    id="phone"
                    name="phone"
                    class="phone-input__field"
                    type="tel"
                    inputmode="numeric"
                    required
                    maxlength="10"
                    minlength="10"
                    autocomplete="tel-national"
                    placeholder="912 345 67 89"
                    aria-describedby="phone-hint"
                  />
                </div>
                <span id="phone-hint" class="field-hint">10 цифр после +7</span>
              </div>

              <div class="field">
                <label for="email">Почта <span class="req">*</span></label>
                <input id="email" name="email" type="email" required maxlength="255" autocomplete="email" />
              </div>
              <div class="field">
                <label for="preferred_contact_method">Способ связи <span class="req">*</span></label>
                <div class="select-wrap">
                  <select id="preferred_contact_method" name="preferred_contact_method" required class="select-fluent">
                    <option value="">Выберите…</option>
                    <option value="Telegram">Telegram</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Телефон">Телефон</option>
                    <option value="Email">Email</option>
                  </select>
                </div>
              </div>

              <div class="field field--full" id="services-field">
                <label for="services-summary">Выбранные услуги <span class="req">*</span></label>
                <p id="services-summary" class="services-summary" role="status">
                  Не выбрано — отметьте услуги в списке слева
                </p>
              </div>

              <div class="form-section-head field--full">
                <h3 class="form-section__title">О проекте</h3>
                <p class="form-section__hint">Помогает быстрее подобрать решение и менеджера</p>
              </div>
              <div class="field">
                <label for="business_niche">Ниша / тип клиента</label>
                <div class="select-wrap">
                  <select id="business_niche" name="business_niche" class="select-fluent">
                    <option value="">Не указано</option>
                    <option value="Частное лицо">Частное лицо</option>
                    <option value="Малый бизнес / автосервис">Малый бизнес / автосервис</option>
                    <option value="Корпоративный автопарк">Корпоративный автопарк</option>
                    <option value="Премиум автодилер">Премиум автодилер</option>
                    <option value="Ивент и свадебный прокат">Ивент и свадебный прокат</option>
                    <option value="VIP / люкс коллекционеры">VIP / люкс коллекционеры</option>
                    <option value="Автоклуб">Автоклуб</option>
                    <option value="Другое">Другое</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="company_size">Масштаб</label>
                <div class="select-wrap">
                  <select id="company_size" name="company_size" class="select-fluent">
                    <option value="">Не указано</option>
                    <option value="Физлицо">Физлицо</option>
                    <option value="Малый (до 10 авто)">Малый (до 10 авто)</option>
                    <option value="Средняя (10–50)">Средняя (10–50)</option>
                    <option value="Крупная (50+ авто)">Крупная (50+ авто)</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="task_volume">Объём задачи</label>
                <div class="select-wrap">
                  <select id="task_volume" name="task_volume" class="select-fluent">
                    <option value="">Не указано</option>
                    <option value="Минимальный">Минимальный</option>
                    <option value="Низкий">Низкий</option>
                    <option value="Средний">Средний</option>
                    <option value="Высокий">Высокий</option>
                  </select>
                </div>
              </div>
              <div class="field">
                <label for="contact_role">Ваша роль</label>
                <div class="select-wrap">
                  <select id="contact_role" name="contact_role" class="select-fluent">
                    <option value="">Не указано</option>
                    <option value="Владелец / собственник">Владелец / собственник</option>
                    <option value="Генеральный директор">Генеральный директор</option>
                    <option value="Руководитель">Руководитель</option>
                    <option value="Менеджер">Менеджер</option>
                    <option value="Организатор мероприятий">Организатор мероприятий</option>
                    <option value="Другое">Другое</option>
                  </select>
                </div>
              </div>
              <div class="field field--full">
                <label for="deadline">Желаемый срок</label>
                <div class="select-wrap">
                  <select id="deadline" name="deadline" class="select-fluent">
                    <option value="">Не указано</option>
                    <option value="Срочно — в ближайшие дни">Срочно — в ближайшие дни</option>
                    <option value="В течение 2 недель">В течение 2 недель</option>
                    <option value="В течение месяца">В течение месяца</option>
                    <option value="Через 1–2 месяца">Через 1–2 месяца</option>
                    <option value="Пока присматриваюсь">Пока присматриваюсь</option>
                  </select>
                </div>
              </div>

              <div class="field field--full budget-block">
                <label for="budget">Бюджет <span class="req">*</span></label>
                <div class="budget-row">
                  <span class="budget-value" id="budget-display">${formatBudget(BUDGET_MIN)}</span>
                </div>
                <div class="budget-slider">
                  <input
                    id="budget"
                    name="budget"
                    type="range"
                    min="${BUDGET_MIN}"
                    max="${BUDGET_MAX}"
                    step="${BUDGET_STEP}"
                    value="${BUDGET_MIN}"
                    data-track="budget_slider"
                    aria-valuemin="${BUDGET_MIN}"
                    aria-valuemax="${BUDGET_MAX}"
                  />
                </div>
                <div class="budget-labels">
                  <span>${formatBudget(BUDGET_MIN)}</span>
                  <span>${formatBudget(BUDGET_MAX)}</span>
                </div>
              </div>

              <div class="field field--full">
                <label for="comments">Комментарии</label>
                <textarea id="comments" name="comments" rows="3" placeholder="Дополнительные пожелания"></textarea>
              </div>
            </div>

            <footer class="form-footer">
              <button type="submit" class="btn-primary" data-track="submit">Отправить заявку</button>
            </footer>
          </form>
        </section>
      </main>

      <footer class="page-footer">
        <span>Конфиденциальность контура</span>
        <span class="page-footer__dot" aria-hidden="true">·</span>
        <span>Доступ к данным только через защищённый backend</span>
      </footer>
    </div>
    </div>

    <div id="toast" class="toast" role="status" aria-live="polite"></div>
  `;

  document.querySelectorAll("[data-section]").forEach((el) => {
    tracker.bindSectionHover(el.getAttribute("data-section")!, el as HTMLElement);
  });

  const selectedServiceIds = new Set<number>();
  const servicesSummary = document.getElementById("services-summary")!;
  const servicesField = document.getElementById("services-field")!;

  function getSelectedServices(): AdminService[] {
    return services.filter((s) => selectedServiceIds.has(normalizeServiceId(s.id)));
  }

  function updateServicesSummary(): void {
    const picked = getSelectedServices();
    if (!picked.length) {
      servicesSummary.textContent = "Не выбрано — отметьте услуги в списке слева";
      servicesSummary.classList.remove("services-summary--active");
      return;
    }
    servicesSummary.classList.add("services-summary--active");
    servicesSummary.textContent = picked
      .map((s) => `${s.title} (${s.price})`)
      .join(" · ");
  }

  function syncServiceCardsUI(): void {
    document.querySelectorAll(".service-card[data-service-id]").forEach((card) => {
      const el = card as HTMLElement;
      const id = normalizeServiceId(el.dataset.serviceId ?? "");
      const on = selectedServiceIds.has(id);
      el.classList.toggle("service-card--selected", on);
      el.setAttribute("aria-pressed", on ? "true" : "false");
    });
    updateServicesSummary();
    servicesField.classList.remove("field--invalid");
  }

  function toggleService(serviceId: number | string): void {
    const id = normalizeServiceId(serviceId);
    if (selectedServiceIds.has(id)) {
      selectedServiceIds.delete(id);
    } else {
      selectedServiceIds.add(id);
    }
    syncServiceCardsUI();
    tracker.trackClick(`service_toggle_${serviceId}`);
  }

  function clearSelectedServices(): void {
    selectedServiceIds.clear();
    syncServiceCardsUI();
  }

  document.querySelectorAll(".service-card[data-service-id]").forEach((card) => {
    const toggle = () => toggleService(Number((card as HTMLElement).dataset.serviceId));
    card.addEventListener("click", toggle);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle();
      }
    });
  });

  const phoneWrap = document.getElementById("phone-wrap")!;
  const phoneInput = initPhoneField(phoneWrap);

  const budgetInput = document.getElementById("budget") as HTMLInputElement;
  const budgetDisplay = document.getElementById("budget-display")!;

  function paintBudgetSlider(): void {
    const min = Number(budgetInput.min);
    const max = Number(budgetInput.max);
    const val = Number(budgetInput.value);
    const pct = ((val - min) / (max - min)) * 100;
    budgetInput.style.setProperty("--budget-pct", `${pct}%`);
    budgetInput.setAttribute("aria-valuenow", String(val));
  }

  function onBudgetInput(): void {
    budgetDisplay.textContent = formatBudget(Number(budgetInput.value));
    paintBudgetSlider();
    tracker.trackClick("budget_slider");
  }

  budgetInput.addEventListener("input", onBudgetInput);
  paintBudgetSlider();

  document.querySelectorAll("#lead-form input, #lead-form textarea, #lead-form select").forEach((el) => {
    el.addEventListener("focus", () => {
      const name = (el as HTMLInputElement).name;
      if (name) tracker.trackFieldFocus(name);
    });
    el.addEventListener("input", () => {
      (el as HTMLElement).closest(".field")?.classList.remove("field--invalid");
    });
    el.addEventListener("change", () => {
      (el as HTMLElement).closest(".field")?.classList.remove("field--invalid");
    });
  });

  const form = document.getElementById("lead-form") as HTMLFormElement;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = form.querySelector(".btn-primary") as HTMLButtonElement;

    const validationError = validateLeadForm(
      form,
      phoneInput,
      [...selectedServiceIds]
    );
    if (validationError) {
      setFieldError(form, validationError.id);
      showToast(validationError.message, "error");
      return;
    }
    setFieldError(form, null);

    btn.disabled = true;

    const fd = new FormData(form);
    const comments = (fd.get("comments") as string)?.trim() || null;
    const picked = getSelectedServices();

    const selectedServices = picked.map((s) => ({
      id: normalizeServiceId(s.id),
      title: s.title,
      price: s.price,
    }));

    const opt = (key: string) => {
      const v = (fd.get(key) as string)?.trim();
      return v || null;
    };

    const payload = {
      application: {
        name: (fd.get("name") as string).trim(),
        phone: getPhoneE164(phoneInput),
        email: (fd.get("email") as string).trim(),
        budget: formatBudget(Number(fd.get("budget"))),
        preferred_contact_method: fd.get("preferred_contact_method") as string,
        comments,
        selected_services: selectedServices,
        business_niche: opt("business_niche"),
        company_size: opt("company_size"),
        task_volume: opt("task_volume"),
        contact_role: opt("contact_role"),
        deadline: opt("deadline"),
      },
      behavior: {
        metrics: tracker.getMetrics({
          selected_service_ids: selectedServices.map((s) => s.id),
          selected_service_titles: selectedServices.map((s) => s.title),
        }),
      },
    };

    try {
      const result = await submitLead(payload);
      if (result?.application?.id) {
        tracker.setApplicationId(result.application.id);
        void tracker.flushBehaviorMetrics(true);
      }
      showToast("Заявка принята. Мы свяжемся с вами в ближайшее время.", "success");
      form.reset();
      resetPhoneField(phoneInput);
      clearSelectedServices();
      budgetInput.value = String(BUDGET_MIN);
      budgetDisplay.textContent = formatBudget(BUDGET_MIN);
      paintBudgetSlider();
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Не удалось отправить заявку",
        "error"
      );
    } finally {
      btn.disabled = false;
    }
  });
}

async function init(): Promise<void> {
  let services: AdminService[] = [];
  try {
    services = await fetchActiveServices();
  } catch {
    services = [];
  }
  mountApp(services);
}

init();
