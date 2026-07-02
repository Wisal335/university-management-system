import axios from "axios";
import { toast } from "sonner";

export const API_BASE_URL = "http://127.0.0.1:8000";

export const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (error) => {
    const status = error?.response?.status;
    const data = error?.response?.data;
    if (status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("token");
        if (!window.location.pathname.startsWith("/login")) {
          window.location.href = "/login";
        }
      }
    } else if (status === 403) {
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/access-denied")) {
        window.location.href = "/access-denied";
      }
    }
    return Promise.reject(error);
  }
);

export function extractError(error: unknown): string {
  // FastAPI returns { detail: string | [{msg,loc,...}] }
  const e = error as { response?: { data?: { detail?: unknown }; statusText?: string }; message?: string };
  const detail = e?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d: { loc?: unknown[]; msg?: string }) => {
        const field = Array.isArray(d.loc) ? d.loc.slice(1).join(".") : "";
        return field ? `${field}: ${d.msg}` : d.msg;
      })
      .join(", ");
  }
  return e?.response?.statusText || e?.message || "Request failed";
}

export function showError(error: unknown) {
  toast.error(extractError(error));
}
