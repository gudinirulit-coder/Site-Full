import { authHeaders, getToken, setToken } from "./auth";

const API = "/api";

export interface AdminUser {
  id: number;
  login: string;
  created_at: string;
}

export interface AdminService {
  id: number;
  title: string;
  price: string;
  is_active: boolean;
  sort_order: number;
  updated_at: string;
}

export interface LeadApplication {
  id: number;
  name: string;
  phone: string;
  email: string;
  budget: string;
  preferred_contact_method: string;
  comments: string | null;
  selected_services: { id: number; title: string; price?: string }[];
  business_niche?: string | null;
  company_size?: string | null;
  task_volume?: string | null;
  contact_role?: string | null;
  deadline?: string | null;
  created_at: string;
}

export interface LeadIceAnalysis {
  ice_score: number;
  ice_tier: "hot" | "warm" | "cool" | "cold";
  ice_tier_label: string;
  priority: number;
  worth_time: boolean;
  worth_time_label: string;
  personal_manager: boolean;
  personal_manager_label: string;
  department: string;
  urgency_label: string;
  budget_rub: number;
  reasons: string[];
}

export interface LeadApplicationAnalyzed extends LeadApplication {
  analysis: LeadIceAnalysis;
}

export interface ApplicationsDashboard {
  stats: {
    total: number;
    hot: number;
    warm: number;
    cool: number;
    cold: number;
    worth_time: number;
    need_manager: number;
  };
  applications: LeadApplicationAnalyzed[];
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  requireAuth = true
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string>),
  };
  if (requireAuth) {
    Object.assign(headers, authHeaders() as Record<string, string>);
  }
  const res = await fetch(`${API}${path}`, { ...init, headers });
  if (res.status === 401 && requireAuth) {
    setToken(null);
    window.location.reload();
    throw new Error("Сессия истекла");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const detail =
      typeof body.detail === "string"
        ? body.detail
        : Array.isArray(body.detail)
          ? body.detail.map((d: { msg?: string }) => d.msg).join(", ")
          : res.statusText;
    throw new Error(detail || "Ошибка запроса");
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function fetchRegistrationAvailable(): Promise<boolean> {
  const data = await request<{ registration_available: boolean }>(
    "/auth/registration-available",
    {},
    false
  );
  return data.registration_available;
}

export async function login(login: string, password: string): Promise<string> {
  const data = await request<{ access_token: string }>(
    "/auth/login",
    { method: "POST", body: JSON.stringify({ login, password }) },
    false
  );
  setToken(data.access_token);
  return data.access_token;
}

export async function register(login: string, password: string): Promise<string> {
  const data = await request<{ access_token: string }>(
    "/auth/register",
    { method: "POST", body: JSON.stringify({ login, password }) },
    false
  );
  setToken(data.access_token);
  return data.access_token;
}

export async function fetchMe(): Promise<AdminUser | null> {
  if (!getToken()) return null;
  try {
    return await request<AdminUser>("/auth/me");
  } catch {
    setToken(null);
    return null;
  }
}

export async function fetchServices(): Promise<AdminService[]> {
  return request<AdminService[]>("/admin?active_only=false");
}

export async function createService(
  body: Omit<AdminService, "id" | "updated_at">
): Promise<AdminService> {
  return request<AdminService>("/admin", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

export async function updateService(
  id: number,
  body: Partial<Omit<AdminService, "id" | "updated_at">>
): Promise<AdminService> {
  return request<AdminService>(`/admin/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export async function deleteService(id: number): Promise<void> {
  await request<void>(`/admin/${id}`, { method: "DELETE" });
}

export async function fetchApplications(): Promise<LeadApplication[]> {
  return request<LeadApplication[]>("/applications?limit=200");
}

export async function fetchApplicationsDashboard(): Promise<ApplicationsDashboard> {
  return request<ApplicationsDashboard>("/applications/dashboard?limit=200");
}

export interface BehaviorMetric {
  id: number;
  application_id: number;
  time_on_page: number;
  buttons_clicked: string | null;
  cursor_positions: string | null;
  return_frequency: number;
  collected_at: string;
}

export async function fetchBehaviorMetrics(
  limit = 500,
  offset = 0
): Promise<BehaviorMetric[]> {
  return request<BehaviorMetric[]>(
    `/behavior-metrics?limit=${limit}&offset=${offset}`
  );
}

/** Загружает все доступные снимки метрик (пагинация). */
export async function fetchAllBehaviorMetrics(): Promise<BehaviorMetric[]> {
  const pageSize = 500;
  let offset = 0;
  const all: BehaviorMetric[] = [];
  for (;;) {
    const chunk = await fetchBehaviorMetrics(pageSize, offset);
    all.push(...chunk);
    if (chunk.length < pageSize) break;
    offset += pageSize;
    if (offset > 20_000) break;
  }
  return all;
}

export function logout(): void {
  setToken(null);
}
