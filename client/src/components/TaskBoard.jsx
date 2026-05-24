import { closestCenter, DndContext } from "@dnd-kit/core";
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Archive, CheckSquare2, Clock, GripVertical, Pencil, Plus, Square, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useMemo, useState } from "react";
import { useData } from "../state/DataContext";

const categories = ["Study", "Workout", "Coding", "Health", "Reading", "Projects", "Meetings", "Personal"];

function todayKey() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function SortableTask({ task, onToggle, onEnd, onDelete, onEdit }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: task._id });
  const style = { transform: CSS.Transform.toString(transform), transition };
  const doneToday = task.dailyLogs?.some((log) => log.date === todayKey());
  const ended = Boolean(task.endedAt);

  return (
    <motion.div
      ref={setNodeRef}
      style={style}
      layout
      className={`task-row ${ended ? "opacity-60" : ""}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <button {...attributes} {...listeners} className="cursor-grab text-slate-400" title="Drag task">
        <GripVertical size={18} />
      </button>
      <button
        onClick={() => onToggle(task)}
        disabled={ended}
        className={`daily-check ${doneToday ? "text-emerald-400" : "text-slate-400"}`}
        title={doneToday ? "Uncheck today" : "Check today"}
      >
        {doneToday ? <CheckSquare2 size={24} /> : <Square size={24} />}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`truncate font-semibold ${ended ? "line-through" : ""}`}>{task.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>{task.category}</span>
          <span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
          <span>{task.dailyLogs?.length || 0} daily checks</span>
          {ended && <span className="priority bg-slate-200 text-slate-500 dark:bg-slate-800">Ended</span>}
          {task.deadline && (
            <span className="inline-flex items-center gap-1">
              <Clock size={12} /> {new Date(task.deadline).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
        </div>
      </div>
      <button onClick={() => onEdit(task)} className="icon-mini" title="Edit">
        <Pencil size={15} />
      </button>
      {!ended && (
        <button onClick={() => onEnd(task._id)} className="icon-mini text-amber-400" title="End routine">
          <Archive size={15} />
        </button>
      )}
      <button onClick={() => onDelete(task._id)} className="icon-mini text-rose-400" title="Delete">
        <Trash2 size={15} />
      </button>
    </motion.div>
  );
}

export default function TaskBoard() {
  const { tasks, createTask, updateTask, toggleTaskToday, endTask, deleteTask, reorderTasks } = useData();
  const [filter, setFilter] = useState("All");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ title: "", category: "Coding", priority: "Medium", deadline: "" });

  const activeTasks = useMemo(() => tasks.filter((task) => !task.endedAt), [tasks]);
  const visible = useMemo(() => {
    const source = filter === "Ended" ? tasks.filter((task) => task.endedAt) : activeTasks;
    return filter === "All" || filter === "Ended" ? source : source.filter((task) => task.category === filter);
  }, [tasks, activeTasks, filter]);

  function reset() {
    setEditing(null);
    setForm({ title: "", category: "Coding", priority: "Medium", deadline: "" });
  }

  async function submit(event) {
    event.preventDefault();
    if (!form.title.trim()) return;
    const payload = { ...form, deadline: form.deadline || undefined };
    if (editing) await updateTask(editing._id, payload);
    else await createTask(payload);
    reset();
  }

  function edit(task) {
    setEditing(task);
    setForm({
      title: task.title,
      category: task.category,
      priority: task.priority,
      deadline: task.deadline ? new Date(task.deadline).toISOString().slice(0, 16) : ""
    });
  }

  function onDragEnd(event) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = tasks.findIndex((task) => task._id === active.id);
    const newIndex = tasks.findIndex((task) => task._id === over.id);
    reorderTasks(arrayMove(tasks, oldIndex, newIndex).map((task) => task._id));
  }

  return (
    <section className="glass-card p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-black text-slate-950 dark:text-white">Daily Tasks & Routine</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Add routines once, then check them off every day until you end them.</p>
        </div>
        <select value={filter} onChange={(event) => setFilter(event.target.value)} className="field w-full sm:w-44">
          <option>All</option>
          {categories.map((category) => <option key={category}>{category}</option>)}
          <option>Ended</option>
        </select>
      </div>

      <form onSubmit={submit} className="mb-5 grid gap-3 lg:grid-cols-[1fr_150px_130px_190px_48px]">
        <input value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} className="field" placeholder="Add a daily routine" />
        <select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="field">
          {categories.map((category) => <option key={category}>{category}</option>)}
        </select>
        <select value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })} className="field">
          <option>Low</option>
          <option>Medium</option>
          <option>High</option>
        </select>
        <input value={form.deadline} onChange={(event) => setForm({ ...form, deadline: event.target.value })} type="datetime-local" className="field" />
        <button className="grid h-12 place-items-center rounded-2xl bg-slate-950 text-white shadow-glow transition hover:-translate-y-0.5 dark:bg-white dark:text-slate-950" title={editing ? "Save task" : "Add task"}>
          <Plus size={19} />
        </button>
      </form>

      <DndContext collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={visible.map((task) => task._id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-3">
            {visible.map((task) => (
              <SortableTask
                key={task._id}
                task={task}
                onToggle={(item) => toggleTaskToday(item._id)}
                onEnd={endTask}
                onDelete={deleteTask}
                onEdit={edit}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </section>
  );
}
