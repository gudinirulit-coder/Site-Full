import "./styles/admin.css";
import {
  createService,
  deleteService,
  fetchApplicationsDashboard,
  fetchMe,
  fetchRegistrationAvailable,
  fetchServices,
  login,
  logout,
  register,
  updateService,
  type AdminService,
} from "./api";
import { applicationsQueueHtml, bindLeadCards, bindLeadFilters } from "./leadsUi";
import { openBehaviorStatsModal } from "./statsModal";

type View = "login" | "register" | "dashboard";
type Tab = "services" | "applications";

let currentTab: Tab = "services";
let editingServiceId: number | null = null;

function escapeHtml(text: string): string {
  const d = document.createElement("div");
  d.textContent = text;
  return d.innerHTML;
}

function showMsg(el: HTMLElement, text: string, type: "error" | "ok"): void {
  el.innerHTML = `<div class="admin-msg admin-msg--${type}">${escapeHtml(text)}</div>`;
}

function renderAuthShell(
  title: string,
  lead: string,
  formHtml: string,
  extraHtml: string
): string {
  return `
    <div class="scene admin-root">
      <div class="scene__orb scene__orb--1" aria-hidden="true"></div>
      <div class="scene__orb scene__orb--2" aria-hidden="true"></div>
      <section class="admin-auth">
        <h1 class="admin-auth__title">${escapeHtml(title)}</h1>
        <p class="admin-auth__lead">${escapeHtml(lead)}</p>
        <div id="auth-msg"></div>
        ${formHtml}
        ${extraHtml}
        <p style="margin-top:20px;font-size:13px">
          <a href="/">← На сайт</a>
        </p>
      </section>
    </div>`;
}

function renderLoginForm(showRegister: boolean): string {
  const reg = showRegister
    ? `<button type="button" class="admin-link" id="go-register">Зарегистрироваться</button>`
    : "";
  return `
    ${renderAuthShell(
      "Вход в админ-панель",
      "Autéllo Barskiy — управление услугами и заявками",
      `<form class="admin-form" id="login-form">
        <label>Логин <input name="login" required autocomplete="username" /></label>
        <label>Пароль <input name="password" type="password" required autocomplete="current-password" /></label>
        <button type="submit" class="admin-btn admin-btn--primary">Войти</button>
      </form>`,
      reg
    )}`;
}

function renderRegisterForm(): string {
  return renderAuthShell(
    "Регистрация администратора",
    "Создайте первую учётную запись. После этого регистрация будет закрыта.",
    `<form class="admin-form" id="register-form">
      <label>Логин <input name="login" required minlength="3" autocomplete="username" /></label>
      <label>Пароль <input name="password" type="password" required minlength="8" autocomplete="new-password" /></label>
      <label>Повтор пароля <input name="password2" type="password" required minlength="8" autocomplete="new-password" /></label>
      <button type="submit" class="admin-btn admin-btn--primary">Создать администратора</button>
    </form>`,
    `<button type="button" class="admin-link" id="go-login">Уже есть аккаунт — войти</button>`
  );
}

function serviceFormHtml(s?: AdminService): string {
  return `
    <form class="admin-service-form" id="service-form">
      <label class="admin-service-form__full">Название
        <input name="title" required value="${s ? escapeHtml(s.title) : ""}" />
      </label>
      <label class="admin-service-form__full">Стоимость
        <input name="price" required value="${s ? escapeHtml(s.price) : ""}" placeholder="50000 - 100000" />
      </label>
      <label>Порядок (sort_order)
        <input name="sort_order" type="number" value="${s?.sort_order ?? 0}" />
      </label>
      <label class="admin-check-row">
        <input name="is_active" type="checkbox" ${s?.is_active !== false ? "checked" : ""} />
        Показывать на сайте
      </label>
      <div class="admin-service-form__full admin-actions">
        <button type="submit" class="admin-btn admin-btn--primary">${s ? "Сохранить" : "Добавить услугу"}</button>
        ${s ? `<button type="button" class="admin-btn admin-btn--ghost" id="cancel-edit">Отмена</button>` : ""}
      </div>
    </form>`;
}

