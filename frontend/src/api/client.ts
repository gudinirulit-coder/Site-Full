import type {
  AdminService,
  LeadSubmissionPayload,
  LeadSubmissionResponse,
} from "./types";

const API = "/api";

export async function fetchActiveServices(): Promise<AdminService[]> {
  const res = await fetch(`${API}/admin?active_only=true`);
  if (!res.ok) throw new Error("Не удалось загрузить услуги");
  return res.json();
}

export async function submitLead(
  payload: LeadSubmissionPayload
): Promise<LeadSubmissionResponse> {
  const res = await fetch(`${API}/applications/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    const msg =
      typeof detail === "object" && detail && "detail" in detail
        ? JSON.stringify(detail.detail)
        : res.statusText;
    throw new Error(msg || "Ошибка отправки заявки");
  }
  return res.json() as Promise<LeadSubmissionResponse>;
}
