const STORE_KEY = "progress_manager_store_v1";
const SESSION_KEY = "progress_session";
const REMEMBERED_ACCOUNT_KEY = "progress_remembered_account";

const DEFAULT_PREFERENCES = {
  theme: "dark",
  focusMinutes: 25,
  breakMinutes: 5
};

function now() {
  return new Date().toISOString();
}

function todayKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function daysAgo(amount) {
  const date = new Date();
  date.setDate(date.getDate() - amount);
  return date;
}

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function makeId(prefix) {
  if (globalThis.crypto?.randomUUID) return `${prefix}_${globalThis.crypto.randomUUID()}`;
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

function makeSalt() {
  const bytes = new Uint8Array(16);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function readStore() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORE_KEY));
    return {
      users: stored?.users || [],
      workspaces: stored?.workspaces || {}
    };
  } catch {
    return { users: [], workspaces: {} };
  }
}

function writeStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

export function getToken() {
  return localStorage.getItem(SESSION_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(SESSION_KEY, token);
  else localStorage.removeItem(SESSION_KEY);
}

export function getRememberedAccount() {
  try {
    return JSON.parse(localStorage.getItem(REMEMBERED_ACCOUNT_KEY)) || null;
  } catch {
    return null;
  }
}

function rememberAccount(user) {
  localStorage.setItem(
    REMEMBERED_ACCOUNT_KEY,
    JSON.stringify({ name: user.name, email: user.email, lastSignedInAt: now() })
  );
}

function encodeLegacyPassword(password) {
  return btoa(unescape(encodeURIComponent(String(password))));
}

async function hashPassword(password, salt) {
  const value = `${salt}:${String(password)}`;
  if (!globalThis.crypto?.subtle) return encodeLegacyPassword(value);

  const data = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarColor: user.avatarColor,
    productivityScore: user.productivityScore,
    preferences: user.preferences || DEFAULT_PREFERENCES
  };
}

function getSession() {
  const token = getToken();
  if (!token) throw new Error("Please login first");

  const store = readStore();
  const user = store.users.find((item) => item.token === token);
  if (!user) {
    setToken(null);
    throw new Error("Your session expired");
  }

  const workspace = store.workspaces[user.id] || { tasks: [], habits: [], goals: [], notes: [], plans: [], notifications: [] };
  if (!workspace.notes) workspace.notes = [];
  if (!workspace.plans) workspace.plans = [];
  if (!workspace.notifications) workspace.notifications = [];
  store.workspaces[user.id] = workspace;
  return { store, user, workspace };
}

function saveSession(store, user) {
  writeStore(store);
  return publicUser(user);
}

