import { Focus, Pause, Play, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";

const quotes = [
  "Win the next hour and the day starts listening.",
  "Consistency is quiet until it becomes undeniable.",
  "Focus is a promise you keep with yourself.",
  "Small progress compounds into identity."
];

const playBeep = () => {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 3.0);
  } catch (err) {
    console.error("Audio beep failed", err);
  }
};

export default function PomodoroFocus() {
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const quote = quotes[new Date().getDate() % quotes.length];

  useEffect(() => {
    if (!running) return undefined;
    const timer = setInterval(() => {
      setSeconds((value) => {
        if (value <= 1) {
          setRunning(false);
          playBeep();
          return 0;
        }
        return value - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running]);

  useEffect(() => {
    function handleStartFocus(event) {
      const minutes = Number(event.detail?.minutes) || 25;
      setSeconds(Math.max(1, minutes) * 60);
      setRunning(true);
    }

    window.addEventListener("wavvy:start-focus", handleStartFocus);
    window.addEventListener("wavvy:stop-focus", handleStopFocus);
    return () => {
      window.removeEventListener("wavvy:start-focus", handleStartFocus);
      window.removeEventListener("wavvy:stop-focus", handleStopFocus);
    };

    function handleStopFocus() {
      setRunning(false);
    }
  }, []);

  const minutes = String(Math.floor(seconds / 60)).padStart(2, "0");
  const rest = String(seconds % 60).padStart(2, "0");

  return (
    <section className="grid gap-5 xl:grid-cols-[0.8fr_1.2fr]">
      <div className="glass-card p-5 text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-emerald-300 to-cyan-300 text-slate-950 shadow-glow">
          <Focus />
        </div>
        <h2 className="text-xl font-black text-slate-950 dark:text-white">Focus Mode</h2>
        <p className="mb-6 text-sm text-slate-500 dark:text-slate-400">Pomodoro timer for deep work.</p>
        <motion.div className="text-6xl font-black text-slate-950 dark:text-white" animate={{ scale: running ? [1, 1.02, 1] : 1 }} transition={{ repeat: running ? Infinity : 0, duration: 1.5 }}>
          {minutes}:{rest}
        </motion.div>
        <div className="mt-6 flex justify-center gap-3">
          <button onClick={() => setRunning((value) => !value)} className="icon-button" title={running ? "Pause" : "Start"}>
            {running ? <Pause size={18} /> : <Play size={18} />}
          </button>
          <button onClick={() => { setRunning(false); setSeconds(25 * 60); }} className="icon-button" title="Reset">
            <RotateCcw size={18} />
          </button>
        </div>
      </div>

      <div className="glass-card relative overflow-hidden p-6">
        <div className="absolute right-6 top-6 h-20 w-20 rounded-full bg-cyan-300/20 blur-2xl" />
        <p className="text-sm font-bold uppercase tracking-[0.22em] text-cyan-500">AI productivity suggestion</p>
        <h2 className="mt-4 text-2xl font-black text-slate-950 dark:text-white">{quote}</h2>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-600 dark:text-slate-300">
          Your best next move is to finish one high-priority task before opening another context. Keep today narrow, visible, and finishable.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-3">
          {["Deep Work", "No Multitask", "Ship Today"].map((badge) => (
            <div key={badge} className="rounded-2xl border border-white/10 bg-white/45 px-4 py-3 text-sm font-bold text-slate-700 dark:bg-white/5 dark:text-slate-200">
              {badge}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
