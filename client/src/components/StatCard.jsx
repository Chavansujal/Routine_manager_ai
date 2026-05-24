import { motion } from "framer-motion";

export default function StatCard({ label, value, caption, icon: Icon, accent = "from-cyan-300 to-violet-400" }) {
  return (
    <motion.div className="glass-card p-5" whileHover={{ y: -4 }}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-black text-slate-950 dark:text-white">{value}</p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{caption}</p>
        </div>
        <div className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${accent} text-slate-950 shadow-glow`}>
          <Icon size={20} />
        </div>
      </div>
    </motion.div>
  );
}
