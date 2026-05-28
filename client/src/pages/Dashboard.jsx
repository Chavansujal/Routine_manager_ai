import { motion } from "framer-motion";
import { CheckCircle2, Flame, ListTodo, Target } from "lucide-react";
import { lazy, Suspense } from "react";
import { api } from "../api/http";
import CommandCenter from "../components/CommandCenter";
import CircularProgress from "../components/CircularProgress";
import HabitsGoals from "../components/HabitsGoals";
import Header from "../components/Header";
import LoadingScreen from "../components/LoadingScreen";
import PomodoroFocus from "../components/PomodoroFocus";
import Sidebar from "../components/Sidebar";
import StatCard from "../components/StatCard";
import TaskBoard from "../components/TaskBoard";
import WavvyAgent from "../components/WavvyAgent";
import WeeklyDashboard from "../components/WeeklyDashboard";
import { useAuth } from "../state/AuthContext";
import { useData } from "../state/DataContext";

const AnalyticsPanel = lazy(() => import("../components/AnalyticsPanel"));
const NotesPanel = lazy(() => import("../components/NotesPanel"));

export default function Dashboard() {
  const { user, setUser } = useAuth();
  const { analytics, loading, tasks } = useData();
  const theme = user?.preferences?.theme || "dark";

  async function toggleTheme() {
    const nextTheme = theme === "light" ? "dark" : "light";
    const data = await api("/auth/preferences", { method: "PATCH", body: { theme: nextTheme } });
    setUser(data.user);
  }

  if (loading) return <LoadingScreen />;

  const highPriority = tasks.filter((task) => task.priority === "High" && task.status !== "done").length;

  return (
    <div className="app-shell min-h-screen text-slate-900 dark:text-slate-100">
      <div className="grid min-h-screen lg:grid-cols-[280px_1fr]">
        <Sidebar theme={theme} onTheme={toggleTheme} />
        <main className="min-w-0">
          <Header />
          <div className="space-y-5 px-4 py-5 sm:px-6">
            <CommandCenter />

            <motion.section className="grid gap-5 xl:grid-cols-[1fr_360px]" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard icon={CheckCircle2} label="Done Today" value={analytics?.completed || 0} caption={`${analytics?.allTimeCompletions || 0} total daily checks`} />
                <StatCard icon={ListTodo} label="Left Today" value={analytics?.pending || 0} caption={`${highPriority} high-priority`} accent="from-violet-300 to-fuchsia-300" />
                <StatCard icon={Flame} label="Streak" value={`${analytics?.streak || 0}d`} caption="Consecutive productive days" accent="from-orange-300 to-amber-300" />
                <StatCard icon={Target} label="Score" value={user.productivityScore} caption="Personal productivity score" accent="from-emerald-300 to-cyan-300" />
              </div>
              <div className="glass-card flex items-center justify-center p-5">
                <CircularProgress value={analytics?.completion || 0} />
              </div>
            </motion.section>

            <TaskBoard />
            <Suspense fallback={<div className="glass-card h-72 animate-pulse" />}>
              <AnalyticsPanel />
            </Suspense>
            <Suspense fallback={<div className="glass-card h-72 animate-pulse" />}>
              <NotesPanel />
            </Suspense>
            <HabitsGoals />
            <div className="glass-card p-6">
              <WeeklyDashboard />
            </div>
            <PomodoroFocus />
          </div>
          <WavvyAgent />
        </main>
      </div>
    </div>
  );
}
