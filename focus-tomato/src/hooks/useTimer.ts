import { useState, useEffect, useRef, useCallback } from 'react';
import type { TimerMode, TimerStatus, TimerState, Settings, Task, PomodoroSession } from '../types';
import { storage } from '../utils/storage';
import { playSound } from '../utils/sound';

function modeMinutes(mode: TimerMode, s: Settings): number {
  if (mode === 'focus') return s.focusMinutes;
  if (mode === 'short') return s.shortBreakMinutes;
  return s.longBreakMinutes;
}

function buildInitialState(settings: Settings): TimerState {
  // Try restoring persisted state
  const saved = storage.loadTimerState();
  if (saved) {
    // Recalculate remaining based on real elapsed time
    if (saved.status === 'running' && saved.startedAt !== null) {
      const elapsed = Math.floor((Date.now() - saved.startedAt) / 1000);
      const remaining = Math.max(0, saved.remainingSeconds - elapsed);
      return { ...saved, remainingSeconds: remaining };
    }
    return saved;
  }
  return {
    mode: 'focus',
    status: 'idle',
    startedAt: null,
    pausedAt: null,
    remainingSeconds: settings.focusMinutes * 60,
    currentTaskId: null,
    completedFocusCount: 0,
    sessionStartedAt: null,
  };
}

interface UseTimerReturn {
  timerState: TimerState;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  skip: (confirm?: boolean) => void;
  switchMode: (mode: TimerMode) => void;
  setCurrentTask: (taskId: string | null) => void;
}

