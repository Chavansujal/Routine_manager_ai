import { Activity, CalendarDays, CloudSun, Compass, LocateFixed, ShieldCheck, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../state/AuthContext";
import { useData } from "../state/DataContext";

const weatherCodeMap = {
  0: "Clear",
  1: "Mostly clear",
  2: "Partly cloudy",
  3: "Cloudy",
  45: "Fog",
  48: "Rime fog",
  51: "Light drizzle",
  53: "Drizzle",
  55: "Heavy drizzle",
  61: "Light rain",
  63: "Rain",
  65: "Heavy rain",
  71: "Light snow",
  73: "Snow",
  75: "Heavy snow",
  80: "Rain showers",
  81: "Showers",
  82: "Heavy showers",
  95: "Thunderstorm"
};

function todayKey() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function formatTime(date) {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function formatDate(date) {
  return date.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
}

export default function CommandCenter() {
  const { user } = useAuth();
  const { analytics, tasks, habits, goals } = useData();
  const [now, setNow] = useState(() => new Date());
  const [weather, setWeather] = useState({ status: "Locating", temperature: null, wind: null, label: "Weather sync" });

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!navigator.geolocation) {
      setWeather({ status: "Unavailable", temperature: null, wind: null, label: "Location blocked" });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        try {
          const params = new URLSearchParams({
            latitude: String(latitude),
            longitude: String(longitude),
            current: "temperature_2m,weather_code,wind_speed_10m",
            timezone: "auto"
          });
          const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
          const data = await response.json();
          setWeather({
            status: weatherCodeMap[data.current?.weather_code] || "Live",
            temperature: Math.round(data.current?.temperature_2m),
            wind: Math.round(data.current?.wind_speed_10m || 0),
            label: "Local conditions"
          });
        } catch {
          setWeather({ status: "Offline", temperature: null, wind: null, label: "Weather paused" });
        }
      },
      () => setWeather({ status: "Permission needed", temperature: null, wind: null, label: "Weather sync" }),
      { maximumAge: 1000 * 60 * 20, timeout: 7000 }
    );
  }, []);

  const mission = useMemo(() => {
    const today = todayKey();
    const nextTask = tasks.find((task) => !task.endedAt && !task.dailyLogs?.some((log) => log.date === today));
    const topGoal = goals.find((goal) => Number(goal.current) < Number(goal.target));
    if (nextTask) return `Next move: ${nextTask.title}`;
    if (topGoal) return `Advance goal: ${topGoal.title}`;
    return "Systems clear. Pick one meaningful next action.";
  }, [tasks, goals]);

  const completedHabits = habits.filter((habit) => habit.logs?.some((log) => log.date === todayKey())).length;
  const readiness = Math.min(100, Math.round(((analytics?.completion || 0) + completedHabits * 12 + (analytics?.streak || 0) * 4) / 1.4));

  return (
    <section className="command-deck">
      <div className="command-orbit" />
      <div className="command-grid-lines" />

      <div className="relative z-10 grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs font-black uppercase tracking-[0.22em] text-cyan-200">
            <span className="hud-pill"><ShieldCheck size={13} /> ProgressOS online</span>
            <span className="hud-pill"><Activity size={13} /> {readiness}% readiness</span>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18, rotateX: 8 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ duration: 0.6 }}
          >
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.26em] text-slate-400">Welcome back, {user.name}</p>
            <h2 className="max-w-4xl text-4xl font-black leading-tight text-white sm:text-5xl xl:text-6xl">
              Tactical daily command center
            </h2>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300 sm:text-base">
              {mission}
            </p>
          </motion.div>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            <div className="holo-tile">
              <CalendarDays size={18} />
              <span>{formatDate(now)}</span>
            </div>
            <div className="holo-tile">
              <Compass size={18} />
              <span>{Intl.DateTimeFormat().resolvedOptions().timeZone}</span>
            </div>
            <div className="holo-tile">
              <Sparkles size={18} />
              <span>{analytics?.pending || 0} actions left</span>
            </div>
          </div>
        </div>

        <motion.div
          className="hud-console"
          initial={{ opacity: 0, y: 24, rotateY: -8 }}
          animate={{ opacity: 1, y: 0, rotateY: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-200">Live matrix</p>
              <p className="mt-2 text-5xl font-black text-white">{formatTime(now)}</p>
              <p className="text-sm text-slate-400">{now.toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" })}</p>
            </div>
            <div className="scanner-core">
              <span />
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="hud-stat">
              <CloudSun size={18} />
              <div>
                <p>{weather.temperature === null ? weather.status : `${weather.temperature}°C`}</p>
                <span>{weather.label}</span>
              </div>
            </div>
            <div className="hud-stat">
              <LocateFixed size={18} />
              <div>
                <p>{weather.wind === null ? "Awaiting" : `${weather.wind} km/h`}</p>
                <span>{weather.status}</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
