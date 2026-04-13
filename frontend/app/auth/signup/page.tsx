"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { Eye, EyeOff, Zap } from "lucide-react";
import toast from "react-hot-toast";
export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name:"", email:"", password:"" });
  const [showPw, setShowPw] = useState(false); const [loading, setLoading] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password.length < 8) { toast.error("Password must be at least 8 characters"); return; }
    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/signup`, {
        method:"POST", headers:{"Content-Type":"application/json"}, body: JSON.stringify(form)
      });
      if (!res.ok) { const err = await res.json(); throw new Error(err.detail||"Signup failed"); }
      await signIn("credentials", { email: form.email, password: form.password, redirect: false });
      router.push("/dashboard");
    } catch(err:any) { toast.error(err.message); } finally { setLoading(false); }
  };
  return (
    <div className="min-h-screen grid-bg flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center gap-2 justify-center mb-8">
          <div className="w-8 h-8 rounded-lg bg-[var(--accent)] flex items-center justify-center"><Zap size={16} className="text-white"/></div>
          <span className="text-lg font-semibold tracking-tight">AccessGen</span>
        </div>
        <div className="glass rounded-2xl p-8">
          <h1 className="text-xl font-semibold mb-1">Create account</h1>
          <p className="text-xs text-[var(--text-muted)] mb-6">First user becomes Admin. Others start as Viewer.</p>
          <form onSubmit={handleSubmit} className="space-y-4">
            {[{k:"name",l:"Full Name",t:"text",p:"Jane Smith"},{k:"email",l:"Email",t:"email",p:"jane@example.com"}].map(({k,l,t,p})=>(
              <div key={k}>
                <label className="text-xs text-[var(--text-subtle)] mb-1.5 block">{l}</label>
                <input type={t} value={(form as any)[k]} onChange={e=>setForm({...form,[k]:e.target.value})} required placeholder={p}
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors"/>
              </div>
            ))}
            <div>
              <label className="text-xs text-[var(--text-subtle)] mb-1.5 block">Password</label>
              <div className="relative">
                <input type={showPw?"text":"password"} value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required minLength={8} placeholder="Min 8 characters"
                  className="w-full bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-[var(--accent)] transition-colors pr-10"/>
                <button type="button" onClick={()=>setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                  {showPw?<EyeOff size={14}/>:<Eye size={14}/>}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="w-full bg-[var(--accent)] hover:bg-[var(--accent-hover)] disabled:opacity-50 text-white rounded-lg py-2.5 text-sm font-medium transition-colors mt-2">
              {loading?"Creating account...":"Create account"}
            </button>
          </form>
          <p className="text-xs text-[var(--text-muted)] text-center mt-5">Already have an account? <Link href="/auth/login" className="text-[var(--accent)] hover:text-[var(--accent-hover)]">Sign in</Link></p>
        </div>
      </div>
    </div>
  );
}