export function useTimer(
  settings: Settings,
  tasks: Task[],
  onSessionComplete: (session: PomodoroSession) => void,
  onFocusComplete: (taskId: string | null) => void,
  onPhaseChange: (mode: TimerMode) => void,
  notify: (title: string, body: string) => void,
): UseTimerReturn {
  const [state, setState] = useState<TimerState>(() => buildInitialState(settings));
  const tickRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const onSessionCompleteRef = useRef(onSessionComplete);
  onSessionCompleteRef.current = onSessionComplete;
  const onFocusCompleteRef = useRef(onFocusComplete);
  onFocusCompleteRef.current = onFocusComplete;
  const onPhaseChangeRef = useRef(onPhaseChange);
  onPhaseChangeRef.current = onPhaseChange;
  const notifyRef = useRef(notify);
  notifyRef.current = notify;

  // Persist state whenever it changes
  useEffect(() => {
    storage.saveTimerState(state);
  }, [state]);

  // Update document title
  useEffect(() => {
    if (state.status === 'running') {
      const m = Math.floor(state.remainingSeconds / 60);
      const s = state.remainingSeconds % 60;
      const label = state.mode === 'focus' ? 'Focus' : state.mode === 'short' ? 'Short Break' : 'Long Break';
      document.title = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')} - Focus Tomato`;
      return () => { document.title = 'Focus Tomato'; };
    } else if (state.status === 'idle' && state.remainingSeconds === 0) {
      document.title = 'Time is up! - Focus Tomato';
    } else {
      document.title = 'Focus Tomato';
    }
  }, [state.status, state.remainingSeconds, state.mode]);

  const handleComplete = useCallback((completedState: TimerState) => {
    const s = settingsRef.current;
    const mode = completedState.mode;
    const sessionStarted = completedState.sessionStartedAt ?? completedState.startedAt ?? Date.now();
    const endedAt = Date.now();
    const actualMinutes = (endedAt - sessionStarted) / 60000;

    if (mode === 'focus') {
      // Record session
      const session: PomodoroSession = {
        id: crypto.randomUUID(),
        taskId: completedState.currentTaskId ?? undefined,
        taskTitle: completedState.currentTaskId
          ? undefined // resolved by caller
          : undefined,
        mode: 'focus',
        plannedMinutes: s.focusMinutes,
        actualMinutes,
        startedAt: sessionStarted,
        endedAt,
        completed: true,
      };
      onSessionCompleteRef.current(session);
      onFocusCompleteRef.current(completedState.currentTaskId);
    }

    // Beep & notify
    if (s.soundEnabled) {
      playSound(s.soundType, s.volume);
    }
    const modeLabels = { focus: '专注', short: '短休息', long: '长休息' };
    notifyRef.current(
      `${modeLabels[mode]}结束`,
      mode === 'focus' ? '很棒！休息一下吧。' : '休息结束，继续专注！',
    );

    // Determine next mode
    const newFocusCount = mode === 'focus' ? completedState.completedFocusCount + 1 : completedState.completedFocusCount;
    let nextMode: TimerMode;
    if (mode === 'focus') {
      if (s.enableLongBreak && newFocusCount % s.longBreakInterval === 0) {
        nextMode = 'long';
      } else {
        nextMode = 'short';
      }
    } else {
      nextMode = 'focus';
    }

    const autoStart = (mode === 'focus' && s.autoStartBreak) || (mode !== 'focus' && s.autoStartFocus);
    const nextRemaining = modeMinutes(nextMode, s) * 60;

    onPhaseChangeRef.current(nextMode);

    setState(prev => ({
      ...prev,
      mode: nextMode,
      status: autoStart ? 'running' : 'idle',
      remainingSeconds: nextRemaining,
      startedAt: autoStart ? Date.now() : null,
      pausedAt: null,
      completedFocusCount: newFocusCount,
      sessionStartedAt: autoStart ? Date.now() : null,
    }));
  }, []);

  // Tick loop — derives remaining from real clock to avoid drift
  useEffect(() => {
    if (state.status !== 'running') {
      if (tickRef.current) clearTimeout(tickRef.current);
      return;
    }

    const tick = () => {
      setState(prev => {
        if (prev.status !== 'running' || prev.startedAt === null) return prev;
        const elapsed = Math.floor((Date.now() - prev.startedAt) / 1000);
        const total = modeMinutes(prev.mode, settingsRef.current) * 60;
        const remaining = Math.max(0, total - elapsed);

        if (remaining === 0) {
          // Schedule completion outside setState
          setTimeout(() => handleComplete({ ...prev, remainingSeconds: 0 }), 0);
          return { ...prev, remainingSeconds: 0, status: 'idle' };
        }
        return { ...prev, remainingSeconds: remaining };
      });
      tickRef.current = setTimeout(tick, 500); // check twice per second for accuracy
    };

    tickRef.current = setTimeout(tick, 500);
    return () => { if (tickRef.current) clearTimeout(tickRef.current); };
  }, [state.status, handleComplete]);

  const start = useCallback(() => {
    setState(prev => ({
      ...prev,
      status: 'running',
      startedAt: Date.now(),
      sessionStartedAt: Date.now(),
      pausedAt: null,
    }));
  }, []);

  const pause = useCallback(() => {
    setState(prev => ({
      ...prev,
      status: 'paused',
      pausedAt: Date.now(),
    }));
  }, []);

  const resume = useCallback(() => {
    setState(prev => {
      if (prev.status !== 'paused' || prev.startedAt === null) return prev;
      // Adjust startedAt to account for paused duration
      const pausedDuration = Date.now() - (prev.pausedAt ?? Date.now());
      return {
        ...prev,
        status: 'running',
        startedAt: (prev.startedAt ?? Date.now()) + pausedDuration,
        pausedAt: null,
      };
    });
  }, []);

  const reset = useCallback(() => {
    if (tickRef.current) clearTimeout(tickRef.current);
    setState(prev => ({
      ...prev,
      status: 'idle',
      startedAt: null,
      pausedAt: null,
      remainingSeconds: modeMinutes(prev.mode, settingsRef.current) * 60,
      sessionStartedAt: null,
    }));
  }, []);

  const skip = useCallback((_confirm?: boolean) => {
    setState(prev => {
      handleComplete(prev);
      return prev; // handleComplete updates state
    });
  }, [handleComplete]);

  const switchMode = useCallback((mode: TimerMode) => {
    if (tickRef.current) clearTimeout(tickRef.current);
    setState(prev => ({
      ...prev,
      mode,
      status: 'idle',
      startedAt: null,
      pausedAt: null,
      remainingSeconds: modeMinutes(mode, settingsRef.current) * 60,
      sessionStartedAt: null,
    }));
  }, []);

  const setCurrentTask = useCallback((taskId: string | null) => {
    setState(prev => ({ ...prev, currentTaskId: taskId }));
  }, []);

  return { timerState: state, start, pause, resume, reset, skip, switchMode, setCurrentTask };
}
