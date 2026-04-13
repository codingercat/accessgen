"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { FlaskConical, ArrowRight, CheckCircle, XCircle, Clock } from "lucide-react";
import { listRuns } from "@/lib/api";
import type { Run } from "@/types";
import { PROVIDER_COLORS, PROVIDER_LABELS } from "@/types";
import { formatDistanceToNow } from "date-fns";
import AppShell from "@/components/layout/AppShell";
const STATUS_ICON: Record<string, React.ReactNode> = {
  completed:<CheckCircle size={13} className="text-green-400"/>,
  failed:<XCircle size={13} className="text-red-400"/>,
  running:<Clock size={13} className="text-yellow-400 animate-spin"/>,
  pending:<Clock size={13} className="text-[var(--text-muted)]"/>,
};
export default function DashboardPage() {
  const { data: session } = useSession();
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => { listRuns().then(setRuns).catch(()=>{}).finally(()=>setLoading(false)); }, []);
  const completed = runs.filter(r=>r.status==="completed").length;
  const totalOutputs = runs.reduce((a,r)=>a+r.outputs.length,0);
  const totalCost = runs.flatMap(r=>r.outputs).reduce((a,o)=>a+(o.cost_usd||0),0);
  const role = (session?.user as any)?.role;
  const canRun = ["admin","researcher","tester"].includes(role);
  return (
    <AppShell>
      <div className="p-8 max-w-5xl">
        <div className="mb-8 animate-fade-up">
          <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {session?.user?.name?.split(" ")[0]} 👋</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">Accessibility content generation for alt-text research and testing</p>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
          {[{label:"Total Runs",value:runs.length,sub:"all time"},{label:"Completed",value:completed,sub:`${runs.length-completed} failed`},{label:"Outputs",value:totalOutputs,sub:"LLM responses"},{label:"Est. Cost",value:`$${totalCost.toFixed(4)}`,sub:"across providers"}].map((s,i)=>(
            <div key={s.label} className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-xl p-4" style={{animationDelay:`${i*60}ms`}}>
              <div className="text-xl font-semibold">{s.value}</div>
              <div className="text-xs font-medium text-[var(--text-subtle)] mt-0.5">{s.label}</div>
              <div className="text-[11px] text-[var(--text-muted)] mt-1">{s.sub}</div>
            </div>
          ))}
        </div>
        {canRun&&(
          <Link href="/workspace" className="flex items-center gap-3 bg-[var(--accent-muted)] border border-[var(--accent)]/30 hover:border-[var(--accent)]/60 rounded-xl p-4 mb-8 transition-colors group">
            <div className="w-9 h-9 rounded-lg bg-[var(--accent)] flex items-center justify-center flex-shrink-0"><FlaskConical size={16} className="text-white"/></div>
            <div><div className="text-sm font-medium">New Run</div><div className="text-xs text-[var(--text-muted)]">Upload an image and generate alt-text across providers</div></div>
            <ArrowRight size={16} className="ml-auto text-[var(--accent)] group-hover:translate-x-0.5 transition-transform"/>
          </Link>
        )}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold">Recent Runs</h2>
            <Link href="/history" className="text-xs text-[var(--accent)] hover:text-[var(--accent-hover)]">View all</Link>
          </div>
          {loading?(<div className="space-y-2">{[1,2,3].map(i=><div key={i} className="h-16 shimmer"/>)}</div>)
          :runs.length===0?(<div className="text-center py-12 text-[var(--text-muted)] text-sm border border-dashed border-[var(--border)] rounded-xl">{canRun?"No runs yet. Start by creating a new run.":"Contact an admin for run access."}</div>)
          :(<div className="space-y-2">{runs.slice(0,8).map(run=>(
            <div key={run.id} className="bg-[var(--bg-surface)] border border-[var(--border)] hover:border-[var(--border-bright)] rounded-xl px-4 py-3 flex items-center gap-3 transition-colors">
              <div className="flex-shrink-0">{STATUS_ICON[run.status]}</div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{run.title||`Run ${run.id.slice(0,8)}`}</div>
                <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{run.template} · {formatDistanceToNow(new Date(run.created_at),{addSuffix:true})}</div>
              </div>
              <div className="flex gap-1 flex-shrink-0">{run.outputs.map(o=><span key={o.id} className="w-2 h-2 rounded-full" style={{background:PROVIDER_COLORS[o.provider]||"#555"}} title={PROVIDER_LABELS[o.provider]}/>)}</div>
              <a href={`${process.env.NEXT_PUBLIC_API_URL}/generate/runs/${run.id}/export`} target="_blank" rel="noreferrer" className="text-[11px] text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors ml-2">Export</a>
            </div>
          ))}</div>)}
        </div>
      </div>
    </AppShell>
  );
}
