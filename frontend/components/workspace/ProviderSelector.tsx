"use client";
import { useState } from "react";
import { ChevronDown, ChevronUp, Key, Check } from "lucide-react";
import clsx from "clsx";
import { PROVIDER_MODELS, PROVIDER_COLORS, PROVIDER_LABELS, type Provider, type ProviderConfig } from "@/types";
interface Props { value: ProviderConfig[]; onChange: (c: ProviderConfig[]) => void; }
const ICONS: Record<Provider,string> = { openai:"⬡", anthropic:"◈", google:"◉", ollama:"⬟" };
export default function ProviderSelector({ value, onChange }: Props) {
  const [expanded, setExpanded] = useState<Provider|null>(null);
  const toggle = (p: Provider) => {
    if (value.find(x=>x.provider===p)) onChange(value.filter(x=>x.provider!==p));
    else onChange([...value, { provider:p, model:PROVIDER_MODELS[p][0], enabled:true }]);
  };
  const setModel = (p: Provider, model: string) => onChange(value.map(x=>x.provider===p?{...x,model}:x));
  const setKey = (p: Provider, api_key: string) => onChange(value.map(x=>x.provider===p?{...x,api_key}:x));
  return (
    <div className="space-y-2">
      {(Object.keys(PROVIDER_MODELS) as Provider[]).map(provider => {
        const config = value.find(x=>x.provider===provider);
        const selected = !!config;
        const color = PROVIDER_COLORS[provider];
        const isOpen = expanded===provider && selected;
        return (
          <div key={provider} className={clsx("rounded-xl border transition-colors overflow-hidden", selected?"border-[var(--border-bright)]":"border-[var(--border)]")}>
            <div className={clsx("flex items-center gap-3 px-4 py-3 cursor-pointer select-none", selected?"bg-[var(--bg-elevated)]":"bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)]")} onClick={()=>toggle(provider)}>
              <div className="w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 text-xs font-bold transition-all"
                style={{background:selected?color:"var(--bg)", border:`1.5px solid ${selected?color:"var(--border)"}`, color:selected?"#fff":color}}>
                {selected?<Check size={11} strokeWidth={3}/>:ICONS[provider]}
              </div>
              <div className="flex-1"><span className="text-sm font-medium">{PROVIDER_LABELS[provider]}</span>{selected&&config&&<span className="text-xs text-[var(--text-muted)] ml-2">{config.model}</span>}</div>
              {selected&&<button onClick={e=>{e.stopPropagation();setExpanded(isOpen?null:provider);}} className="text-[var(--text-muted)] hover:text-[var(--text)] transition-colors p-1">{isOpen?<ChevronUp size={13}/>:<ChevronDown size={13}/>}</button>}
            </div>
            {isOpen&&config&&(
              <div className="px-4 pb-4 pt-2 border-t border-[var(--border)] space-y-3 bg-[var(--bg-surface)]">
                <div>
                  <label className="text-xs text-[var(--text-subtle)] mb-1.5 block">Model</label>
                  <div className="flex flex-wrap gap-1.5">
                    {PROVIDER_MODELS[provider].map(m=>(
                      <button key={m} onClick={()=>setModel(provider,m)} className={clsx("text-xs px-2.5 py-1 rounded-md border transition-colors", config.model===m?"border-transparent text-white":"border-[var(--border)] text-[var(--text-muted)] hover:border-[var(--border-bright)]")}
                        style={config.model===m?{background:color}:{}}>{m}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs text-[var(--text-subtle)] mb-1.5 flex items-center gap-1"><Key size={10}/>API Key Override<span className="text-[var(--text-muted)] font-normal">(optional)</span></label>
                  <input type="password" value={config.api_key||""} onChange={e=>setKey(provider,e.target.value)} placeholder="sk-..." className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-xs font-mono focus:outline-none focus:border-[var(--accent)] transition-colors"/>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
