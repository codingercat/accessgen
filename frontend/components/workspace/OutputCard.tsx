"use client";
import { useState } from "react";
import { Copy, Star, Clock, Zap, DollarSign, AlertTriangle, Check } from "lucide-react";
import clsx from "clsx";
import { rateOutput } from "@/lib/api";
import { PROVIDER_COLORS, PROVIDER_LABELS, type RunOutput } from "@/types";
import toast from "react-hot-toast";
interface Props { output: RunOutput; onRated?: () => void; }
export default function OutputCard({ output, onRated }: Props) {
  const [rating, setRating] = useState(output.rating || 0);
  const [hover, setHover] = useState(0);
  const [copied, setCopied] = useState(false);
  const color = PROVIDER_COLORS[output.provider] || "#6b7280";
  const isErr = output.status === "failed" || !output.output_text;
  const copy = async () => {
    if (!output.output_text) return;
    await navigator.clipboard.writeText(output.output_text);
    setCopied(true); setTimeout(()=>setCopied(false), 2000);
  };
  const handleRate = async (stars: number) => {
    setRating(stars);
    try { await rateOutput(output.id, stars); toast.success("Rating saved"); onRated?.(); }
    catch { toast.error("Failed to save rating"); }
  };
  return (
    <div className={clsx("rounded-xl border bg-[var(--bg-surface)] flex flex-col overflow-hidden", isErr?"border-red-500/30":"border-[var(--border)]")}>
      <div className="px-4 py-3 border-b border-[var(--border)] flex items-center gap-2">
        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white tracking-wide" style={{background:color}}>{PROVIDER_LABELS[output.provider]}</span>
        <span className="text-xs text-[var(--text-muted)] font-mono">{output.model}</span>
        <div className="ml-auto flex items-center gap-3 text-[10px] text-[var(--text-muted)]">
          {output.latency_ms&&<span className="flex items-center gap-1"><Clock size={9}/>{Math.round(output.latency_ms)}ms</span>}
          {output.tokens_used&&<span className="flex items-center gap-1"><Zap size={9}/>{output.tokens_used}</span>}
          {output.cost_usd!=null&&<span className="flex items-center gap-1"><DollarSign size={9}/>{output.cost_usd.toFixed(5)}</span>}
        </div>
      </div>
      <div className="px-4 py-3 flex-1">
        {isErr
          ?<div className="flex items-start gap-2 text-red-400"><AlertTriangle size={14} className="mt-0.5 flex-shrink-0"/><span className="text-sm">{output.error_message||"No output generated"}</span></div>
          :<p className="text-sm text-[var(--text)] leading-relaxed whitespace-pre-wrap">{output.output_text}</p>}
      </div>
      {!isErr&&(
        <div className="px-4 py-2.5 border-t border-[var(--border)] flex items-center gap-3">
          <div className="flex items-center gap-0.5">
            {[1,2,3,4,5].map(star=>(
              <button key={star} onMouseEnter={()=>setHover(star)} onMouseLeave={()=>setHover(0)} onClick={()=>handleRate(star)} className="transition-colors">
                <Star size={13} className={clsx("transition-colors",star<=(hover||rating)?"text-yellow-400 fill-yellow-400":"text-[var(--border-bright)]")}/>
              </button>
            ))}
          </div>
          {rating>0&&<span className="text-[10px] text-[var(--text-muted)]">{rating}/5</span>}
          <button onClick={copy} className="ml-auto flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text)] transition-colors">
            {copied?<><Check size={11} className="text-green-400"/>Copied</>:<><Copy size={11}/>Copy</>}
          </button>
        </div>
      )}
    </div>
  );
}
