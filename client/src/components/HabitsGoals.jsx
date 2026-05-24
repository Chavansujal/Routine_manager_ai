import { Flame, Plus, Sparkles, Trophy } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useData } from "../state/DataContext";

function today() {
  return new Date().toISOString().slice(0, 10);
}

export default function HabitsGoals() {
  const { habits, goals, createHabit, toggleHabit, createGoal, updateGoal } = useData();
  const [habitTitle, setHabitTitle] = useState("");
  const [goalTitle, setGoalTitle] = useState("");

  async function addHabit(event) {
    event.preventDefault();
    if (!habitTitle.trim()) return;
    await createHabit({ title: habitTitle });
    setHabitTitle("");
  }

  async function addGoal(event) {
    event.preventDefault();
    if (!goalTitle.trim()) return;
    await createGoal({ title: goalTitle, target: 7 });
    setGoalTitle("");
  }

  return (
    <section className="grid gap-5 xl:grid-cols-2">
      <div className="glass-card p-5">
        <div className="mb-4 flex items-center gap-3">
          <Flame className="text-orange-400" />
          <div>
            <h2 className="text-xl font-black text-slate-950 dark:text-white">Habit Tracker</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Tiny wins, stacked daily.</p>
          </div>
        </div>
        <form onSubmit={addHabit} className="mb-4 flex gap-3">
          <input value={habitTitle} onChange={(event) => setHabitTitle(event.target.value)} className="field" placeholder="New habit" />
          <button className="icon-button" title="Add habit"><Plus size={18} /></button>
        </form>
        <div className="space-y-3">
          {habits.map((habit) => {
            const done = habit.logs?.some((log) => log.date === today());
            return (
              <motion.button
                key={habit._id}
                onClick={() => toggleHabit(habit._id)}
                className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left transition ${
                  done ? "border-emerald-300/50 bg-emerald-300/15" : "border-white/10 bg-white/45 dark:bg-white/5"
                }`}
                whileTap={{ scale: 0.98 }}
              >
                <span className="font-semibold text-slate-800 dark:text-slate-100">{habit.title}</span>
                <span className="text-xs font-bold text-slate-500 dark:text-slate-400">{habit.logs?.length || 0} logs</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="glass-card p-5">
        <div className="mb-4 flex items-center gap-3">
          <Trophy className="text-amber-400" />
          <div>
            <h2 className="text-xl font-black text-slate-950 dark:text-white">Daily Goals</h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">Track meaningful output, not noise.</p>
          </div>
        </div>
        <form onSubmit={addGoal} className="mb-4 flex gap-3">
          <input value={goalTitle} onChange={(event) => setGoalTitle(event.target.value)} className="field" placeholder="New goal" />
          <button className="icon-button" title="Add goal"><Plus size={18} /></button>
        </form>
        <div className="space-y-4">
          {goals.map((goal) => {
            const percent = Math.min(100, Math.round((goal.current / goal.target) * 100));
            return (
              <div key={goal._id} className="rounded-2xl border border-white/10 bg-white/45 p-4 dark:bg-white/5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{goal.title}</span>
                  <button onClick={() => updateGoal(goal._id, { current: Math.min(goal.target, goal.current + 1) })} className="text-cyan-400" title="Add progress">
                    <Sparkles size={18} />
                  </button>
                </div>
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800">
                  <motion.div className="h-2 rounded-full bg-gradient-to-r from-cyan-300 to-emerald-300" animate={{ width: `${percent}%` }} />
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{goal.current} / {goal.target}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
