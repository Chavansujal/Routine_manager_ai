import { useMemo } from "react";
import { useData } from "../state/DataContext";
import { CheckCircle2, Target, Flame, ListTodo } from "lucide-react";

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function getWeekDates() {
  const today = new Date();
  const day = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((day + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
}

function getWeekNumber(date) {
  const d = new Date(date);
  const startOfYear = new Date(d.getFullYear(), 0, 1);
  const pastDays = Math.floor((d - startOfYear) / 86400000);
  return Math.ceil((pastDays + startOfYear.getDay() + 1) / 7);
}

function getWeeksOfMonth() {
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weeks = [];
  let weekDays = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(year, month, d);
    const key = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    weekDays.push(key);
    if (date.getDay() === 0 || d === daysInMonth) {
      weeks.push([...weekDays]);
      weekDays = [];
    }
  }
  return weeks.slice(0, 4);
}

function DonutChart({ percent, size = 80, stroke = 10, color, label }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (percent / 100) * circ;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-border-tertiary)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none"
          stroke={color} strokeWidth={stroke}
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.6s ease" }}
        />
        <text
          x={size / 2} y={size / 2}
          textAnchor="middle" dominantBaseline="middle"
          style={{ transform: "rotate(90deg)", transformOrigin: `${size / 2}px ${size / 2}px`, fontSize: 13, fontWeight: 500, fill: "var(--color-text-primary)" }}
        >
          {Math.round(percent)}%
        </text>
      </svg>
      {label && <span style={{ fontSize: 11, color: "var(--color-text-secondary)", textAlign: "center" }}>{label}</span>}
    </div>
  );
}

