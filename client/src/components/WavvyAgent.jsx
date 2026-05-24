import { Bot, Check, Mic, MicOff, Send, Trash2, Volume2, VolumeX } from "lucide-react";
import { motion } from "framer-motion";
import { useMemo, useRef, useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useData } from "../state/DataContext";
import { askGemini, hasGeminiKey } from "../api/gemini";

const GREETING = "Hey, I am Wavvy. Ask me about your tasks, goals, habits, focus, planning, notes, or quick questions.";

function todayKey() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getSpeechRecognition() {
  return window.SpeechRecognition || window.webkitSpeechRecognition;
}

function cleanCommand(rawCommand) {
  return rawCommand.toLowerCase().replace(/hey\s+wavvy|hi\s+wavvy|hello\s+wavvy|wavy|wavey|wavvy/g, "").replace(/\s+/g, " ").trim();
}

function includesAny(text, words) {
  return words.some((word) => text.includes(word));
}

function levenshteinDistance(a, b) {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const matrix = [];
  for (let i = 0; i <= b.length; i++) matrix[i] = [i];
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(matrix[i - 1][j - 1] + 1, Math.min(matrix[i][j - 1] + 1, matrix[i - 1][j] + 1));
      }
    }
  }
  return matrix[b.length][a.length];
}

function findBestMatch(items, title) {
  const cleanTitle = title.trim().toLowerCase();
  if (!cleanTitle) return null;
  let bestMatch = null;
  let lowestDistance = Infinity;
  for (const item of items) {
    const itemTitle = item.title.toLowerCase();
    if (itemTitle.includes(cleanTitle) || cleanTitle.includes(itemTitle)) return item;
    const distance = levenshteinDistance(cleanTitle, itemTitle);
    if (distance < lowestDistance && distance <= 3) {
      lowestDistance = distance;
      bestMatch = item;
    }
  }
  return bestMatch;
}

