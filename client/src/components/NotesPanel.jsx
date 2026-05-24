import { FileText, Pin, PinOff, Plus, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useData } from "../state/DataContext";

export default function NotesPanel() {
  const { notes, createNote, updateNote, deleteNote } = useData();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [expanded, setExpanded] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!title.trim() && !content.trim()) return;
    await createNote({ title: title.trim() || "Quick note", content: content.trim() });
    setTitle("");
    setContent("");
    setExpanded(false);
  }

  const pinned = notes.filter((note) => note.pinned);
  const unpinned = notes.filter((note) => !note.pinned);
  const sorted = [...pinned, ...unpinned];

  return (
    <section className="glass-card p-5">
      <div className="mb-4 flex items-center gap-3">
        <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-300 text-slate-950">
          <FileText size={18} />
        </div>
        <div>
          <h2 className="text-xl font-black text-slate-950 dark:text-white">Quick Notes</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Capture ideas fast. Voice or type.</p>
        </div>
      </div>

      <form onSubmit={submit} className="mb-5">
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onFocus={() => setExpanded(true)}
          className="field mb-2"
          placeholder="Note title..."
        />
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}>
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              className="field min-h-[80px] resize-none py-3"
              placeholder="Write your note..."
              rows={3}
            />
            <div className="mt-2 flex justify-end gap-2">
              <button type="button" onClick={() => { setExpanded(false); setTitle(""); setContent(""); }} className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-500 transition hover:bg-slate-100 dark:hover:bg-white/10">
                Cancel
              </button>
              <button className="flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2 text-sm font-bold text-white shadow-glow transition hover:-translate-y-0.5 dark:bg-white dark:text-slate-950">
                <Plus size={15} /> Save Note
              </button>
            </div>
          </motion.div>
        )}
      </form>

      {sorted.length === 0 && (
        <p className="text-center text-sm text-slate-400 dark:text-slate-500">No notes yet. Say &quot;save note buy groceries&quot; to Wavvy or type one above.</p>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {sorted.map((note) => (
          <motion.div
            key={note._id}
            className={`note-card group relative rounded-2xl border p-4 transition ${
              note.pinned
                ? "border-amber-300/40 bg-amber-50/60 dark:border-amber-500/20 dark:bg-amber-900/10"
                : "border-white/15 bg-white/50 dark:bg-white/5"
            }`}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            layout
          >
            <div className="mb-2 flex items-start justify-between gap-2">
              <h3 className="font-bold text-slate-800 dark:text-slate-100">{note.title}</h3>
              <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
                <button
                  onClick={() => updateNote(note._id, { pinned: !note.pinned })}
                  className="icon-mini"
                  title={note.pinned ? "Unpin" : "Pin"}
                >
                  {note.pinned ? <PinOff size={13} /> : <Pin size={13} />}
                </button>
                <button onClick={() => deleteNote(note._id)} className="icon-mini text-rose-400" title="Delete">
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
            {note.content && (
              <p className="line-clamp-4 text-sm leading-6 text-slate-600 dark:text-slate-300">{note.content}</p>
            )}
            <p className="mt-3 text-[11px] text-slate-400 dark:text-slate-500">
              {new Date(note.createdAt).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
            </p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
