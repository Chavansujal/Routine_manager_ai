import { motion } from "framer-motion";

export default function CircularProgress({ value }) {
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (value / 100) * circumference;

  return (
    <div className="relative grid place-items-center">
      <svg className="h-40 w-40 -rotate-90">
        <circle cx="80" cy="80" r={radius} stroke="currentColor" strokeWidth="12" fill="none" className="text-slate-200 dark:text-slate-800" />
        <motion.circle
          cx="80"
          cy="80"
          r={radius}
          stroke="url(#progress)"
          strokeWidth="12"
          fill="none"
          strokeLinecap="round"
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          strokeDasharray={circumference}
        />
        <defs>
          <linearGradient id="progress" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#22d3ee" />
            <stop offset="1" stopColor="#a78bfa" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <p className="text-4xl font-black text-slate-950 dark:text-white">{value}%</p>
        <p className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">today</p>
      </div>
    </div>
  );
}