function BarChart({ data, maxVal, dayLabels, color }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 6, height: 100, padding: "0 4px" }}>
      {data.map((val, i) => {
        const pct = maxVal > 0 ? (val / maxVal) * 100 : 0;
        return (
          <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, height: "100%" }}>
            <div style={{ flex: 1, width: "100%", display: "flex", alignItems: "flex-end" }}>
              <div
                style={{
                  width: "100%",
                  height: `${Math.max(pct, val > 0 ? 4 : 0)}%`,
                  background: color,
                  borderRadius: "3px 3px 0 0",
                  transition: "height 0.5s ease",
                  minHeight: val > 0 ? 4 : 0,
                }}
              />
            </div>
            <span style={{ fontSize: 10, color: "var(--color-text-tertiary)" }}>{dayLabels[i]}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function WeeklyDashboard() {
  const { tasks, habits, goals } = useData();
  const today = todayKey();
  const weekDates = getWeekDates();
  const weeksOfMonth = getWeeksOfMonth();
  const DAY_LABELS = ["M", "T", "W", "T", "F", "S", "S"];

  const summary = useMemo(() => {
    const totalHabitSlots = habits.length * 7;
    const completedHabitSlots = habits.reduce((acc, h) => {
      return acc + weekDates.filter(d => h.logs?.some(l => l.date === d)).length;
    }, 0);
    const habitPct = totalHabitSlots > 0 ? (completedHabitSlots / totalHabitSlots) * 100 : 0;

    const totalTaskSlots = tasks.length;
    const completedTasks = tasks.filter(t => t.dailyLogs?.some(l => l.date === today)).length;
    const taskPct = totalTaskSlots > 0 ? (completedTasks / totalTaskSlots) * 100 : 0;

    const completedGoals = goals.filter(g => Number(g.current) >= Number(g.target)).length;
    const goalPct = goals.length > 0 ? (completedGoals / goals.length) * 100 : 0;

    const overallPct = (habitPct + taskPct + goalPct) / 3;

    return { habitPct, taskPct, goalPct, overallPct, completedHabitSlots, totalHabitSlots, completedTasks, totalTaskSlots, completedGoals };
  }, [tasks, habits, goals, today, weekDates]);

  const weeklyHabitData = useMemo(() => {
    return weeksOfMonth.map((weekDays, wi) => {
      const slots = habits.length * weekDays.length;
      const done = habits.reduce((acc, h) => {
        return acc + weekDays.filter(d => h.logs?.some(l => l.date === d)).length;
      }, 0);
      return { pct: slots > 0 ? (done / slots) * 100 : 0, label: `Week ${wi + 1}` };
    });
  }, [habits, weeksOfMonth]);

  const dailyHabitCounts = useMemo(() => {
    return weekDates.map(d => habits.filter(h => h.logs?.some(l => l.date === d)).length);
  }, [habits, weekDates]);

  const dailyTaskCounts = useMemo(() => {
    return weekDates.map(d => tasks.filter(t => t.dailyLogs?.some(l => l.date === d)).length);
  }, [tasks, weekDates]);

  const categoryData = useMemo(() => {
    const cats = {};
    habits.forEach(h => {
      const cat = h.category || "General";
      if (!cats[cat]) cats[cat] = { total: 0, done: 0 };
      cats[cat].total += 7;
      cats[cat].done += weekDates.filter(d => h.logs?.some(l => l.date === d)).length;
    });
    return Object.entries(cats).map(([name, v]) => ({ name, pct: v.total > 0 ? (v.done / v.total) * 100 : 0, done: v.done, total: v.total }));
  }, [habits, weekDates]);

  const maxDailyHabits = Math.max(...dailyHabitCounts, 1);
  const maxDailyTasks = Math.max(...dailyTaskCounts, 1);

  const COLORS = {
    habits: "#1D9E75",
    tasks: "#378ADD",
    goals: "#D85A30",
    overall: "#7F77DD",
    weekly: ["#9FE1CB", "#5DCAA5", "#1D9E75", "#0F6E56"],
  };

  const monthName = new Date().toLocaleString("default", { month: "long", year: "numeric" });

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="text-xl font-semibold text-slate-100">Weekly progress</h2>
        <p className="text-sm text-slate-400">{monthName}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="glass-card p-5">
          <div className="flex items-center gap-6">
            <DonutChart percent={summary.overallPct} size={96} stroke={12} color={COLORS.overall} />
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-[0.16em] text-slate-400">Overall</p>
              <p className="mt-2 text-3xl font-semibold text-slate-100 leading-none">{summary.completedHabitSlots}</p>
              <p className="mt-2 text-sm text-slate-400">completed of {summary.totalHabitSlots} habit slots</p>
            </div>
          </div>
        </div>

        <div className="glass-card p-5">
          <p className="mb-3 text-[11px] uppercase tracking-[0.16em] text-slate-400">Habits by week</p>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {weeklyHabitData.map((w, i) => (
              <DonutChart key={i} percent={w.pct} size={72} stroke={9} color={COLORS.weekly[i]} label={w.label} />
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: "Habits this week", value: `${Math.round(summary.habitPct)}%`, sub: `${summary.completedHabitSlots} / ${summary.totalHabitSlots} slots`, color: COLORS.habits, icon: <Flame size={16} /> },
          { label: "Tasks completed", value: `${Math.round(summary.taskPct)}%`, sub: `${summary.completedTasks} / ${summary.totalTaskSlots} tasks`, color: COLORS.tasks, icon: <ListTodo size={16} /> },
          { label: "Goals reached", value: `${Math.round(summary.goalPct)}%`, sub: `${summary.completedGoals} / ${goals.length} goals`, color: COLORS.goals, icon: <Target size={16} /> },
        ].map((stat, i) => (
          <div key={i} className="glass-card p-5">
            <div className="flex items-center gap-3 mb-2">
              <span className="text-slate-100" style={{ color: stat.color }}>{stat.icon}</span>
              <span className="text-sm text-slate-400">{stat.label}</span>
            </div>
            <p className="text-2xl font-semibold text-slate-100">{stat.value}</p>
            <p className="mt-1 text-sm text-slate-400">{stat.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="glass-card p-5">
          <p className="mb-3 text-[11px] uppercase tracking-[0.16em] text-slate-400">Daily habit count</p>
          <BarChart data={dailyHabitCounts} maxVal={maxDailyHabits} dayLabels={DAY_LABELS} color={COLORS.habits} />
        </div>
        <div className="glass-card p-5">
          <p className="mb-3 text-[11px] uppercase tracking-[0.16em] text-slate-400">Daily task count</p>
          <BarChart data={dailyTaskCounts} maxVal={maxDailyTasks} dayLabels={DAY_LABELS} color={COLORS.tasks} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="glass-card p-5">
          <p className="mb-3 text-[11px] uppercase tracking-[0.16em] text-slate-400">Habit count by category</p>
          {categoryData.length === 0 && (
            <p className="text-sm text-slate-400">No habits tracked yet.</p>
          )}
          {categoryData.map((cat, i) => (
            <div key={i} className="mb-2">
              <div className="flex items-center justify-between mb-1 text-sm text-slate-100">
                <span>{cat.name}</span>
                <span className="text-slate-400">{cat.done} / {cat.total}</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${cat.pct}%` }} />
              </div>
            </div>
          ))}
        </div>

        <div className="glass-card p-5">
          <p className="mb-3 text-[11px] uppercase tracking-[0.16em] text-slate-400">Goals progress</p>
          {goals.length === 0 && (
            <p className="text-sm text-slate-400">No goals yet.</p>
          )}
          {goals.slice(0, 5).map((goal, i) => {
            const pct = goal.target > 0 ? Math.min((Number(goal.current) / Number(goal.target)) * 100, 100) : 0;
            return (
              <div key={i} className="mb-3">
                <div className="flex items-center justify-between mb-1 text-sm text-slate-100">
                  <span>{goal.title}</span>
                  <span className="text-slate-400">{goal.current ?? 0} / {goal.target}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 100 ? COLORS.habits : COLORS.goals, transition: "width 0.5s ease" }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
