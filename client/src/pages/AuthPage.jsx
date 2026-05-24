import { motion } from "framer-motion";
import { ArrowRight, Lock, Mail, User } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";
import { getRememberedAccount } from "../api/http";
import { useAuth } from "../state/AuthContext";

export default function AuthPage() {
  const { login, signup } = useAuth();
  const rememberedAccount = getRememberedAccount();
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: rememberedAccount?.name || "Sujal", email: rememberedAccount?.email || "", password: "" });
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      if (mode === "login") await login({ email: form.email, password: form.password });
      else await signup(form);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-bg grid min-h-screen place-items-center px-4 py-10">
      <motion.section className="grid w-full max-w-6xl overflow-hidden rounded-[2rem] border border-white/20 bg-white/65 shadow-premium backdrop-blur-2xl dark:bg-slate-950/65 lg:grid-cols-2" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }}>
        <div className="relative min-h-[560px] overflow-hidden bg-slate-950 p-8 text-white">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,.35),transparent_34%),radial-gradient(circle_at_80%_0%,rgba(167,139,250,.34),transparent_30%),radial-gradient(circle_at_50%_90%,rgba(52,211,153,.22),transparent_36%)]" />
          <div className="relative z-10 flex h-full flex-col justify-between">
            <div className="flex items-center gap-3">
              <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-xl font-black text-slate-950">P</div>
              <div>
                <p className="font-black">ProgressOS</p>
                <p className="text-sm text-slate-300">Premium productivity workspace</p>
              </div>
            </div>
            <div>
              <p className="mb-4 text-sm font-bold uppercase tracking-[0.24em] text-cyan-200">Daily progress manager</p>
              <h1 className="max-w-xl text-5xl font-black leading-tight tracking-normal">Plan the day, protect focus, measure progress.</h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">
                A beautiful command center for routines, streaks, goals, habits, Pomodoro sessions, analytics, and fast browser-saved progress.
              </p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {["stay login","stay consistent", "progress.."].map((item) => (
                <div key={item} className="rounded-2xl border border-white/10 bg-white/10 p-4 text-sm font-bold backdrop-blur">{item}</div>
              ))}
            </div>
          </div>
        </div>

        <div className="p-6 sm:p-10">
          <div className="mb-8 inline-flex rounded-2xl bg-slate-100 p-1 dark:bg-white/10">
            {["login", "signup"].map((item) => (
              <button key={item} onClick={() => setMode(item)} className={`rounded-xl px-5 py-2 text-sm font-bold capitalize transition ${mode === item ? "bg-white text-slate-950 shadow-sm dark:bg-slate-950 dark:text-white" : "text-slate-500"}`}>
                {item}
              </button>
            ))}
          </div>
          <h2 className="text-3xl font-black text-slate-950 dark:text-white">{mode === "login" ? "Welcome back" : "Create your account"}</h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Your account stays remembered in this browser, and signed-in sessions remain active across refreshes.</p>

          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === "signup" && (
              <label className="auth-field">
                <User size={18} />
                <input value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Full name" />
              </label>
            )}
            <label className="auth-field">
              <Mail size={18} />
              <input value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="Email address" type="email" />
            </label>
            <label className="auth-field">
              <Lock size={18} />
              <input value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Password" type="password" />
            </label>
            <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 px-5 py-4 font-bold text-white shadow-glow transition hover:-translate-y-0.5 disabled:opacity-60 dark:bg-white dark:text-slate-950">
              {loading ? "Please wait" : mode === "login" ? "Login" : "Sign up"}
              <ArrowRight size={18} />
            </button>
          </form>
        </div>
      </motion.section>
    </main>
  );
}
