import { useEffect, useState } from 'react';
import { Calendar, Download, Droplets, Pause, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useRedoraStore } from '../store/useRedoraStore';
import { triggerDownloadFile } from '../utils/openSafe';

export function ProductivityView() {
  const {
    language,
    pomodoro,
    updatePomodoro,
    resetPomodoroPhase,
    tasks,
    addTask,
    toggleTask,
    deleteTask,
    notes,
    addNote,
    updateNote,
    deleteNote,
    events,
    addEvent,
    deleteEvent,
    waterCount,
    waterGoal,
    waterReminderMinutes,
    adjustWater,
    setWaterGoal,
    setWaterReminderMinutes,
  } = useRedoraStore();

  const [tab, setTab] = useState<'focus' | 'tasks' | 'notes' | 'events'>('focus');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [taskDue, setTaskDue] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(notes[0]?.id ?? null);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventCat, setEventCat] = useState('Personal');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const mm = String(Math.floor(pomodoro.secondsLeft / 60)).padStart(2, '0');
  const ss = String(pomodoro.secondsLeft % 60).padStart(2, '0');
  const completedTasks = tasks.filter((t) => t.completed).length;
  const activeNote = notes.find((n) => n.id === activeNoteId) ?? notes[0] ?? null;

  return (
    <div className="flex flex-col gap-6 animate-redora-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {language === 'ar' ? 'مركز الإنتاجية' : 'Productivity Center'}
          </h1>
          <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>
            Pomodoro focus sessions synced with the island, daily tasks, quick notes, countdown events, and hydration tracking.
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl redora-panel">
          {(
            [
              ['focus', 'Focus & Water'],
              ['tasks', `Tasks (${tasks.length})`],
              ['notes', `Notes (${notes.length})`],
              ['events', `Events (${events.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap"
              style={{
                backgroundColor: tab === id ? 'var(--accent)' : 'transparent',
                color: tab === id ? '#fff' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Daily Real Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="redora-panel rounded-2xl p-4">
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Focus Sessions Today</div>
          <div className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{pomodoro.completedToday}</div>
        </div>
        <div className="redora-panel rounded-2xl p-4">
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Tasks Completed</div>
          <div className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{completedTasks} / {tasks.length}</div>
        </div>
        <div className="redora-panel rounded-2xl p-4">
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Water Intake</div>
          <div className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{waterCount} / {waterGoal}</div>
        </div>
        <div className="redora-panel rounded-2xl p-4">
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Saved Notes</div>
          <div className="font-mono-num text-2xl font-bold mt-1" style={{ color: 'var(--text-primary)' }}>{notes.length}</div>
        </div>
      </div>

      {tab === 'focus' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Pomodoro */}
          <div className="redora-panel rounded-2xl p-6 flex flex-col gap-5">
            <div className="flex items-center gap-1 p-1 rounded-xl redora-surface-elevated self-start">
              {(
                [
                  ['focus', 'Focus'],
                  ['short-break', 'Short Break'],
                  ['long-break', 'Long Break'],
                ] as const
              ).map(([phase, label]) => (
                <button
                  key={phase}
                  type="button"
                  onClick={() => resetPomodoroPhase(phase)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: pomodoro.phase === phase ? 'var(--accent-soft)' : 'transparent',
                    color: pomodoro.phase === phase ? 'var(--accent)' : 'var(--text-secondary)',
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="font-mono-num text-6xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {mm}:{ss}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => updatePomodoro({ running: !pomodoro.running })}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer"
              >
                {pomodoro.running ? <><Pause className="w-4 h-4" /> Pause</> : <><Play className="w-4 h-4" /> Start Session</>}
              </button>
              <button
                type="button"
                onClick={() => resetPomodoroPhase()}
                className="p-2.5 rounded-lg border cursor-pointer"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                aria-label="Reset timer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-3 border-t text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
              <label className="flex flex-col gap-1">
                <span style={{ color: 'var(--text-muted)' }}>Focus (m)</span>
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={pomodoro.focusMinutes}
                  onChange={(e) => updatePomodoro({ focusMinutes: Math.max(5, Number(e.target.value)) })}
                  className="rounded-lg px-2 py-1.5 border font-mono-num outline-none"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span style={{ color: 'var(--text-muted)' }}>Short (m)</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={pomodoro.shortBreakMinutes}
                  onChange={(e) => updatePomodoro({ shortBreakMinutes: Math.max(1, Number(e.target.value)) })}
                  className="rounded-lg px-2 py-1.5 border font-mono-num outline-none"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span style={{ color: 'var(--text-muted)' }}>Long (m)</span>
                <input
                  type="number"
                  min={5}
                  max={45}
                  value={pomodoro.longBreakMinutes}
                  onChange={(e) => updatePomodoro({ longBreakMinutes: Math.max(5, Number(e.target.value)) })}
                  className="rounded-lg px-2 py-1.5 border font-mono-num outline-none"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </label>
            </div>
          </div>

          {/* Water Tracker */}
          <div className="redora-panel rounded-2xl p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="flex items-center gap-2">
                <Droplets className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                <h3 className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Hydration Tracker
                </h3>
              </div>
              <div className="font-mono-num text-4xl font-bold mt-4" style={{ color: 'var(--text-primary)' }}>
                {waterCount} <span className="text-base font-medium" style={{ color: 'var(--text-muted)' }}>/ {waterGoal} glasses</span>
              </div>
              <div className="mt-3 h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-subtle)' }}>
                <div
                  className="h-full transition-all"
                  style={{ width: `${Math.min(100, (waterCount / waterGoal) * 100)}%`, backgroundColor: 'var(--accent)' }}
                />
              </div>
              <div className="flex items-center gap-2 mt-4">
                <button type="button" onClick={() => adjustWater(1)} className="px-4 py-2 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer">
                  +1 Glass
                </button>
                <button
                  type="button"
                  onClick={() => adjustWater(-1)}
                  className="px-4 py-2 rounded-lg text-xs border cursor-pointer"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
                >
                  -1
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
              <label className="flex flex-col gap-1">
                <span style={{ color: 'var(--text-muted)' }}>Daily Goal (glasses)</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={waterGoal}
                  onChange={(e) => setWaterGoal(Number(e.target.value))}
                  className="rounded-lg px-2.5 py-1.5 border font-mono-num outline-none"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </label>
              <label className="flex flex-col gap-1">
                <span style={{ color: 'var(--text-muted)' }}>Reminder (min)</span>
                <input
                  type="number"
                  min={15}
                  max={240}
                  value={waterReminderMinutes}
                  onChange={(e) => setWaterReminderMinutes(Number(e.target.value))}
                  className="rounded-lg px-2.5 py-1.5 border font-mono-num outline-none"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {tab === 'tasks' && (
        <div className="flex flex-col gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addTask(taskTitle, taskPriority, taskDue || undefined);
              setTaskTitle('');
              setTaskDue('');
            }}
            className="redora-panel rounded-2xl p-4 flex flex-wrap gap-2"
          >
            <input
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              placeholder="Add a task for today…"
              className="flex-1 min-w-[200px] rounded-lg px-3 py-2 text-xs border outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as 'low' | 'medium' | 'high')}
              className="rounded-lg px-2.5 py-2 text-xs border outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <input
              type="date"
              value={taskDue}
              onChange={(e) => setTaskDue(e.target.value)}
              className="rounded-lg px-2.5 py-2 text-xs border outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
            <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer">
              Add Task
            </button>
          </form>

          {tasks.length === 0 ? (
            <div className="redora-panel rounded-2xl p-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Your task list is clean. Add your first priority above.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {tasks.map((tk) => (
                <div key={tk.id} className="redora-panel rounded-xl px-4 py-3 flex items-center justify-between gap-3">
                  <button type="button" onClick={() => toggleTask(tk.id)} className="flex items-center gap-3 text-start flex-1 min-w-0 cursor-pointer">
                    <span
                      className="w-4 h-4 rounded border flex items-center justify-center shrink-0 text-[10px]"
                      style={{
                        borderColor: tk.completed ? 'var(--accent)' : 'var(--border-strong)',
                        backgroundColor: tk.completed ? 'var(--accent)' : 'transparent',
                        color: '#fff',
                      }}
                    >
                      {tk.completed ? '✓' : ''}
                    </span>
                    <div className="min-w-0">
                      <div className={`text-xs font-medium truncate ${tk.completed ? 'line-through opacity-55' : ''}`} style={{ color: 'var(--text-primary)' }}>
                        {tk.title}
                      </div>
                      <div className="text-[11px] capitalize" style={{ color: 'var(--text-muted)' }}>
                        {tk.priority} priority {tk.dueDate ? `· Due ${tk.dueDate}` : ''}
                      </div>
                    </div>
                  </button>
                  <button type="button" onClick={() => deleteTask(tk.id)} className="p-1.5 cursor-pointer" style={{ color: 'var(--text-muted)' }} aria-label="Delete task">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'notes' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="redora-panel rounded-2xl p-4 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => addNote('New Note', '')}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Note
            </button>
            {notes.length === 0 && (
              <p className="text-xs py-4 text-center" style={{ color: 'var(--text-muted)' }}>No notes yet.</p>
            )}
            {notes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setActiveNoteId(n.id)}
                className="rounded-xl p-3 text-start cursor-pointer border"
                style={{
                  backgroundColor: activeNote?.id === n.id ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                  borderColor: activeNote?.id === n.id ? 'var(--accent)' : 'var(--border-subtle)',
                }}
              >
                <div className="text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{n.title}</div>
                <div className="text-[11px] truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {n.content.slice(0, 60) || 'Empty note'}
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 redora-panel rounded-2xl p-5 flex flex-col gap-3">
            {activeNote ? (
              <>
                <div className="flex items-center gap-2">
                  <input
                    value={activeNote.title}
                    onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                    className="flex-1 bg-transparent font-display text-lg font-bold outline-none"
                    style={{ color: 'var(--text-primary)' }}
                  />
                  <button
                    type="button"
                    onClick={() => triggerDownloadFile(`${activeNote.title.replace(/\s+/g, '-')}.txt`, activeNote.content, 'text/plain')}
                    className="p-2 rounded-lg border cursor-pointer"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                    aria-label="Export note"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteNote(activeNote.id);
                      setActiveNoteId(null);
                    }}
                    className="p-2 rounded-lg border cursor-pointer"
                    style={{ borderColor: 'var(--border-strong)', color: 'var(--text-muted)' }}
                    aria-label="Delete note"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  value={activeNote.content}
                  onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
                  rows={12}
                  placeholder="Write your notes here (saved locally)…"
                  className="w-full rounded-xl p-3 text-xs leading-relaxed border outline-none resize-y"
                  style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                />
                <div className="text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
                  {activeNote.content.trim() ? activeNote.content.trim().split(/\s+/).length : 0} words · Updated{' '}
                  {new Date(activeNote.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </>
            ) : (
              <p className="text-xs py-12 text-center" style={{ color: 'var(--text-muted)' }}>
                Create or select a note to start writing.
              </p>
            )}
          </div>
        </div>
      )}

      {tab === 'events' && (
        <div className="flex flex-col gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              addEvent(eventTitle, eventDate, eventCat);
              setEventTitle('');
              setEventDate('');
            }}
            className="redora-panel rounded-2xl p-4 flex flex-wrap gap-2"
          >
            <input
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="Event or deadline title…"
              className="flex-1 min-w-[180px] rounded-lg px-3 py-2 text-xs border outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
            <input
              type="datetime-local"
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
              className="rounded-lg px-2.5 py-2 text-xs border outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
            <input
              value={eventCat}
              onChange={(e) => setEventCat(e.target.value)}
              placeholder="Category"
              className="w-28 rounded-lg px-2.5 py-2 text-xs border outline-none"
              style={{ backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            />
            <button type="submit" className="px-4 py-2 rounded-lg text-xs font-medium redora-accent-btn cursor-pointer">
              Add Event
            </button>
          </form>

          {events.length === 0 ? (
            <div className="redora-panel rounded-2xl p-10 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              No upcoming events or countdown timers added.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {events.map((ev) => {
                const diffMs = new Date(ev.dateIso).getTime() - nowMs;
                const diffDays = Math.floor(diffMs / 86_400_000);
                const diffHrs = Math.floor((Math.abs(diffMs) % 86_400_000) / 3_600_000);
                const countdown = diffMs >= 0 ? `${diffDays}d ${diffHrs}h left` : 'Passed';
                return (
                  <div key={ev.id} className="redora-panel rounded-2xl p-4 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <Calendar className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent)' }} />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate" style={{ color: 'var(--text-primary)' }}>{ev.title}</div>
                        <div className="text-[11px] font-mono-num" style={{ color: 'var(--text-muted)' }}>
                          {new Date(ev.dateIso).toLocaleString()} · {ev.category}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono-num text-xs font-semibold" style={{ color: diffMs >= 0 ? 'var(--accent)' : 'var(--text-muted)' }}>
                        {countdown}
                      </span>
                      <button type="button" onClick={() => deleteEvent(ev.id)} className="p-1 cursor-pointer" style={{ color: 'var(--text-muted)' }} aria-label="Delete event">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

