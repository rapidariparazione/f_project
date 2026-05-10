export type TaskStatus = 'pending' | 'in_progress' | 'completed';
export type TimerMode = 'focus' | 'short' | 'long';
export type TimerStatus = 'idle' | 'running' | 'paused';
export type SoundType = 'bell' | 'digital' | 'soft';
export type Theme = 'light' | 'dark';

export interface Task {
  id: string;
  title: string;
  estimatedPomodoros: number;
  completedPomodoros: number;
  status: TaskStatus;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

export interface PomodoroSession {
  id: string;
  taskId?: string;
  taskTitle?: string;
  mode: TimerMode;
  plannedMinutes: number;
  actualMinutes: number;
  startedAt: number;
  endedAt: number;
  completed: boolean;
}

export interface Settings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  longBreakInterval: number;
  autoStartBreak: boolean;
  autoStartFocus: boolean;
  enableLongBreak: boolean;
  soundEnabled: boolean;
  volume: number;
  soundType: SoundType;
  notificationEnabled: boolean;
  theme: Theme;
  compactMode: boolean;
  showStats: boolean;
}

export interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  startedAt: number | null;
  pausedAt: number | null;
  remainingSeconds: number;
  currentTaskId: string | null;
  completedFocusCount: number;
  sessionStartedAt: number | null; // when the current focus session logically started
}
