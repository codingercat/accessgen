"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Zap, LayoutDashboard, FlaskConical, History, ShieldCheck, LogOut } from "lucide-react";
import clsx from "clsx";
const NAV = [
  { href:"/dashboard", label:"Dashboard", icon:LayoutDashboard, roles:["admin","researcher","tester","viewer"] },
  { href:"/workspace",  label:"Workspace",  icon:FlaskConical,   roles:["admin","researcher","tester"] },
  { href:"/history",    label:"History",    icon:History,        roles:["admin","researcher","tester","viewer"] },
  { href:"/admin",      label:"Admin",      icon:ShieldCheck,    roles:["admin"] },
];
const ROLE_COLORS: Record<string,string> = {
  admin:"bg-purple-500/15 text-purple-300", researcher:"bg-blue-500/15 text-blue-300",
  tester:"bg-green-500/15 text-green-300",  viewer:"bg-gray-500/15 text-gray-300",
};
export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = (session?.user as any)?.role || "viewer";
  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="w-56 flex-shrink-0 border-r border-[var(--border)] bg-[var(--bg-surface)] flex flex-col">
        <div className="px-4 py-5 border-b border-[var(--border)] flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-md bg-[var(--accent)] flex items-center justify-center flex-shrink-0"><Zap size={14} className="text-white"/></div>
          <span className="font-semibold text-sm tracking-tight">AccessGen</span>
        </div>
        <nav className="flex-1 px-2 py-4 space-y-0.5 overflow-y-auto">
          {NAV.filter(n=>n.roles.includes(role)).map(({ href, label, icon: Icon }) => {
            const active = pathname.startsWith(href);
            return (
              <Link key={href} href={href} className={clsx("flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors",
                active ? "bg-[var(--accent-muted)] text-[var(--accent-hover)] font-medium"
                       : "text-[var(--text-subtle)] hover:text-[var(--text)] hover:bg-[var(--bg-elevated)]")}>
                <Icon size={15}/>{label}
              </Link>
            );
          })}
        </nav>
        <div className="px-2 py-3 border-t border-[var(--border)]">
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
            <div className="w-7 h-7 rounded-full bg-[var(--accent)] flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
              {session?.user?.name?.[0]?.toUpperCase() || "?"}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-medium truncate">{session?.user?.name}</div>
              <span className={clsx("text-[10px] px-1.5 py-0.5 rounded-full font-medium", ROLE_COLORS[role])}>{role}</span>
            </div>
            <button onClick={()=>signOut({callbackUrl:"/auth/login"})} className="text-[var(--text-muted)] hover:text-[var(--error)] transition-colors" title="Sign out">
              <LogOut size={13}/>
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto bg-[var(--bg)]">{children}</main>
    </div>
  );
}
