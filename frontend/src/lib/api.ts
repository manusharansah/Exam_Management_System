// Thin wrapper around fetch(). In dev, Vite proxies /api -> the FastAPI
// backend (see vite.config.ts). In production, set VITE_API_BASE.
const BASE = import.meta.env["VITE_API_BASE"] || "/api";

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("ems_token");
}

type RequestOptions = {
  method?: string;
  body?: unknown;
  isForm?: boolean;
  raw?: boolean;
};

async function request(path: string, options: RequestOptions = {}): Promise<any> {
  const { method = "GET", body, isForm = false, raw = false } = options;
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (body && !isForm) headers["Content-Type"] = "application/json";

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? (isForm ? (body as BodyInit) : JSON.stringify(body)) : null,
  });


  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      detail = data.detail || detail;
    } catch {
      /* non-JSON error body */
    }
    throw new Error(detail);
  }

  if (raw) return res;
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // Auth
  login: (email: string, password: string) => {
    const form = new URLSearchParams();
    form.set("username", email);
    form.set("password", password);
    return request("/auth/login", { method: "POST", body: form, isForm: true });
  },
  register: (payload: any) => request("/auth/register", { method: "POST", body: payload }),
  me: () => request("/users/me"),

  // Users
  listUsers: (role?: string) => request(`/users${role ? `?role=${role}` : ""}`),

  setUserRole: (id: string, role: string) =>
    request(`/users/${id}/role`, { method: "PATCH", body: { role } }),

  // Schedules
  listSchedules: () => request("/schedules"),
  createSchedule: (payload: any) => request("/schedules", { method: "POST", body: payload }),
  publishSchedule: (id: string) => request(`/schedules/${id}/publish`, { method: "PATCH" }),

  // Halls
  listHalls: () => request("/halls"),
  createHall: (payload: any) => request("/halls", { method: "POST", body: payload }),
  allocateHall: (scheduleId: string, payload: any) =>
    request(`/schedules/${scheduleId}/halls`, { method: "POST", body: payload }),
  listHallAllocations: (scheduleId: string) => request(`/schedules/${scheduleId}/halls`),

  // Invigilators
  assignInvigilator: (scheduleId: string, payload: any) =>
    request(`/schedules/${scheduleId}/invigilators`, { method: "POST", body: payload }),
  listInvigilators: (scheduleId: string) => request(`/schedules/${scheduleId}/invigilators`),
  myInvigilations: () => request("/invigilations/me"),

  // Registrations
  registerForExam: (scheduleId: string) =>
    request("/registrations", { method: "POST", body: { schedule_id: scheduleId } }),
  myRegistrations: () => request("/registrations/me"),
  registrationsForSchedule: (scheduleId: string) => request(`/registrations/schedule/${scheduleId}`),

  // Admit card / transcript (binary downloads)
  downloadAdmitCard: (registrationId: string) =>
    request(`/admit-cards/${registrationId}`, { raw: true }),
  downloadTranscript: (studentId: string) => request(`/transcripts/${studentId}`, { raw: true }),

  // Grade scale
  listGradeScale: () => request("/grade-scale"),
  createGradeBand: (payload: any) => request("/grade-scale", { method: "POST", body: payload }),

  // Results
  submitMarks: (payload: any) => request("/results", { method: "POST", body: payload }),
  resultsForSchedule: (scheduleId: string) => request(`/results/schedule/${scheduleId}`),
  pendingResults: () => request("/results/pending"),
  myResults: () => request("/results/me"),
  approveResult: (id: string) => request(`/results/${id}/approve`, { method: "PATCH" }),
  publishResults: (scheduleId: string) =>
    request(`/schedules/${scheduleId}/publish-results`, { method: "PATCH" }),

  // Notifications
  myNotifications: () => request("/notifications/me"),
  markNotificationRead: (id: string) => request(`/notifications/${id}/read`, { method: "PATCH" }),

  // Reports
  performanceReport: (params: Record<string, string>) =>
    request(`/reports/performance?${new URLSearchParams(params)}`),
  exportPerformanceCsvUrl: (params: Record<string, string>) =>
    `${BASE}/reports/performance/export?${new URLSearchParams(params)}`,
};

export async function downloadFile(promise: Promise<Response>, filename: string) {
  const res = await promise;
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
