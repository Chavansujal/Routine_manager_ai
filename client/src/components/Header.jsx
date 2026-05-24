import { useState } from "react";
import { Bell, Check, Download, LogOut, Search } from "lucide-react";
import { useAuth } from "../state/AuthContext";
import { useData } from "../state/DataContext";

function greeting() {
  const hour = new Date().getHours();

  if (hour < 12) return "Good Morning";
  if (hour < 17) return "Good Afternoon";

  return "Good Evening";
}

export default function Header() {
  const { user, logout } = useAuth();

  const {
    analytics,
    tasks,
    notifications = [],
    markNotificationRead,
    clearNotifications,
  } = useData();

  const [showNotifications, setShowNotifications] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;

  async function exportPdf() {
    const { default: jsPDF } = await import("jspdf");

    const doc = new jsPDF();

    doc.setFontSize(20);
    doc.text("Weekly Productivity Report", 16, 20);

    doc.setFontSize(11);
    doc.text(
      `${user.name} - ${new Date().toLocaleDateString()}`,
      16,
      32
    );

    doc.text(`Completion: ${analytics?.completion || 0}%`, 16, 44);

    doc.text(
      `Streak: ${analytics?.streak || 0} productive days`,
      16,
      52
    );

    doc.text(
      `Tasks: ${analytics?.completed || 0} completed, ${
        analytics?.pending || 0
      } pending`,
      16,
      60
    );

    tasks.slice(0, 12).forEach((task, index) => {
      doc.text(
        `${index + 1}. ${task.title} [${task.status}]`,
        16,
        76 + index * 8
      );
    });

    doc.save("productivity-report.pdf");
  }

  return (
    <>
      {/* BACKDROP */}
      {showNotifications && (
        <div
          className="fixed inset-0 z-[9998] bg-black/20 backdrop-blur-sm"
          onClick={() => setShowNotifications(false)}
        />
      )}

      <header className="relative z-40 flex flex-col gap-4 border-b border-white/10 bg-black/20 px-4 py-5 backdrop-blur-2xl sm:px-6 lg:flex-row lg:items-center lg:justify-between">
        {/* LEFT */}
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-cyan-200">
            {greeting()}, {user.name}
          </p>

          <h1 className="mt-1 text-2xl font-black tracking-normal text-white sm:text-3xl">
            Wavvy Command Manager
          </h1>
        </div>

        {/* RIGHT */}
        <div className="flex flex-wrap items-center gap-3">
          {/* SEARCH */}
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-3 shadow-sm backdrop-blur sm:min-w-72">
            <Search size={18} className="text-slate-400" />

            <input
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-400"
              placeholder="Search your work"
            />
          </label>

          {/* NOTIFICATIONS */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="icon-button relative"
              title="Notifications"
            >
              <Bell size={18} />

              {unreadCount > 0 && (
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
              )}
            </button>
          </div>

          {/* EXPORT */}
          <button
            onClick={exportPdf}
            className="icon-button"
            title="Export PDF"
          >
            <Download size={18} />
          </button>

          {/* LOGOUT */}
          <button
            onClick={logout}
            className="icon-button"
            title="Logout"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* FLOATING NOTIFICATION POPUP */}
      {showNotifications && (
        <div className="fixed right-6 top-24 z-[9999] w-80 rounded-2xl border border-white/10 bg-white/95 p-4 shadow-2xl backdrop-blur-2xl dark:bg-slate-950/95">
          {/* HEADER */}
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold text-slate-950 dark:text-white">
              Notifications
            </h3>

            {notifications.length > 0 && (
              <button
                onClick={clearNotifications}
                className="text-xs font-semibold text-rose-500 transition hover:text-rose-400"
              >
                Clear All
              </button>
            )}
          </div>

          {/* LIST */}
          <div className="max-h-80 space-y-2 overflow-y-auto pr-1">
            {notifications.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-500">
                All caught up!
              </p>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif._id}
                  className={`flex items-start justify-between gap-3 rounded-xl p-3 text-sm transition ${
                    notif.read
                      ? "bg-white/5 opacity-60"
                      : "bg-cyan-50 dark:bg-white/10"
                  }`}
                >
                  <div className="flex-1">
                    <p className="font-semibold text-slate-950 dark:text-white">
                      {notif.title}
                    </p>

                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      {notif.body}
                    </p>

                    <p className="mt-2 text-[10px] text-slate-400">
                      {new Date(notif.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>

                  {!notif.read && (
                    <button
                      onClick={() =>
                        markNotificationRead(notif._id)
                      }
                      className="text-cyan-500 transition hover:text-cyan-400"
                      title="Mark as read"
                    >
                      <Check size={15} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
}