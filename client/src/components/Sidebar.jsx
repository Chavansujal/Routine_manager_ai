import { BarChart3, CalendarDays, Focus, ListTodo, Moon, Sun, Target, Trophy, UserRound } from "lucide-react";
import { motion } from "framer-motion";

const items = [
  { icon: BarChart3, label: "Overview" },
  { icon: ListTodo, label: "Tasks" },
  { icon: Target, label: "Goals" },
  { icon: CalendarDays, label: "Planner" },
  { icon: Focus, label: "Focus" },
  { icon: Trophy, label: "Badges" },
  { icon: UserRound, label: "Profile" }
];

export default function Sidebar({ theme, onTheme }) {
  return (
    <aside className="hidden border-r border-white/10 bg-black/35 px-4 py-6 backdrop-blur-2xl lg:block">
      <div className="mb-8 flex items-center gap-3 px-2">
        <div className="grid h-11 w-11 place-items-center rounded-xl border border-cyan-200/30 bg-cyan-300/10 text-lg font-black text-cyan-100 shadow-glow">
          W
        </div>
        <div>
          <p className="text-sm font-bold text-white">WavvyOS</p>
          <p className="text-xs text-slate-400">Daily command center</p>
        </div>
      </div>

      <nav className="space-y-2">
        {items.map((item, index) => {
          const Icon = item.icon;
          return (
            <motion.button
              key={item.label}
              className={`group flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm transition ${
                index === 0
                  ? "border border-cyan-200/20 bg-black text-slate-950 shadow-premium"
                  : "border border-transparent text-slate-300 hover:border-white/10 hover:bg-white/10"
              }`}
              whileHover={{ x: 4 }}
            >
              <Icon size={18} />
              {item.label}
            </motion.button>
          );
        })}
      </nav>

      <button
        onClick={onTheme}
        className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/10 px-4 py-3 text-sm font-semibold text-slate-100 shadow-sm transition hover:-translate-y-0.5 hover:bg-white/15"
      >
        {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
        {theme === "light" ? "Dark mode" : "Light mode"}
      </button>
    </aside>
  );
}