export default function WavvyAgent() {
  const { tasks, habits, goals, notes, plans, createTask, updateTask, deleteTask, toggleTaskToday, createHabit, toggleHabit, deleteHabit, createGoal, updateGoal, deleteGoal, createNote, deleteNote, createPlan } = useData();

  const recognitionRef = useRef(null);
  const listeningRef   = useRef(false); // sync ref — never read `listening` state inside callbacks
  const mutedRef       = useRef(false); // sync ref — never read `muted` state inside callbacks
  const processingRef  = useRef(false); // guard: don't feed a new command while one is running
  const messagesEndRef = useRef(null);

  const [listening, setListening] = useState(false);
  const [muted, setMuted]         = useState(false);
  const [input, setInput]         = useState("");
  const [open, setOpen]           = useState(false);
  const [transcript, setTranscript] = useState("");
  const [messages, setMessages]   = useState(() => {
    try {
      const stored = localStorage.getItem("wavvy_conversation_history");
      return stored ? JSON.parse(stored) : [{ role: "wavvy", text: GREETING }];
    } catch { return [{ role: "wavvy", text: GREETING }]; }
  });
  const [thinking, setThinking] = useState(false);

  useEffect(() => {
    localStorage.setItem("wavvy_conversation_history", JSON.stringify(messages.slice(-20)));
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const remainingTasks = useMemo(() => {
    const today = todayKey();
    return tasks.filter((t) => !t.endedAt && !t.dailyLogs?.some((l) => l.date === today));
  }, [tasks]);

  function pushMessage(role, text, action = null) {
    setMessages((prev) => [...prev.slice(-19), { role, text, action }]);
  }

  // ─── TTS speak ────────────────────────────────────────────────────────────
  function speak(message, action = null, forceVoice = false) {
    setThinking(false);
    processingRef.current = false;
    pushMessage("wavvy", message, action);

    if ((!forceVoice && mutedRef.current) || !window.speechSynthesis) {
      // Not speaking via TTS — mic can resume right away if still listening
      if (listeningRef.current) restartRecognition();
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.rate  = 1.04;
    utterance.pitch = 1.0;
    utterance.onend = () => {
      // TTS done — resume mic if user is still in listening mode
      if (listeningRef.current) restartRecognition();
    };
    window.speechSynthesis.speak(utterance);
  }

  function dispatchAppAction(actionType, data, responseText) {
    speak(responseText, { type: "action", action: actionType, data, response: responseText });
  }

  // ─── Restart recognition safely (after TTS or after a result) ─────────────
  function restartRecognition() {
    if (!recognitionRef.current) return;
    setTimeout(() => {
      if (!listeningRef.current) return;
      try {
        recognitionRef.current.start();
        setTranscript("Listening…");
      } catch (_) {
        // already running — that's fine
      }
    }, 300);
  }

  // ─── Command processor ────────────────────────────────────────────────────
  async function processCommand(rawCommand) {
    if (processingRef.current) return;   // drop duplicate firings
    processingRef.current = true;

    const command = cleanCommand(rawCommand);
    pushMessage("you", rawCommand);
    setThinking(true);

    if (!command) { speak("I am here."); return; }

    try {
      if (includesAny(command, ["time", "clock"])) {
        return speak(`It is ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`);
      }
      if (includesAny(command, ["date", "day today", "today's date", "what day", "what month", "what year"])) {
        return speak(`Today is ${new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })}.`);
      }
      if (includesAny(command, ["how are you", "what's up", "whats up", "hows it going", "how is it going"])) {
        return speak("I'm doing great! Ready to help you crush your goals. What's on your mind?");
      }
      if (includesAny(command, ["hello", "hi", "hey", "good morning", "good afternoon", "good evening"])) {
        const r = ["Hey there!", "Hi! Let's get to work.", "Hello! Need me to start a focus timer?", "Hey! What are we tackling today?"];
        return speak(r[Math.floor(Math.random() * r.length)]);
      }
      if (includesAny(command, ["who are you", "what are you", "your name"])) {
        return speak("I am Wavvy, your local productivity assistant.");
      }
      if (includesAny(command, ["tell me a joke", "joke", "make me laugh"])) {
        const jokes = [
          "Why do programmers prefer dark mode? Because light attracts bugs.",
          "I would tell you a UDP joke, but you might not get it.",
          "Why did the developer go broke? Because he used up all his cache."
        ];
        return speak(jokes[Math.floor(Math.random() * jokes.length)]);
      }
      if (includesAny(command, ["weather", "temperature", "is it raining"])) {
        return speak("I don't have a window, but you can always look outside! Or stay in and keep working.");
      }
      if (includesAny(command, ["thank you", "thanks"])) {
        return speak("You're very welcome!");
      }
      if (includesAny(command, ["stop talking", "be quiet", "mute voice"])) {
        window.speechSynthesis?.cancel();
        mutedRef.current = true; setMuted(true);
        return speak("Voice muted. I'll keep replying in chat.");
      }
      if (includesAny(command, ["unmute voice", "speak again", "turn voice on"])) {
        mutedRef.current = false; setMuted(false);
        return speak("Voice is back on.", null, true);
      }
      if (includesAny(command, ["clear chat", "clear conversation", "reset chat"])) {
        setMessages([{ role: "wavvy", text: GREETING }]);
        setThinking(false);
        processingRef.current = false;
        if (listeningRef.current) restartRecognition();
        return;
      }

      // TASKS
      if (command.startsWith("add task") || command.startsWith("create task")) {
        const title = command.replace(/^add task|^create task/, "").trim();
        if (!title) return speak("What's the task name?");
        await createTask({ title, category: "Personal", priority: "Medium" });
        return dispatchAppAction("add_task", { title }, `Added task: ${title}.`);
      }
      if (command.startsWith("delete task") || command.startsWith("remove task")) {
        const title = command.replace(/^delete task|^remove task/, "").trim();
        const match = findBestMatch(tasks, title);
        if (!match) return speak("I couldn't find that task to delete.");
        await deleteTask(match._id);
        return dispatchAppAction("delete_task", { title: match.title }, `Deleted task: ${match.title}.`);
      }
      if (command.startsWith("update task")) {
        const parts = command.replace(/^update task/, "").split(" to ");
        if (parts.length < 2) return speak("Say 'update task old name to new name'.");
        const match = findBestMatch(tasks, parts[0]);
        if (!match) return speak("I couldn't find that task.");
        await updateTask(match._id, { title: parts[1].trim() });
        return dispatchAppAction("update_task", { old: match.title, new: parts[1] }, `Updated task to ${parts[1]}.`);
      }
      if (command.startsWith("complete task") || command.startsWith("mark task") || command.startsWith("check task") || command.startsWith("check") || (command.startsWith("mark") && command.includes("done"))) {
        const title = command.replace(/^complete task|^mark task|^check task|^check|^mark/, "").replace(/done|complete/, "").trim();
        const match = findBestMatch(remainingTasks, title) || findBestMatch(tasks, title);
        if (!match) return speak("I couldn't find that task.");
        await toggleTaskToday(match._id);
        return dispatchAppAction("complete_task", { title: match.title }, `Toggled task: ${match.title}.`);
      }
      if (includesAny(command, ["show tasks", "what are my tasks", "list tasks", "tasks left"])) {
        if (!remainingTasks.length) return dispatchAppAction("show_tasks", { count: 0 }, "You have no remaining tasks.");
        return dispatchAppAction("show_tasks", { count: remainingTasks.length }, `You have ${remainingTasks.length} tasks: ${remainingTasks.map(t => t.title).join(", ")}.`);
      }
      if (includesAny(command, ["analyze tasks", "analyze my day", "pending tasks", "next task", "unchecked tasks", "uncompleted tasks"])) {
        if (!remainingTasks.length) return dispatchAppAction("show_tasks", { count: 0 }, "No pending tasks. Great job!");
        const overdue = remainingTasks.filter(t => t.deadline && new Date(t.deadline) < new Date());
        const highPriority = remainingTasks.filter(t => t.priority === "High");
        const nextTask = overdue[0] || highPriority[0] || remainingTasks[0];
        let text = `You have ${remainingTasks.length} pending tasks. `;
        if (overdue.length) text += `${overdue.length} overdue: ${overdue.map(t => t.title).join(", ")}. `;
        text += `Next recommended: ${nextTask.title}.`;
        return dispatchAppAction("show_tasks", { count: remainingTasks.length, nextTask: nextTask.title }, text);
      }

      // HABITS
      if (command.startsWith("add habit") || command.startsWith("create habit")) {
        const title = command.replace(/^add habit|^create habit/, "").trim();
        if (!title) return speak("What's the habit name?");
        await createHabit({ title });
        return dispatchAppAction("add_habit", { title }, `Added habit: ${title}.`);
      }
      if (command.startsWith("delete habit") || command.startsWith("remove habit")) {
        const title = command.replace(/^delete habit|^remove habit/, "").trim();
        const match = findBestMatch(habits, title);
        if (!match) return speak("I couldn't find that habit.");
        await deleteHabit(match._id);
        return dispatchAppAction("delete_habit", { title: match.title }, `Deleted habit: ${match.title}.`);
      }
      if (command.startsWith("complete habit") || command.startsWith("mark habit")) {
        const title = command.replace(/^complete habit|^mark habit/, "").replace(/done|complete/, "").trim();
        const match = findBestMatch(habits, title);
        if (!match) return speak("I couldn't find that habit.");
        await toggleHabit(match._id);
        return dispatchAppAction("complete_habit", { title: match.title }, `Completed habit: ${match.title}.`);
      }
      if (includesAny(command, ["show habits", "what are my habits", "list habits"])) {
        if (!habits.length) return dispatchAppAction("show_habits", { count: 0 }, "You have no habits tracked.");
        return dispatchAppAction("show_habits", { count: habits.length }, `Your habits: ${habits.map(h => h.title).join(", ")}.`);
      }

      // GOALS
      if (command.startsWith("add goal") || command.startsWith("create goal")) {
        const title = command.replace(/^(add|create) goal/, "").trim();
        if (!title) return speak("What's the goal name?");
        await createGoal({ title, target: 7 });
        return dispatchAppAction("add_goal", { title }, `Added goal: ${title}.`);
      }
      if (command.startsWith("delete goal") || command.startsWith("remove goal")) {
        const title = command.replace(/^(delete|remove) goal/, "").trim();
        const match = findBestMatch(goals, title);
        if (!match) return speak("I couldn't find that goal.");
        await deleteGoal(match._id);
        return dispatchAppAction("delete_goal", { title: match.title }, `Deleted goal: ${match.title}.`);
      }
      if (command.startsWith("progress goal") || command.startsWith("update goal") || command.startsWith("advance goal")) {
        const title = command.replace(/^(progress|update|advance) goal/, "").replace(/by\s+\d+/, "").trim();
        const amountMatch = command.match(/by\s+(\d{1,3})/);
        const amount = amountMatch ? Number(amountMatch[1]) : 1;
        const match = findBestMatch(goals, title);
        if (!match) return speak("I couldn't find that goal.");
        const current = Math.min(Number(match.target) || 1, (Number(match.current) || 0) + amount);
        await updateGoal(match._id, { current });
        return dispatchAppAction("update_goal", { title: match.title, current }, `Updated ${match.title} to ${current} of ${match.target}.`);
      }
      if (includesAny(command, ["show goals", "what are my goals", "list goals"])) {
        if (!goals.length) return dispatchAppAction("show_goals", { count: 0 }, "You have no goals yet.");
        return dispatchAppAction("show_goals", { count: goals.length }, `Your goals: ${goals.map(g => `${g.title}, ${g.current} of ${g.target}`).join("; ")}.`);
      }

      // FOCUS
      if (includesAny(command, ["start focus", "start timer", "focus mode"])) {
        const minuteMatch = command.match(/(\d{1,3})\s*(minute|min)/);
        const minutes = minuteMatch ? Number(minuteMatch[1]) : 25;
        window.dispatchEvent(new CustomEvent("wavvy:start-focus", { detail: { minutes } }));
        return dispatchAppAction("start_focus", { minutes }, `Started focus mode for ${minutes} minutes.`);
      }
      if (includesAny(command, ["stop focus", "stop timer"])) {
        window.dispatchEvent(new CustomEvent("wavvy:stop-focus"));
        return dispatchAppAction("stop_focus", {}, "Stopped the focus timer.");
      }

      // SUMMARY
      if (includesAny(command, ["summarize today", "daily summary", "how am i doing"])) {
        const doneToday = tasks.filter((t) => t.dailyLogs?.some((l) => l.date === todayKey())).length;
        const habitDone = habits.filter((h) => h.logs?.some((l) => l.date === todayKey())).length;
        return dispatchAppAction("daily_summary", { doneToday, pending: remainingTasks.length, habitDone },
          `Today: ${doneToday} tasks checked, ${remainingTasks.length} left, ${habitDone} habits done.`);
      }

      // NOTES
      if (command.startsWith("save note") || command.startsWith("new note") || command.startsWith("note ")) {
        const content = command.replace(/^save note|^new note|^note/, "").trim();
        if (!content) return speak("What should the note say?");
        await createNote({ title: "Voice Note", content });
        return dispatchAppAction("save_note", { content }, "Note saved.");
      }
      if (command.startsWith("delete note") || command.startsWith("remove note")) {
        const title = command.replace(/^delete note|^remove note/, "").trim();
        const match = findBestMatch(notes, title) || notes.find(n => n.content?.toLowerCase().includes(title));
        if (!match) return speak("I couldn't find that note.");
        await deleteNote(match._id);
        return dispatchAppAction("delete_note", { id: match._id }, "Note deleted.");
      }

      // PLANS
      if (command.startsWith("create plan") || command.startsWith("plan my day")) {
        const itemsRaw = command.replace(/^create plan|^plan my day/, "").replace(/^:|for today/g, "").trim();
        const items = itemsRaw ? itemsRaw.split(/and|,/).map(i => i.trim()).filter(Boolean) : [];
        if (!items.length) {
          const topTasks = remainingTasks.slice(0, 3).map(t => t.title);
          if (topTasks.length) {
            await createPlan({ title: `Plan for ${todayKey()}`, items: topTasks });
            return dispatchAppAction("create_plan", { items: topTasks }, `Created plan from your top tasks: ${topTasks.join(", ")}.`);
          }
          return speak("What do you want to plan for today?");
        }
        await createPlan({ title: `Plan for ${todayKey()}`, items });
        return dispatchAppAction("create_plan", { items }, "Plan created.");
      }
      if (includesAny(command, ["show plan", "what's my plan", "daily plan"])) {
        const todayPlan = plans.find(p => p.date === todayKey()) || plans[0];
        if (!todayPlan) return dispatchAppAction("show_plan", { count: 0 }, "You don't have a plan yet.");
        return dispatchAppAction("show_plan", { count: todayPlan.items.length }, `Your plan: ${todayPlan.items.map(i => i.text).join(", ")}.`);
      }

      // GEMINI FALLBACK
      const context = `Tasks: ${remainingTasks.map(t => t.title).join(", ")}. Habits: ${habits.map(h => h.title).join(", ")}.`;
      const geminiAnswer = await askGemini(command, context);
      if (geminiAnswer) {
        speak(geminiAnswer);
      } else {
        const hint = hasGeminiKey() ? "" : " Configure a Gemini key for open-ended questions.";
        speak(`I can add tasks, notes, habits, goals, summarize today, or start a timer.${hint}`);
      }
    } catch (err) {
      console.warn("Wavvy error:", err);
      speak(err?.message || "Something went wrong.");
    }
  }

  // ─── Recognition setup ────────────────────────────────────────────────────
  function buildRecognition() {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition) return null;

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.continuous = false;      // one utterance at a time — most reliable cross-browser
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setTranscript("Listening…");
    };

    recognition.onspeechstart = () => setTranscript("Speaking…");

    recognition.onresult = (event) => {
      let finalText = "";
      let interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else interimText += r[0].transcript;
      }
      if (interimText) setTranscript(interimText);
      if (finalText.trim()) {
        setTranscript(finalText.trim());
        // Stop TTS immediately so we can hear the command
        window.speechSynthesis?.cancel();
        processCommand(finalText.trim());
        // onend fires next → will restart recognition via the onend handler
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "no-speech" || event.error === "aborted") return; // onend restarts
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        toast.error("Microphone permission denied.");
        listeningRef.current = false;
        setListening(false); setTranscript("");
        return;
      }
      if (event.error === "audio-capture") {
        toast.error("No microphone found.");
        listeningRef.current = false;
        setListening(false); setTranscript("");
        return;
      }
      if (event.error === "network") {
        toast.error("Network error — voice recognition needs internet.");
        listeningRef.current = false;
        setListening(false); setTranscript("");
        return;
      }
      // transient error — onend will restart
    };

    recognition.onend = () => {
      // If we should still be listening, restart after a short gap.
      // Wait a bit longer if TTS is playing so they don't fight each other.
      if (!listeningRef.current) {
        setListening(false);
        setTranscript("");
        return;
      }
      const ttsPlaying = window.speechSynthesis?.speaking;
      const delay = ttsPlaying ? 600 : 300;
      setTimeout(() => {
        if (!listeningRef.current) return;
        try {
          recognition.start();
          setTranscript("Listening…");
        } catch (_) {}
      }, delay);
    };

    return recognition;
  }

  async function startListening() {
    if (!getSpeechRecognition()) return toast.error("Voice recognition not supported in this browser.");
    if (listeningRef.current) return; // already on

    try {
      if (!window.wavvyMicStream) {
        window.wavvyMicStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            autoGainControl: true,
            echoCancellation: true,
            noiseSuppression: false
          }
        });
      }
    } catch (err) {
      console.warn("Could not set audio constraints, falling back to default.", err);
    }

    const recognition = buildRecognition();
    if (!recognition) return;

    recognitionRef.current = recognition;
    listeningRef.current   = true;
    setListening(true);

    try {
      recognition.start();
    } catch (err) {
      toast.error("Could not start microphone.");
      listeningRef.current = false;
      setListening(false);
    }
  }

  function stopListening() {
    listeningRef.current = false;       // flip BEFORE .stop() so onend doesn't restart
    setListening(false);
    setTranscript("");
    window.speechSynthesis?.cancel();
    try { recognitionRef.current?.stop(); } catch (_) {}
    recognitionRef.current = null;
    processingRef.current  = false;

    if (window.wavvyMicStream) {
      window.wavvyMicStream.getTracks().forEach(t => t.stop());
      window.wavvyMicStream = null;
    }
  }

  function submit(e) {
    e.preventDefault();
    if (!input.trim()) return;
    processCommand(input);
    setInput("");
  }

  // ─── UI ───────────────────────────────────────────────────────────────────
  return (
    <div className="fixed bottom-4 right-4 z-40">
      {open && (
        <motion.section
          className="mb-4 w-[calc(100vw-2rem)] max-w-sm rounded-3xl border border-white/20 bg-white/85 p-4 shadow-premium backdrop-blur-2xl dark:bg-slate-950/85"
          initial={{ opacity: 0, y: 18, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 18, scale: 0.96 }}
        >
          {/* Header */}
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-11 w-11 flex-none place-items-center rounded-2xl bg-gradient-to-br from-cyan-300 to-emerald-300 text-slate-950 shadow-glow">
                <Bot size={20} />
              </div>
              <div className="min-w-0">
                <p className="font-black text-slate-950 dark:text-white">Wavvy AI</p>
                <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {listening ? (transcript || "Listening…") : "Your productivity assistant"}
                </p>
              </div>
            </div>
            <button
              onClick={() => { const next = !muted; mutedRef.current = next; setMuted(next); }}
              className="icon-button" title={muted ? "Unmute voice" : "Mute voice"}
            >
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <button
              onClick={listening ? stopListening : startListening}
              className="icon-button"
              title={listening ? "Stop listening" : "Start voice input"}
            >
              {listening ? <MicOff size={18} /> : <Mic size={18} />}
            </button>
          </div>

          {/* Messages */}
          <div className="mb-3 max-h-80 space-y-2 overflow-y-auto rounded-2xl border border-slate-200/60 bg-white/70 p-3 text-sm text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
            {messages.map((message, index) => (
              <div key={index} className="flex flex-col">
                <div className={`rounded-2xl px-3 py-2 leading-6 w-fit max-w-[85%] ${
                  message.role === "you"
                    ? "ml-auto bg-slate-950 text-white dark:bg-white dark:text-slate-950"
                    : "mr-auto bg-cyan-50 text-slate-700 dark:bg-white/10 dark:text-slate-100"
                }`}>
                  {message.text}
                </div>
                {message.action && (
                  <div className="mr-auto action-badge">
                    <Check size={10} /> {message.action.action.replace(/_/g, " ")}
                  </div>
                )}
              </div>
            ))}
            {thinking && (
              <div className="mr-auto rounded-2xl bg-cyan-50 px-4 py-3 dark:bg-white/10 text-slate-400">
                <div className="typing-dots"><span></span><span></span><span></span></div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={submit} className="flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)} className="field min-h-11" placeholder="Type a command…" />
            <button className="icon-button"><Send size={17} /></button>
            <button type="button" onClick={() => setMessages([{ role: "wavvy", text: GREETING }])} className="icon-button" title="Clear chat">
              <Trash2 size={17} />
            </button>
          </form>
        </motion.section>
      )}

      <motion.button
        onClick={() => setOpen(!open)}
        className="relative ml-auto grid h-16 w-16 place-items-center rounded-3xl bg-slate-950 text-white shadow-premium ring-1 ring-white/20 dark:bg-white dark:text-slate-950"
      >
        <Bot size={26} />
        {listening && (
          <span className="absolute right-1 top-1 h-4 w-4 rounded-full bg-rose-400 ring-4 ring-white dark:ring-slate-950 animate-pulse" />
        )}
      </motion.button>
    </div>
  );
}
