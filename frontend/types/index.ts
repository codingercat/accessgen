export type UserRole = "admin" | "researcher" | "tester" | "viewer";
export type RunStatus = "pending" | "running" | "completed" | "failed";
export type Provider = "openai" | "anthropic" | "google" | "ollama";
export const PROVIDER_MODELS: Record<Provider, string[]> = {
  openai: ["gpt-4o","gpt-4o-mini","gpt-4-turbo"],
  anthropic: ["claude-opus-4-5","claude-sonnet-4-5","claude-haiku-4-5-20251001"],
  google: ["gemini-1.5-pro","gemini-1.5-flash"],
  ollama: ["llava","llava:13b","bakllava","moondream"],
};
export const PROVIDER_COLORS: Record<Provider, string> = { openai:"#10a37f", anthropic:"#c96442", google:"#4285f4", ollama:"#7c3aed" };
export const PROVIDER_LABELS: Record<Provider, string> = { openai:"OpenAI", anthropic:"Anthropic", google:"Google", ollama:"Ollama" };
export const TEMPLATES = [
  { id:"alt_text", label:"Alt Text (WCAG)", description:"Concise, under 125 chars" },
  { id:"detailed_description", label:"Detailed Description", description:"Full prose for screen readers" },
  { id:"figure_caption", label:"Figure Caption", description:"Academic / research docs" },
  { id:"social_media", label:"Social Media", description:"Twitter / Instagram alt text" },
];
export interface RunOutput { id:string; provider:Provider; model:string; output_text:string|null; latency_ms:number|null; tokens_used:number|null; cost_usd:number|null; status:RunStatus; error_message:string|null; rating:number|null; notes:string|null; }
export interface Run { id:string; title:string|null; template:string; status:RunStatus; created_at:string; outputs:RunOutput[]; }
export interface AppUser { id:string; email:string; name:string; role:UserRole; is_active:boolean; }
export interface ProviderConfig { provider:Provider; model:string; api_key?:string; enabled:boolean; }
