import type { Settings, Task, PomodoroSession, TimerState } from '../types';

export const KEYS = {
  settings: 'ft_settings',
  tasks: 'ft_tasks',
  sessions: 'ft_sessions',
  timerState: 'ft_timer',
} as const;

export const DEFAULT_SETTINGS: Settings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  longBreakInterval: 4,
  autoStartBreak: false,
  autoStartFocus: false,
  enableLongBreak: true,
  soundEnabled: true,
  volume: 0.7,
  soundType: 'bell',
  notificationEnabled: false,
  theme: 'dark',
  compactMode: false,
  showStats: true,
};

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable
  }
}

export const storage = {
  loadSettings: (): Settings => ({ ...DEFAULT_SETTINGS, ...load<Partial<Settings>>(KEYS.settings, {}) }),
  saveSettings: (s: Settings) => save(KEYS.settings, s),

  loadTasks: (): Task[] => load<Task[]>(KEYS.tasks, []),
  saveTasks: (tasks: Task[]) => save(KEYS.tasks, tasks),

  loadSessions: (): PomodoroSession[] => load<PomodoroSession[]>(KEYS.sessions, []),
  saveSessions: (sessions: PomodoroSession[]) => save(KEYS.sessions, sessions),

  loadTimerState: (): TimerState | null => load<TimerState | null>(KEYS.timerState, null),
  saveTimerState: (state: TimerState) => save(KEYS.timerState, state),
  clearTimerState: () => localStorage.removeItem(KEYS.timerState),

  clearAll: () => Object.values(KEYS).forEach(k => localStorage.removeItem(k)),
  clearTodayTasks: (tasks: Task[]): Task[] => tasks.filter(t => !isToday(t.createdAt)),
};

function isToday(ts: number): boolean {
  const d = new Date(ts);
  const n = new Date();
  return d.getFullYear() === n.getFullYear() &&
    d.getMonth() === n.getMonth() &&
    d.getDate() === n.getDate();
}