function sortByCreatedDesc(items) {
  return [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function normalizeTask(payload, order) {
  const timestamp = now();
  return {
    _id: makeId("task"),
    title: payload.title?.trim() || "Untitled task",
    notes: payload.notes || "",
    category: payload.category || "Personal",
    priority: payload.priority || "Medium",
    status: "todo",
    scheduleAt: payload.scheduleAt || null,
    deadline: payload.deadline || null,
    order,
    completedAt: null,
    endedAt: null,
    dailyLogs: [],
    reminder: Boolean(payload.reminder),
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function normalizeHabit(payload) {
  const timestamp = now();
  return {
    _id: makeId("habit"),
    title: payload.title?.trim() || "Untitled habit",
    color: payload.color || "#22c55e",
    target: Number(payload.target) || 1,
    unit: payload.unit || "times",
    logs: [],
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function normalizeGoal(payload) {
  const timestamp = now();
  return {
    _id: makeId("goal"),
    title: payload.title?.trim() || "Untitled goal",
    target: Number(payload.target) || 5,
    current: Number(payload.current) || 0,
    dueDate: payload.dueDate || null,
    accent: payload.accent || "#38bdf8",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function normalizeNote(payload) {
  const timestamp = now();
  return {
    _id: makeId("note"),
    title: payload.title?.trim() || "Untitled note",
    content: payload.content?.trim() || "",
    pinned: Boolean(payload.pinned),
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function normalizePlan(payload) {
  const timestamp = now();
  const items = (payload.items || []).map((item) =>
    typeof item === "string" ? { text: item.trim(), done: false } : { text: item.text?.trim() || "", done: Boolean(item.done) }
  );
  return {
    _id: makeId("plan"),
    title: payload.title?.trim() || `Plan for ${todayKey()}`,
    items,
    date: payload.date || todayKey(),
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function normalizeNotification(payload) {
  const timestamp = now();
  return {
    _id: makeId("notif"),
    title: payload.title?.trim() || "Notification",
    body: payload.body?.trim() || "",
    read: false,
    createdAt: timestamp
  };
}

function isActiveOn(task, date) {
  const start = startOfDay(date);
  const end = new Date(start);
  end.setHours(23, 59, 59, 999);
  return new Date(task.createdAt) <= end && (!task.endedAt || new Date(task.endedAt) >= start);
}

function isCheckedOn(task, date) {
  return task.dailyLogs?.some((log) => log.date === date) || false;
}

function buildAnalytics(tasks) {
  const today = todayKey();
  const activeToday = tasks.filter((task) => isActiveOn(task, new Date()));
  const doneToday = activeToday.filter((task) => isCheckedOn(task, today)).length;
  const completion = activeToday.length ? Math.round((doneToday / activeToday.length) * 100) : 0;

  const last30 = Array.from({ length: 30 }, (_, index) => {
    const date = daysAgo(29 - index);
    const key = todayKey(date);
    const dayTasks = tasks.filter((task) => isActiveOn(task, date));
    const completed = dayTasks.filter((task) => isCheckedOn(task, key)).length;
    return {
      date: key,
      completed,
      pending: Math.max(dayTasks.length - completed, 0),
      total: dayTasks.length
    };
  });

  let streak = 0;
  for (let index = last30.length - 1; index >= 0; index -= 1) {
    const day = last30[index];
    if (day.total > 0 && day.completed === day.total) streak += 1;
    else if (day.total > 0) break;
  }

  const categoryMap = tasks.reduce((acc, task) => {
    acc[task.category] = (acc[task.category] || 0) + 1;
    return acc;
  }, {});

  return {
    completion,
    streak,
    weekly: last30.slice(-7),
    monthly: last30,
    categoryBreakdown: Object.entries(categoryMap).map(([name, value]) => ({ name, value })),
    completed: doneToday,
    pending: Math.max(activeToday.length - doneToday, 0),
    totalActive: activeToday.length,
    allTimeCompletions: tasks.reduce((sum, task) => sum + (task.dailyLogs?.length || 0), 0)
  };
}

function updateProductivityScore(user, tasks) {
  const analytics = buildAnalytics(tasks);
  user.productivityScore = Math.min(100, Math.max(0, Math.round((analytics.completion + analytics.streak * 4) / 1.2)));
}

function createResponse(data) {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve(data));
  });
}

function parsePath(path) {
  return path.split("/").filter(Boolean);
}

export async function api(path, options = {}) {
  const method = options.method || "GET";
  const body = options.body || {};
  const parts = parsePath(path);

  if (path === "/auth/signup" && method === "POST") {
    const { name, email, password } = body;
    if (!name || !email || !password || String(password).length < 6) {
      throw new Error("Name, valid email, and 6+ character password are required");
    }

    const store = readStore();
    const normalizedEmail = String(email).toLowerCase().trim();
    if (store.users.some((user) => user.email === normalizedEmail)) {
      throw new Error("An account with this email already exists");
    }

    const token = makeId("session");
    const passwordSalt = makeSalt();
    const user = {
      id: makeId("user"),
      name: name.trim(),
      email: normalizedEmail,
      passwordHash: await hashPassword(password, passwordSalt),
      passwordSalt,
      token,
      avatarColor: "#22d3ee",
      productivityScore: 0,
      preferences: { ...DEFAULT_PREFERENCES },
      createdAt: now(),
      updatedAt: now()
    };

    store.users.push(user);
    store.workspaces[user.id] = { tasks: [], habits: [], goals: [], notes: [], plans: [], notifications: [] };
    writeStore(store);
    setToken(token);
    rememberAccount(user);
    return createResponse({ token, user: publicUser(user) });
  }

  if (path === "/auth/login" && method === "POST") {
    const store = readStore();
    const user = store.users.find((item) => item.email === String(body.email).toLowerCase().trim());
    const validPassword = user?.passwordHash
      ? user.passwordHash === await hashPassword(body.password, user.passwordSalt || "")
      : user?.password === encodeLegacyPassword(body.password);

    if (!user || !validPassword) {
      throw new Error("Invalid email or password");
    }

    if (!user.passwordHash) {
      user.passwordSalt = makeSalt();
      user.passwordHash = await hashPassword(body.password, user.passwordSalt);
      delete user.password;
    }

    user.token = makeId("session");
    user.updatedAt = now();
    writeStore(store);
    setToken(user.token);
    rememberAccount(user);
    return createResponse({ token: user.token, user: publicUser(user) });
  }

  const { store, user, workspace } = getSession();

  if (path === "/auth/me" && method === "GET") {
    return createResponse({ user: publicUser(user) });
  }

  if (path === "/auth/preferences" && method === "PATCH") {
    user.preferences = { ...(user.preferences || DEFAULT_PREFERENCES), ...body };
    user.updatedAt = now();
    return createResponse({ user: saveSession(store, user) });
  }

  if (path === "/tasks" && method === "GET") {
    const tasks = [...workspace.tasks].sort((a, b) => a.order - b.order || new Date(b.createdAt) - new Date(a.createdAt));
    return createResponse({ tasks });
  }

  if (path === "/tasks" && method === "POST") {
    const task = normalizeTask(body, workspace.tasks.length);
    workspace.tasks.push(task);
    updateProductivityScore(user, workspace.tasks);
    writeStore(store);
    return createResponse({ task });
  }

  if (path === "/tasks/reorder/list" && method === "PATCH") {
    const orderMap = new Map((body.orderedIds || []).map((id, order) => [id, order]));
    workspace.tasks = workspace.tasks
      .map((task) => ({ ...task, order: orderMap.has(task._id) ? orderMap.get(task._id) : task.order }))
      .sort((a, b) => a.order - b.order || new Date(b.createdAt) - new Date(a.createdAt));
    writeStore(store);
    return createResponse({ tasks: workspace.tasks });
  }

  if (parts[0] === "tasks" && parts[2] === "toggle-day" && method === "PATCH") {
    const task = workspace.tasks.find((item) => item._id === parts[1]);
    if (!task) throw new Error("Task not found");
    if (task.endedAt) throw new Error("This routine has ended");

    const date = body.date || todayKey();
    const logIndex = task.dailyLogs.findIndex((log) => log.date === date);
    if (logIndex >= 0) task.dailyLogs.splice(logIndex, 1);
    else task.dailyLogs.push({ date, completedAt: now() });

    const completedToday = isCheckedOn(task, todayKey());
    task.status = completedToday ? "done" : "todo";
    task.completedAt = completedToday ? now() : null;
    task.updatedAt = now();
    updateProductivityScore(user, workspace.tasks);
    writeStore(store);
    return createResponse({ task });
  }

  if (parts[0] === "tasks" && parts[2] === "end" && method === "PATCH") {
    const task = workspace.tasks.find((item) => item._id === parts[1]);
    if (!task) throw new Error("Task not found");
    task.endedAt = now();
    task.status = "done";
    task.updatedAt = now();
    updateProductivityScore(user, workspace.tasks);
    writeStore(store);
    return createResponse({ task });
  }

  if (parts[0] === "tasks" && parts.length === 2 && method === "PATCH") {
    const task = workspace.tasks.find((item) => item._id === parts[1]);
    if (!task) throw new Error("Task not found");
    Object.assign(task, body, { updatedAt: now() });
    if (body.status === "done" && !body.completedAt) task.completedAt = now();
    if (body.status === "todo") task.completedAt = null;
    updateProductivityScore(user, workspace.tasks);
    writeStore(store);
    return createResponse({ task });
  }

  if (parts[0] === "tasks" && parts.length === 2 && method === "DELETE") {
    workspace.tasks = workspace.tasks.filter((item) => item._id !== parts[1]);
    updateProductivityScore(user, workspace.tasks);
    writeStore(store);
    return createResponse(null);
  }

  if (path === "/habits" && method === "GET") {
    return createResponse({ habits: sortByCreatedDesc(workspace.habits) });
  }

  if (path === "/habits" && method === "POST") {
    const habit = normalizeHabit(body);
    workspace.habits.unshift(habit);
    writeStore(store);
    return createResponse({ habit });
  }

  if (parts[0] === "habits" && parts[2] === "toggle" && method === "PATCH") {
    const habit = workspace.habits.find((item) => item._id === parts[1]);
    if (!habit) throw new Error("Habit not found");

    const date = todayKey();
    const logIndex = habit.logs.findIndex((log) => log.date === date);
    if (logIndex >= 0) habit.logs.splice(logIndex, 1);
    else habit.logs.push({ date, value: 1 });
    habit.updatedAt = now();
    writeStore(store);
    return createResponse({ habit });
  }

  if (path === "/goals" && method === "GET") {
    return createResponse({ goals: sortByCreatedDesc(workspace.goals) });
  }

  if (path === "/goals" && method === "POST") {
    const goal = normalizeGoal(body);
    workspace.goals.unshift(goal);
    writeStore(store);
    return createResponse({ goal });
  }

  if (parts[0] === "goals" && parts.length === 2 && method === "PATCH") {
    const goal = workspace.goals.find((item) => item._id === parts[1]);
    if (!goal) throw new Error("Goal not found");
    Object.assign(goal, body, { updatedAt: now() });
    writeStore(store);
    return createResponse({ goal });
  }

  if (parts[0] === "habits" && parts.length === 2 && method === "DELETE") {
    workspace.habits = workspace.habits.filter((item) => item._id !== parts[1]);
    writeStore(store);
    return createResponse(null);
  }

  if (parts[0] === "goals" && parts.length === 2 && method === "DELETE") {
    workspace.goals = workspace.goals.filter((item) => item._id !== parts[1]);
    writeStore(store);
    return createResponse(null);
  }

  if (path === "/notes" && method === "GET") {
    return createResponse({ notes: sortByCreatedDesc(workspace.notes) });
  }

  if (path === "/notes" && method === "POST") {
    const note = normalizeNote(body);
    workspace.notes.unshift(note);
    writeStore(store);
    return createResponse({ note });
  }

  if (parts[0] === "notes" && parts.length === 2 && method === "PATCH") {
    const note = workspace.notes.find((item) => item._id === parts[1]);
    if (!note) throw new Error("Note not found");
    Object.assign(note, body, { updatedAt: now() });
    writeStore(store);
    return createResponse({ note });
  }

  if (parts[0] === "notes" && parts.length === 2 && method === "DELETE") {
    workspace.notes = workspace.notes.filter((item) => item._id !== parts[1]);
    writeStore(store);
    return createResponse(null);
  }

  if (path === "/plans" && method === "GET") {
    return createResponse({ plans: sortByCreatedDesc(workspace.plans) });
  }

  if (path === "/plans" && method === "POST") {
    const plan = normalizePlan(body);
    workspace.plans.unshift(plan);
    writeStore(store);
    return createResponse({ plan });
  }

  if (parts[0] === "plans" && parts.length === 2 && method === "PATCH") {
    const plan = workspace.plans.find((item) => item._id === parts[1]);
    if (!plan) throw new Error("Plan not found");
    if (body.title) plan.title = body.title;
    if (body.items) plan.items = body.items.map((item) =>
      typeof item === "string" ? { text: item.trim(), done: false } : { text: item.text?.trim() || "", done: Boolean(item.done) }
    );
    if (body.date) plan.date = body.date;
    plan.updatedAt = now();
    writeStore(store);
    return createResponse({ plan });
  }

  if (parts[0] === "plans" && parts.length === 2 && method === "DELETE") {
    workspace.plans = workspace.plans.filter((item) => item._id !== parts[1]);
    writeStore(store);
    return createResponse(null);
  }

  if (path === "/analytics" && method === "GET") {
    updateProductivityScore(user, workspace.tasks);
    writeStore(store);
    return createResponse(buildAnalytics(workspace.tasks));
  }

  if (path === "/notifications" && method === "GET") {
    return createResponse({ notifications: sortByCreatedDesc(workspace.notifications || []) });
  }

  if (path === "/notifications" && method === "POST") {
    const notification = normalizeNotification(body);
    workspace.notifications.unshift(notification);
    writeStore(store);
    return createResponse({ notification });
  }

  if (parts[0] === "notifications" && parts.length === 2 && method === "PATCH") {
    const notification = workspace.notifications.find((item) => item._id === parts[1]);
    if (!notification) throw new Error("Notification not found");
    Object.assign(notification, body);
    writeStore(store);
    return createResponse({ notification });
  }

  if (path === "/notifications/clear" && method === "POST") {
    workspace.notifications = [];
    writeStore(store);
    return createResponse(null);
  }

  throw new Error("Local action not supported");
}
