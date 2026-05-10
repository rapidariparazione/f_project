import type { PomodoroSession } from '../types';
import { formatDateTime } from '../utils/time';

interface Props {
  sessions: PomodoroSession[];
  onClose: () => void;
}

const modeLabel = { focus: '专注', short: '短休息', long: '长休息' };

export function HistoryList({ sessions, onClose }: Props) {
  const sorted = [...sessions].sort((a, b) => b.startedAt - a.startedAt).slice(0, 100);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-white/10 rounded-2xl w-full max-w-lg max-h-[80vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="text-white font-semibold">历史记录</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white text-xl leading-none">×</button>
        </div>
        <div className="overflow-y-auto flex-1 p-4 space-y-2">
          {sorted.length === 0 && (
            <p className="text-center text-white/30 py-8 text-sm">还没有记录。</p>
          )}
          {sorted.map(s => (
            <div key={s.id} className="flex items-center gap-3 rounded-lg bg-white/5 px-3 py-2">
              <span className={`w-14 text-center text-xs rounded-full px-1.5 py-0.5 ${
                s.mode === 'focus' ? 'bg-red-500/20 text-red-300' :
                s.mode === 'short' ? 'bg-cyan-500/20 text-cyan-300' :
                'bg-violet-500/20 text-violet-300'
              }`}>{modeLabel[s.mode]}</span>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white/80 truncate">{s.taskTitle || '无任务'}</p>
                <p className="text-xs text-white/30">{formatDateTime(s.startedAt)}</p>
              </div>
              <span className="text-xs text-white/40 flex-shrink-0">{Math.round(s.actualMinutes)}分钟</span>
              {s.completed
                ? <span className="text-green-400 text-xs">✓</span>
                : <span className="text-white/20 text-xs">−</span>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
