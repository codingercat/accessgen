"use client";
import { useState } from "react";
import { Play, ChevronDown } from "lucide-react";
import toast from "react-hot-toast";
import AppShell from "@/components/layout/AppShell";
import ImageDropzone from "@/components/workspace/ImageDropzone";
import ProviderSelector from "@/components/workspace/ProviderSelector";
import OutputCard from "@/components/workspace/OutputCard";
import { uploadFile, createRun } from "@/lib/api";
import { TEMPLATES, type ProviderConfig, type Run } from "@/types";
import clsx from "clsx";
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><h3 className="text-xs font-semibold text-[var(--text-subtle)] uppercase tracking-wider mb-2">{title}</h3>{children}</div>;
}
export default function WorkspacePage() {
  const [uploaded, setUploaded] = useState<{id:string;original_filename:string;url:string}|null>(null);
  const [template, setTemplate] = useState("alt_text");
  const [customInstructions, setCustomInstructions] = useState("");
  const [providers, setProviders] = useState<ProviderConfig[]>([]);
  const [runTitle, setRunTitle] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Run|null>(null);
  const [showAdv, setShowAdv] = useState(false);
  const canSubmit = uploaded && providers.length > 0 && !loading;
  const handleRun = async () => {
    if (!canSubmit) return;
    setLoading(true); setResult(null);
    try {
      const run = await createRun({ file_id: uploaded!.id, title: runTitle||undefined, template,
        custom_instructions: customInstructions||undefined,
        providers: providers.map(p=>({ provider:p.provider, model:p.model, api_key:p.api_key })) });
      setResult(run);
      toast.success(`Run complete - ${run.outputs.length} output${run.outputs.length!==1?"s":""}`);
    } catch(err:any) { toast.error(err.message||"Run failed"); }
    finally { setLoading(false); }
  };
  return (
    <AppShell>
      <div className="p-8">
        <div className="mb-6"><h1 className="text-xl font-semibold tracking-tight">Workspace</h1><p className="text-sm text-[var(--text-muted)] mt-1">Generate alt-text and accessibility descriptions across LLM providers</p></div>
        <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-6 items-start">
          <div className="space-y-5">
            <Section title="Source Image"><ImageDropzone onUploaded={setUploaded} uploadFn={uploadFile}/></Section>
            <Section title="Output Type">
              <div className="space-y-1.5">
                {TEMPLATES.map(t=>(
                  <button key={t.id} onClick={()=>setTemplate(t.id)} className={clsx("w-full text-left px-3 py-2.5 rounded-lg border text-sm transition-colors",
                    template===t.id?"border-[var(--accent)]/60 bg-[var(--accent-muted)] text-[var(--accent-hover)]":"border-[var(--border)] bg-[var(--bg-surface)] text-[var(--text-subtle)] hover:border-[var(--border-bright)]")}>
                    <span className="font-medium">{t.label}</span>
                    <span className="text-xs text-[var(--text-muted)] ml-2">{t.description}</span>
                  </button>
                ))}
              </div>
            </Section>
            <Section title="LLM Providers">
              <ProviderSelector value={providers} onChange={setProviders}/>
              {providers.length===0&&<p className="text-xs text-[var(--text-muted)] mt-2">Select at least one provider</p>}
            </Section>
            <div>
              <button onClick={()=>setShowAdv(!showAdv)} className="flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--text)] transition-colors mb-2">
                <ChevronDown size={12} className={clsx("transition-transform",showAdv&&"rotate-180")}/> Advanced options
              </button>
              {showAdv&&(
                <div className="space-y-3">
                  <div><label className="text-xs text-[var(--text-subtle)] mb-1.5 block">Run Title</label>
                    <input type="text" value={runTitle} onChange={e=>setRunTitle(e.target.value)} placeholder="e.g. Hero banner test #3"
                      className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors"/></div>
                  <div><label className="text-xs text-[var(--text-subtle)] mb-1.5 block">Custom Instructions</label>
                    <textarea value={customInstructions} onChange={e=>setCustomInstructions(e.target.value)} rows={3} placeholder="Additional instructions appended to the prompt..."
                      className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors resize-none"/></div>
                </div>
              )}
            </div>
            <button onClick={handleRun} disabled={!canSubmit} className={clsx("w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all",
              canSubmit?"bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white shadow-lg shadow-indigo-500/20":"bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed")}>
              {loading?<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Running across {providers.length} provider{providers.length!==1?"s":""}...</>
              :<><Play size={14}/>Run{providers.length>0&&<span className="text-white/60 text-xs">({providers.length} provider{providers.length!==1?"s":""})</span>}</>}
            </button>
          </div>
          <div>
            {loading&&(<div className="space-y-3"><div className="text-xs text-[var(--text-muted)] mb-4 flex items-center gap-2"><div className="w-3 h-3 border-2 border-[var(--accent)]/30 border-t-[var(--accent)] rounded-full animate-spin"/>Calling {providers.length} provider{providers.length!==1?"s":""} in parallel...</div>{providers.map(p=><div key={p.provider} className="h-28 shimmer"/>)}</div>)}
            {result&&!loading&&(
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold">Results <span className="text-[var(--text-muted)] font-normal ml-2">{result.outputs.filter(o=>o.status==="completed").length}/{result.outputs.length} successful</span></h2>
                  <a href={`${process.env.NEXT_PUBLIC_API_URL}/generate/runs/${result.id}/export`} target="_blank" rel="noreferrer" className="text-xs text-[var(--accent)] hover:text-[var(--accent-hover)] transition-colors">Export HTML</a>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">{result.outputs.map(o=><OutputCard key={o.id} output={o}/>)}</div>
              </div>
            )}
            {!result&&!loading&&(<div className="flex items-center justify-center h-64 border border-dashed border-[var(--border)] rounded-xl text-[var(--text-muted)] text-sm">Results will appear here after running</div>)}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