function servicesTableHtml(services: AdminService[]): string {
  if (!services.length) {
    return `<p class="admin-auth__lead">Услуг пока нет. Добавьте первую выше.</p>`;
  }
  const rows = services
    .map(
      (s) => `
    <tr>
      <td>${s.id}</td>
      <td>${escapeHtml(s.title)}</td>
      <td>${escapeHtml(s.price)}</td>
      <td>${s.sort_order}</td>
      <td>${s.is_active ? "Да" : "Нет"}</td>
      <td class="admin-actions">
        <button type="button" class="admin-btn admin-btn--ghost admin-btn--sm" data-edit="${s.id}">Изменить</button>
        <button type="button" class="admin-btn admin-btn--danger admin-btn--sm" data-del="${s.id}">Удалить</button>
      </td>
    </tr>`
    )
    .join("");
  return `
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>ID</th><th>Название</th><th>Цена</th><th>Порядок</th><th>На сайте</th><th></th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function renderDashboard(
  login: string,
  services: AdminService[],
  leadsDashboard: Awaited<ReturnType<typeof fetchApplicationsDashboard>>
): string {
  const editService = editingServiceId
    ? services.find((s) => s.id === editingServiceId)
    : undefined;

  return `
    <div class="scene admin-root">
      <div class="scene__orb scene__orb--1" aria-hidden="true"></div>
      <div class="scene__orb scene__orb--2" aria-hidden="true"></div>
      <header class="admin-topbar">
        <div>
          <div class="admin-topbar__title">Админ-панель</div>
          <div class="admin-topbar__user">${escapeHtml(login)}</div>
        </div>
        <div class="admin-actions">
          <button type="button" class="admin-btn admin-btn--primary" id="open-stats-btn">Статистика страницы</button>
          <a href="/" class="admin-btn admin-btn--ghost">Сайт</a>
          <button type="button" class="admin-btn admin-btn--ghost" id="logout-btn">Выйти</button>
        </div>
      </header>
      <main class="admin-main">
        <nav class="admin-tabs" role="tablist">
          <button type="button" class="admin-tab ${currentTab === "services" ? "admin-tab--active" : ""}" data-tab="services">Услуги</button>
          <button type="button" class="admin-tab ${currentTab === "applications" ? "admin-tab--active" : ""}" data-tab="applications">Заявки</button>
        </nav>
        <div id="panel-msg"></div>
        <section class="admin-panel" id="tab-services" ${currentTab !== "services" ? 'hidden' : ""}>
          <div class="admin-panel__head">
            <h2 class="admin-panel__title">Услуги (admin_config)</h2>
          </div>
          ${serviceFormHtml(editService)}
          <div id="services-table">${servicesTableHtml(services)}</div>
        </section>
        <section class="admin-panel" id="tab-applications" ${currentTab !== "applications" ? 'hidden' : ""}>
          <div class="admin-panel__head">
            <h2 class="admin-panel__title">Заявки — очередь по температуре лида</h2>
            <button type="button" class="admin-btn admin-btn--ghost admin-btn--sm" id="refresh-apps">Обновить</button>
          </div>
          <div id="applications-table">${applicationsQueueHtml(leadsDashboard)}</div>
        </section>
      </main>
    </div>`;
}

function bindLogin(showRegister: boolean): void {
  const form = document.getElementById("login-form") as HTMLFormElement;
  const msg = document.getElementById("auth-msg")!;
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    try {
      await login((fd.get("login") as string).trim(), fd.get("password") as string);
      await mount();
    } catch (err) {
      showMsg(msg, err instanceof Error ? err.message : "Ошибка входа", "error");
    }
  });
  document.getElementById("go-register")?.addEventListener("click", () => {
    renderView("register");
  });
  if (!showRegister) return;
}

function bindRegister(): void {
  const form = document.getElementById("register-form") as HTMLFormElement;
  const msg = document.getElementById("auth-msg")!;
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const p1 = fd.get("password") as string;
    const p2 = fd.get("password2") as string;
    if (p1 !== p2) {
      showMsg(msg, "Пароли не совпадают", "error");
      return;
    }
    try {
      await register((fd.get("login") as string).trim(), p1);
      await mount();
    } catch (err) {
      showMsg(msg, err instanceof Error ? err.message : "Ошибка регистрации", "error");
    }
  });
  document.getElementById("go-login")?.addEventListener("click", () => {
    renderView("login");
  });
}

async function bindDashboard(login: string): Promise<void> {
  document.getElementById("open-stats-btn")?.addEventListener("click", () => {
    void openBehaviorStatsModal();
  });

  document.getElementById("logout-btn")?.addEventListener("click", () => {
    logout();
    renderView("login");
  });

  document.querySelectorAll(".admin-tab").forEach((btn) => {
    btn.addEventListener("click", async () => {
      currentTab = (btn as HTMLElement).dataset.tab as Tab;
      await mount();
    });
  });

  const panelMsg = document.getElementById("panel-msg")!;

  document.getElementById("service-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const body = {
      title: (fd.get("title") as string).trim(),
      price: (fd.get("price") as string).trim(),
      sort_order: Number(fd.get("sort_order")),
      is_active: fd.get("is_active") === "on",
    };
    try {
      if (editingServiceId) {
        await updateService(editingServiceId, body);
      } else {
        await createService(body);
      }
      editingServiceId = null;
      await mount();
      showMsg(panelMsg, "Сохранено", "ok");
    } catch (err) {
      showMsg(panelMsg, err instanceof Error ? err.message : "Ошибка", "error");
    }
  });

  document.getElementById("cancel-edit")?.addEventListener("click", async () => {
    editingServiceId = null;
    await mount();
  });

  document.querySelectorAll("[data-edit]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      editingServiceId = Number((btn as HTMLElement).dataset.edit);
      currentTab = "services";
      await mount();
    });
  });

  document.querySelectorAll("[data-del]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = Number((btn as HTMLElement).dataset.del);
      if (!confirm(`Удалить услугу #${id}?`)) return;
      try {
        await deleteService(id);
        await mount();
      } catch (err) {
        showMsg(panelMsg, err instanceof Error ? err.message : "Ошибка", "error");
      }
    });
  });

  document.getElementById("refresh-apps")?.addEventListener("click", () => mount());
}

async function renderView(view: View): Promise<void> {
  const root = document.getElementById("admin-app")!;
  if (view === "login") {
    const regAvailable = await fetchRegistrationAvailable();
    root.innerHTML = renderLoginForm(regAvailable);
    bindLogin(regAvailable);
    return;
  }
  if (view === "register") {
    root.innerHTML = renderRegisterForm();
    bindRegister();
    return;
  }
}

async function mount(): Promise<void> {
  const root = document.getElementById("admin-app");
  if (!root) return;

  const user = await fetchMe();
  if (!user) {
    await renderView("login");
    return;
  }

  const [services, leadsDashboard] = await Promise.all([
    fetchServices(),
    fetchApplicationsDashboard(),
  ]);

  root.innerHTML = renderDashboard(user.login, services, leadsDashboard);
  await bindDashboard(user.login);
  const appsRoot = document.getElementById("applications-table")!;
  bindLeadCards(appsRoot);
  bindLeadFilters(appsRoot);
}

mount();
