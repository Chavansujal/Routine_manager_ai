import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useData } from "../state/DataContext";

const colors = ["#22d3ee", "#a78bfa", "#34d399", "#f59e0b", "#f472b6", "#60a5fa", "#fb7185", "#c4b5fd"];

export default function AnalyticsPanel() {
  const { analytics } = useData();
  const weekly = analytics?.weekly || [];
  const categories = analytics?.categoryBreakdown || [];

  return (
    <section className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
      <div className="glass-card p-5">
        <div className="mb-4">
          <h2 className="text-xl font-black text-slate-950 dark:text-white">Weekly Performance</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Completed versus pending momentum.</p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weekly}>
              <defs>
                <linearGradient id="done" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.55} />
                  <stop offset="95%" stopColor="#22d3ee" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="pending" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#a78bfa" stopOpacity={0.45} />
                  <stop offset="95%" stopColor="#a78bfa" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,.22)" />
              <XAxis dataKey="date" tick={{ fill: "#94a3b8", fontSize: 11 }} tickFormatter={(value) => value.slice(5)} />
              <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
              <Tooltip contentStyle={{ borderRadius: 18, border: 0, background: "rgba(15,23,42,.92)", color: "white" }} />
              <Area type="monotone" dataKey="completed" stroke="#22d3ee" fill="url(#done)" strokeWidth={3} />
              <Area type="monotone" dataKey="pending" stroke="#a78bfa" fill="url(#pending)" strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="glass-card p-5">
        <div className="mb-4">
          <h2 className="text-xl font-black text-slate-950 dark:text-white">Task Categories</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Where your attention is going.</p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            {categories.length ? (
              <PieChart>
                <Pie data={categories} dataKey="value" nameKey="name" innerRadius={62} outerRadius={96} paddingAngle={4}>
                  {categories.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 18, border: 0, background: "rgba(15,23,42,.92)", color: "white" }} />
              </PieChart>
            ) : (
              <BarChart data={[{ name: "Start", value: 1 }]}>
                <Bar dataKey="value" fill="#22d3ee" radius={[12, 12, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}
