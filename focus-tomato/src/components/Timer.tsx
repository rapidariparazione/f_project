import type { TimerState, Task } from '../types';
import { ProgressRing } from './ProgressRing';
import { formatTime } from '../utils/time';

interface Props {
  timerState: TimerState;
  settings: { focusMinutes: number; shortBreakMinutes: number; longBreakMinutes: number };
  currentTask: Task | undefined;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onSkip: () => void;
  onSwitchMode: (m: 'focus' | 'short' | 'long') => void;
  confirmReset: boolean;
  setConfirmReset: (v: boolean) => void;
  confirmSkip: boolean;
  setConfirmSkip: (v: boolean) => void;
}

const modeLabels = { focus: '专注', short: '短休息', long: '长休息' };
const modeColors = {
  focus: { tab: 'bg-red-500 text-white', ring: 'text-red-400' },
  short: { tab: 'bg-cyan-500 text-white', ring: 'text-cyan-400' },
  long:  { tab: 'bg-violet-500 text-white', ring: 'text-violet-400' },
};

export function Timer({
  timerState, settings, currentTask,
  onStart, onPause, onResume, onReset, onSkip, onSwitchMode,
  confirmReset, setConfirmReset, confirmSkip, setConfirmSkip,
}: Props) {
  const { mode, status, remainingSeconds } = timerState;

  const totalSeconds = mode === 'focus'
    ? settings.focusMinutes * 60
    : mode === 'short'
      ? settings.shortBreakMinutes * 60
      : settings.longBreakMinutes * 60;

  const progress = totalSeconds > 0 ? remainingSeconds / totalSeconds : 1;

  return (
    <div className="flex flex-col items-center gap-5">
      {/* Mode tabs */}
      <div className="flex gap-1 bg-white/5 rounded-full p-1">
        {(['focus', 'short', 'long'] as const).map(m => (
          <button
            key={m}
            onClick={() => onSwitchMode(m)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              mode === m ? modeColors[m].tab : 'text-white/40 hover:text-white/70'
            }`}
          >
            {modeLabels[m]}
          </button>
        ))}
      </div>

      {/* Ring + time */}
      <div className="relative flex items-center justify-center">
        <ProgressRing progress={progress} mode={mode} size={220} strokeWidth={10} />
        <div className="absolute flex flex-col items-center">
          <span className="text-5xl font-mono font-bold text-white tracking-tight">
            {formatTime(remainingSeconds)}
          </span>
          <span className="text-xs text-white/40 mt-1">
            {status === 'running' ? '专注中…' : status === 'paused' ? '已暂停' : modeLabels[mode]}
          </span>
        </div>
      </div>

      {/* Current task */}
      <div className="h-7 flex items-center">
        {currentTask ? (
          <p className="text-sm text-white/60 text-center px-4 truncate max-w-xs">
            <span className="text-red-400">▶</span>{' '}
            {currentTask.title}
            <span className="text-white/30 ml-2 text-xs">{currentTask.completedPomodoros}/{currentTask.estimatedPomodoros}</span>
          </p>
        ) : (
          <p className="text-sm text-white/25 italic">未选择任务</p>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3">
        {/* Reset */}
        {confirmReset ? (
          <div className="flex gap-2">
            <button onClick={() => { onReset(); setConfirmReset(false); }}
              className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-medium">确认重置</button>
            <button onClick={() => setConfirmReset(false)}
              className="px-4 py-2 rounded-xl bg-white/10 text-white/60 text-sm">取消</button>
          </div>
        ) : (
          <>
            <button
              onClick={() => status !== 'idle' ? setConfirmReset(true) : onReset()}
              className="w-10 h-10 rounded-full bg-white/10 text-white/50 hover:bg-white/20 flex items-center justify-center text-lg"
              title="重置 (R)"
            >↺</button>

            {/* Start / Pause / Resume */}
            {status === 'idle' && (
              <button onClick={onStart}
                className="px-10 py-3 rounded-2xl bg-red-500 text-white font-semibold text-lg hover:bg-red-400 transition-colors shadow-lg shadow-red-500/20">
                开始
              </button>
            )}
            {status === 'running' && (
              <button onClick={onPause}
                className="px-10 py-3 rounded-2xl bg-white/15 text-white font-semibold text-lg hover:bg-white/20 transition-colors">
                暂停
              </button>
            )}
            {status === 'paused' && (
              <button onClick={onResume}
                className="px-10 py-3 rounded-2xl bg-red-500 text-white font-semibold text-lg hover:bg-red-400 transition-colors shadow-lg shadow-red-500/20">
                继续
              </button>
            )}

            {/* Skip */}
            {confirmSkip ? (
              <div className="flex gap-2">
                <button onClick={() => { onSkip(); setConfirmSkip(false); }}
                  className="px-3 py-2 rounded-xl bg-amber-600 text-white text-sm">确认跳过</button>
                <button onClick={() => setConfirmSkip(false)}
                  className="px-3 py-2 rounded-xl bg-white/10 text-white/60 text-sm">取消</button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmSkip(true)}
                className="w-10 h-10 rounded-full bg-white/10 text-white/50 hover:bg-white/20 flex items-center justify-center text-lg"
                title="跳过 (N)"
              >⏭</button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
