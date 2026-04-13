"use client";
import { useEffect, useState } from "react";
import { listUsers, updateUser, getStats } from "@/lib/api";
import type { AppUser, UserRole } from "@/types";
import { ShieldCheck, Users, Activity, DollarSign } from "lucide-react";
import clsx from "clsx";
import AppShell from "@/components/layout/AppShell";
import toast from "react-hot-toast";
const ROLES: UserRole[] = ["admin","researcher","tester","viewer"];
const ROLE_STYLES: Record<UserRole,string> = {
  admin:"bg-purple-500/15 text-purple-300 border-purple-500/30",
  researcher:"bg-blue-500/15 text-blue-300 border-blue-500/30",
  tester:"bg-green-500/15 text-green-300 border-green-500/30",
  viewer:"bg-gray-500/15 text-gray-400 border-gray-500/30",
};
export default function AdminPage() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string|null>(null);
  const load = async () => {
    try { const [u,s] = await Promise.all([listUsers(),getStats()]); setUsers(u); setStats(s); }
    catch(err:any) { toast.error(err.message); } finally { setLoading(false); }
  };
  useEffect(()=>{ load(); },[]);
  const handleRole = async (userId:string, role:UserRole) => {
    setSaving(userId);
    try { await updateUser(userId,role); setUsers(u=>u.map(x=>x.id===userId?{...x,role}:x)); toast.success("Role updated"); }
    catch { toast.error("Failed to update role"); } finally { setSaving(null); }
  };
  const handleToggle = async (user:AppUser) => {
    setSaving(user.id);
    try { await updateUser(user.id,user.role,!user.is_active); setUsers(u=>u.map(x=>x.id===user.id?{...x,is_active:!x.is_active}:x)); toast.success(user.is_active?"Deactivated":"Activated"); }
    catch { toast.error("Failed to update user"); } finally { setSaving(null); }
  };
  return (
    <AppShell>
      <div className="p-8 max-w-4xl">
        <div className="flex items-center gap-2 mb-6"><ShieldCheck size={18} className="text-[var(--accent)]"/><h1 className="text-xl font-semibold tracking-tight">Admin</h1></div>
        {stats&&(<div className="grid grid-cols-3 gap-3 mb-8">
          {[{label:"Users",value:stats.total_users,icon:<Users size={14}/>},{label:"Runs",value:stats.total_runs,icon:<Activity size={14}/>},{label:"Outputs",value:stats.total_outputs,icon:<DollarSign size={14}/>}].map(s=>(
            <div key={s.label} className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-xl p-4">
              <div className="flex items-center gap-2 text-[var(--text-muted)] text-xs mb-1">{s.icon}{s.label}</div>
              <div className="text-2xl font-semibold">{s.value}</div>
            </div>
          ))}
        </div>)}
        <div>
          <h2 className="text-sm font-semibold mb-3">Users</h2>
          <div className="bg-[var(--bg-surface)] border border-[var(--border)] rounded-xl overflow-hidden">
            {loading?<div className="space-y-px">{[1,2,3].map(i=><div key={i} className="h-14 shimmer"/>)}</div>:(
              <table className="w-full">
                <thead><tr className="border-b border-[var(--border)]">
                  {["User","Role","Status","Actions"].map(h=><th key={h} className="text-left text-[11px] text-[var(--text-muted)] font-medium px-4 py-2.5 uppercase tracking-wider">{h}</th>)}
                </tr></thead>
                <tbody>
                  {users.map(user=>(
                    <tr key={user.id} className={clsx("border-b border-[var(--border)] last:border-0",!user.is_active&&"opacity-50")}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-[var(--accent)] flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">{user.name[0].toUpperCase()}</div>
                          <div><div className="text-sm font-medium">{user.name}</div><div className="text-[11px] text-[var(--text-muted)]">{user.email}</div></div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select value={user.role} onChange={e=>handleRole(user.id,e.target.value as UserRole)} disabled={saving===user.id}
                          className={clsx("text-xs px-2 py-1 rounded-md border font-medium bg-transparent cursor-pointer focus:outline-none focus:border-[var(--accent)]",ROLE_STYLES[user.role])}>
                          {ROLES.map(r=><option key={r} value={r} className="bg-[var(--bg-elevated)] text-[var(--text)]">{r}</option>)}
                        </select>
                      </td>
                      <td className="px-4 py-3"><span className={clsx("text-xs px-2 py-0.5 rounded-full border",user.is_active?"bg-green-500/10 text-green-400 border-green-500/20":"bg-red-500/10 text-red-400 border-red-500/20")}>{user.is_active?"Active":"Inactive"}</span></td>
                      <td className="px-4 py-3"><button onClick={()=>handleToggle(user)} disabled={saving===user.id} className="text-xs text-[var(--text-muted)] hover:text-[var(--text)] transition-colors disabled:opacity-50">{user.is_active?"Deactivate":"Activate"}</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
