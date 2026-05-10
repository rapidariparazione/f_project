import { useState, useCallback, useRef } from 'react';
import type { Task, PomodoroSession, Settings, TimerMode } from './types';
import { storage } from './utils/storage';
import { useTimer } from './hooks/useTimer';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useNotifications } from './hooks/useNotifications';
import { Timer } from './components/Timer';
import { TaskList } from './components/TaskList';
import { StatsPanel } from './components/StatsPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { HistoryList } from './components/HistoryList';

function isToday(ts: number): boolean {
  const d = new Date(ts), n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}

function App() {
  const [settings, setSettings] = useState<Settings>(() => storage.loadSettings());
  const [tasks, setTasksState] = useState<Task[]>(() => storage.loadTasks());
  const [sessions, setSessionsState] = useState<PomodoroSession[]>(() => storage.loadSessions());
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [triggerAddTask, setTriggerAddTask] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);

  const { permission, request, notify } = useNotifications();

  const sessionsRef = useRef(sessions);
  sessionsRef.current = sessions;
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;

  function saveTasks(t: Task[]) { setTasksState(t); storage.saveTasks(t); }
  function saveSessions(s: PomodoroSession[]) { setSessionsState(s); storage.saveSessions(s); }
  function saveSettings(s: Settings) { setSettings(s); storage.saveSettings(s); }

  const onSessionComplete = useCallback((session: PomodoroSession) => {
    const task = tasksRef.current.find(t => t.id === session.taskId);
    const enriched = { ...session, taskTitle: task?.title };
    const next = [...sessionsRef.current, enriched];
    setSessionsState(next);
    storage.saveSessions(next);
  }, []);

  const onFocusComplete = useCallback((taskId: string | null) => {
    if (!taskId) return;
    const updated = tasksRef.current.map(t => {
      if (t.id !== taskId) return t;
      return { ...t, completedPomodoros: t.completedPomodoros + 1, updatedAt: Date.now() };
    });
    setTasksState(updated);
    storage.saveTasks(updated);
  }, []);

  const onPhaseChange = useCallback((_mode: TimerMode) => {}, []);

  const { timerState, start, pause, resume, reset, skip, switchMode, setCurrentTask } = useTimer(
    settings, tasks, onSessionComplete, onFocusComplete, onPhaseChange, notify,
  );

  const currentTask = tasks.find(t => t.id === timerState.currentTaskId);

  useKeyboardShortcuts({
    onStartPause: () => {
      if (timerState.status === 'idle') start();
      else if (timerState.status === 'running') pause();
      else resume();
    },
    onReset: () => { if (timerState.status !== 'idle') setConfirmReset(true); },
    onSkip: () => setConfirmSkip(true),
    onAddTask: () => setTriggerAddTask(true),
    onMode: switchMode,
  });

  const todayCount = sessions.filter(s => s.mode === 'focus' && s.completed && isToday(s.startedAt)).length;
  const isDark = settings.theme === 'dark';

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className={`min-h-screen transition-colors ${isDark ? 'bg-[#0f172a] text-white' : 'bg-slate-100 text-gray-900'}`}>
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">

          {/* Header */}
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🍅</span>
              <h1 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-gray-800'}`}>Focus Tomato</h1>
              <span className={`text-xs px-2 py-0.5 rounded-full ${isDark ? 'bg-white/10 text-white/50' : 'bg-gray-200 text-gray-500'}`}>
                今日 {todayCount} 个
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setShowHistory(true)}
                className={`p-2 rounded-xl ${isDark ? 'bg-white/10 text-white/50 hover:bg-white/20' : 'bg-white text-gray-500 hover:bg-gray-200'}`}
                title="历史记录">📋</button>
              <button onClick={() => saveSettings({ ...settings, theme: isDark ? 'light' : 'dark' })}
                className={`p-2 rounded-xl ${isDark ? 'bg-white/10 text-white/50 hover:bg-white/20' : 'bg-white text-gray-500 hover:bg-gray-200'}`}
                title="切换主题">{isDark ? '☀️' : '🌙'}</button>
              <button onClick={() => setShowSettings(true)}
                className={`p-2 rounded-xl ${isDark ? 'bg-white/10 text-white/50 hover:bg-white/20' : 'bg-white text-gray-500 hover:bg-gray-200'}`}
                title="设置">⚙️</button>
            </div>
          </header>

          {/* Timer */}
          <div className={`rounded-2xl p-6 border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200 shadow-sm'}`}>
            <Timer
              timerState={timerState}
              settings={settings}
              currentTask={currentTask}
              onStart={start}
              onPause={pause}
              onResume={resume}
              onReset={reset}
              onSkip={skip}
              onSwitchMode={switchMode}
              confirmReset={confirmReset}
              setConfirmReset={setConfirmReset}
              confirmSkip={confirmSkip}
              setConfirmSkip={setConfirmSkip}
            />
          </div>

          {/* Stats */}
          {!settings.compactMode && (
            <StatsPanel sessions={sessions} tasks={tasks} />
          )}

          {/* Tasks */}
          <div className={`rounded-2xl p-5 border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white border-gray-200 shadow-sm'}`}>
            <TaskList
              tasks={tasks}
              currentTaskId={timerState.currentTaskId}
              onTasksChange={saveTasks}
              onSelectTask={setCurrentTask}
              openAddTask={triggerAddTask}
              onAddTaskClose={() => setTriggerAddTask(false)}
            />
          </div>

          <p className={`text-center text-xs ${isDark ? 'text-white/20' : 'text-gray-400'}`}>
            Space 开始/暂停 · R 重置 · N 跳过 · T 添加任务 · 1/2/3 切换模式
          </p>
        </div>
      </div>

      {showSettings && (
        <SettingsPanel
          settings={settings}
          onSave={saveSettings}
          onClose={() => setShowSettings(false)}
          onClearTodayTasks={() => saveTasks(tasks.filter(t => !isToday(t.createdAt)))}
          onClearAllData={() => { storage.clearAll(); window.location.reload(); }}
          notificationPermission={permission}
          onRequestNotification={request}
        />
      )}

      {showHistory && (
        <HistoryList sessions={sessions} onClose={() => setShowHistory(false)} />
      )}
    </div>
  );
}

export default App;
