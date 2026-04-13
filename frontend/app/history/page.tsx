"use client";
import { useEffect, useState } from "react";
import { listRuns } from "@/lib/api";
import type { Run } from "@/types";
import { PROVIDER_COLORS, PROVIDER_LABELS, TEMPLATES } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { CheckCircle, XCircle, Clock, Download, ChevronDown, ChevronUp } from "lucide-react";
import clsx from "clsx";
import AppShell from "@/components/layout/AppShell";
import OutputCard from "@/components/workspace/OutputCard";
const STATUS: Record<string,{icon:React.ReactNode;cls:string}> = {
  completed:{icon:<CheckCircle size={13}/>,cls:"text-green-400"},
  failed:{icon:<XCircle size={13}/>,cls:"text-red-400"},
  running:{icon:<Clock size={13} className="animate-spin"/>,cls:"text-yellow-400"},
  pending:{icon:<Clock size={13}/>,cls:"text-[var(--text-muted)]"},
};
export default function HistoryPage() {
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string|null>(null);
  useEffect(() => { listRuns().then(setRuns).catch(()=>{}).finally(()=>setLoading(false)); }, []);
  const tLabel = (t: string) => TEMPLATES.find(x=>x.id===t)?.label||t;
  return (
    <AppShell>
      <div className="p-8 max-w-4xl">
        <div className="mb-6"><h1 className="text-xl font-semibold tracking-tight">History</h1><p className="text-sm text-[var(--text-muted)] mt-1">{runs.length} runs total</p></div>
        {loading?(<div className="space-y-2">{[1,2,3,4,5].map(i=><div key={i} className="h-16 shimmer"/>)}</div>)
        :runs.length===0?(<div className="text-center py-16 text-[var(--text-muted)] text-sm border border-dashed border-[var(--border)] rounded-xl">No runs yet. Head to Workspace to create your first run.</div>)
        :(<div className="space-y-2">{runs.map(run=>{
          const sc = STATUS[run.status]; const isOpen = expanded===run.id;
          return (
            <div key={run.id} className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-xl overflow-hidden">
              <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-[var(--bg-elevated)] transition-colors" onClick={()=>setExpanded(isOpen?null:run.id)}>
                <span className={clsx("flex-shrink-0",sc.cls)}>{sc.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{run.title||`Run ${run.id.slice(0,8)}`}</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{tLabel(run.template)} · {formatDistanceToNow(new Date(run.created_at),{addSuffix:true})}</div>
                </div>
                <div className="flex gap-1.5 flex-shrink-0">{run.outputs.map(o=><span key={o.id} className="w-2 h-2 rounded-full" style={{background:PROVIDER_COLORS[o.provider]}} title={PROVIDER_LABELS[o.provider]}/>)}</div>
                <a href={`${process.env.NEXT_PUBLIC_API_URL}/generate/runs/${run.id}/export`} target="_blank" rel="noreferrer" onClick={e=>e.stopPropagation()} className="flex items-center gap-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors ml-2 flex-shrink-0"><Download size={11}/>HTML</a>
                <span className="text-[var(--text-muted)] ml-1">{isOpen?<ChevronUp size={13}/>:<ChevronDown size={13}/>}</span>
              </div>
              {isOpen&&(<div className="px-4 pb-4 border-t border-[var(--border)] pt-4"><div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{run.outputs.map(o=><OutputCard key={o.id} output={o}/>)}</div></div>)}
            </div>
          );
        })}</div>)}
      </div>
    </AppShell>
  );
}
