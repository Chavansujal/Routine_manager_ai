import { createContext, useContext, useEffect, useMemo, useState, useRef } from "react";
import toast from "react-hot-toast";
import { api } from "../api/http";
import { useAuth } from "./AuthContext";

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [habits, setHabits] = useState([]);
  const [goals, setGoals] = useState([]);
  const [notes, setNotes] = useState([]);
  const [plans, setPlans] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const notifiedTasks = useRef(new Set());

  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!tasks.length) return;
    const interval = setInterval(() => {
      const now = new Date();
      tasks.forEach((task) => {
        if (!task.endedAt && task.deadline) {
          const deadlineDate = new Date(task.deadline);
          if (now > deadlineDate && !notifiedTasks.current.has(task._id)) {
            addNotification({ title: "Task Missed", body: `You missed the deadline for: ${task.title}` });
            notifiedTasks.current.add(task._id);
          }
        }
      });
    }, 60000);

    const now = new Date();
    tasks.forEach((task) => {
      if (!task.endedAt && task.deadline) {
        const deadlineDate = new Date(task.deadline);
        if (now > deadlineDate && !notifiedTasks.current.has(task._id)) {
          addNotification({ title: "Task Missed", body: `You missed the deadline for: ${task.title}` });
          notifiedTasks.current.add(task._id);
        }
      }
    });

    return () => clearInterval(interval);
  }, [tasks]);

  async function refresh() {
    setLoading(true);
    try {
      const [taskData, habitData, goalData, noteData, planData, analyticData, notifData] = await Promise.all([
        api("/tasks"),
        api("/habits"),
        api("/goals"),
        api("/notes"),
        api("/plans"),
        api("/analytics"),
        api("/notifications")
      ]);
      setTasks(taskData.tasks);
      setHabits(habitData.habits);
      setGoals(goalData.goals);
      setNotes(noteData.notes);
      setPlans(planData.plans);
      setAnalytics(analyticData);
      setNotifications(notifData.notifications || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) refresh();
  }, [user]);

  async function createTask(payload) {
    const data = await api("/tasks", { method: "POST", body: payload });
    setTasks((items) => [...items, data.task]);
    refresh();
    toast.success("Task added");
  }

  async function updateTask(id, payload) {
    const data = await api(`/tasks/${id}`, { method: "PATCH", body: payload });
    setTasks((items) => items.map((item) => (item._id === id ? data.task : item)));
    refresh();
  }

  async function toggleTaskToday(id) {
    const date = new Date();
    const localDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const data = await api(`/tasks/${id}/toggle-day`, { method: "PATCH", body: { date: localDate } });
    setTasks((items) => items.map((item) => (item._id === id ? data.task : item)));
    refresh();
  }

  async function endTask(id) {
    const data = await api(`/tasks/${id}/end`, { method: "PATCH" });
    setTasks((items) => items.map((item) => (item._id === id ? data.task : item)));
    refresh();
    toast.success("Routine ended");
  }

  async function deleteTask(id) {
    await api(`/tasks/${id}`, { method: "DELETE" });
    setTasks((items) => items.filter((item) => item._id !== id));
    refresh();
  }

  async function reorderTasks(orderedIds) {
    setTasks((items) => orderedIds.map((id) => items.find((item) => item._id === id)).filter(Boolean));
    const data = await api("/tasks/reorder/list", { method: "PATCH", body: { orderedIds } });
    setTasks(data.tasks);
  }

  async function createHabit(payload) {
    const data = await api("/habits", { method: "POST", body: payload });
    setHabits((items) => [data.habit, ...items]);
  }

  async function toggleHabit(id) {
    const data = await api(`/habits/${id}/toggle`, { method: "PATCH" });
    setHabits((items) => items.map((item) => (item._id === id ? data.habit : item)));
  }

  async function deleteHabit(id) {
    await api(`/habits/${id}`, { method: "DELETE" });
    setHabits((items) => items.filter((item) => item._id !== id));
    toast.success("Habit removed");
  }

  async function createGoal(payload) {
    const data = await api("/goals", { method: "POST", body: payload });
    setGoals((items) => [data.goal, ...items]);
  }

  async function updateGoal(id, payload) {
    const data = await api(`/goals/${id}`, { method: "PATCH", body: payload });
    setGoals((items) => items.map((item) => (item._id === id ? data.goal : item)));
  }

  async function deleteGoal(id) {
    await api(`/goals/${id}`, { method: "DELETE" });
    setGoals((items) => items.filter((item) => item._id !== id));
    toast.success("Goal removed");
  }

  async function createNote(payload) {
    const data = await api("/notes", { method: "POST", body: payload });
    setNotes((items) => [data.note, ...items]);
    toast.success("Note saved");
  }

  async function updateNote(id, payload) {
    const data = await api(`/notes/${id}`, { method: "PATCH", body: payload });
    setNotes((items) => items.map((item) => (item._id === id ? data.note : item)));
  }

  async function deleteNote(id) {
    await api(`/notes/${id}`, { method: "DELETE" });
    setNotes((items) => items.filter((item) => item._id !== id));
    toast.success("Note deleted");
  }

  async function createPlan(payload) {
    const data = await api("/plans", { method: "POST", body: payload });
    setPlans((items) => [data.plan, ...items]);
    toast.success("Plan created");
  }

  async function updatePlan(id, payload) {
    const data = await api(`/plans/${id}`, { method: "PATCH", body: payload });
    setPlans((items) => items.map((item) => (item._id === id ? data.plan : item)));
  }

  async function deletePlan(id) {
    await api(`/plans/${id}`, { method: "DELETE" });
    setPlans((items) => items.filter((item) => item._id !== id));
  }

  async function addNotification(payload) {
    const data = await api("/notifications", { method: "POST", body: payload });
    setNotifications((items) => [data.notification, ...items]);
    
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(payload.title, { body: payload.body, icon: "/wavvy-icon.svg" });
    } else {
      toast.error(`${payload.title}: ${payload.body}`);
    }
  }

  async function markNotificationRead(id) {
    const data = await api(`/notifications/${id}`, { method: "PATCH", body: { read: true } });
    setNotifications((items) => items.map((item) => (item._id === id ? data.notification : item)));
  }

  async function clearNotifications() {
    await api("/notifications/clear", { method: "POST" });
    setNotifications([]);
  }

  const value = useMemo(
    () => ({
      tasks,
      habits,
      goals,
      notes,
      plans,
      notifications,
      analytics,
      loading,
      refresh,
      createTask,
      updateTask,
      toggleTaskToday,
      endTask,
      deleteTask,
      reorderTasks,
      createHabit,
      toggleHabit,
      deleteHabit,
      createGoal,
      updateGoal,
      deleteGoal,
      createNote,
      updateNote,
      deleteNote,
      createPlan,
      updatePlan,
      deletePlan,
      addNotification,
      markNotificationRead,
      clearNotifications
    }),
    [tasks, habits, goals, notes, plans, notifications, analytics, loading]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  return useContext(DataContext);
}
