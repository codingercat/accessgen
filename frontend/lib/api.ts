import axios from "axios";
import { getSession } from "next-auth/react";
const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000", timeout: 120_000 });
api.interceptors.request.use(async (config) => {
  const session = await getSession();
  const token = (session?.user as any)?.accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(r => r, err => Promise.reject(new Error(err.response?.data?.detail || err.message || "Request failed")));
export default api;
export const uploadFile = async (file: File) => {
  const form = new FormData(); form.append("file", file);
  const { data } = await api.post("/files/upload", form, { headers: { "Content-Type": "multipart/form-data" } });
  return data as { id: string; original_filename: string; url: string; size_bytes: number };
};
export const createRun = async (payload: { file_id: string; title?: string; template: string; custom_instructions?: string; providers: { provider: string; model: string; api_key?: string }[] }) => {
  const { data } = await api.post("/generate/run", payload); return data;
};
export const listRuns = async () => { const { data } = await api.get("/generate/runs"); return data; };
export const rateOutput = async (outputId: string, rating: number, notes?: string) => {
  await api.patch(`/generate/output/${outputId}/rate`, { rating, notes });
};
export const listUsers = async () => { const { data } = await api.get("/users/"); return data; };
export const updateUser = async (userId: string, role: string, is_active?: boolean) => {
  const { data } = await api.patch(`/users/${userId}`, { role, is_active }); return data;
};
export const getStats = async () => { const { data } = await api.get("/users/stats/overview"); return data; };
