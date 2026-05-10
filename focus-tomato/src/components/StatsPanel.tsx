import type { PomodoroSession, Task } from '../types';
import { isToday, last7DayKeys, dayKey, dayLabel } from '../utils/time';

interface Props {
  sessions: PomodoroSession[];
  tasks: Task[];
}

export function StatsPanel({ sessions, tasks }: Props) {
  const todaySessions = sessions.filter(s => s.mode === 'focus' && isToday(s.startedAt) && s.completed);
  const todayCount = todaySessions.length;
  const todayMinutes = Math.round(todaySessions.reduce((a, s) => a + s.actualMinutes, 0));
  const todayDoneTasks = tasks.filter(t => t.status === 'completed' && isToday(t.updatedAt)).length;

  // Max consecutive focus today (simplified: just total)
  const streak = todayCount;

  const days = last7DayKeys();
  const dayCounts: Record<string, number> = {};
  days.forEach(k => { dayCounts[k] = 0; });
  sessions.filter(s => s.mode === 'focus' && s.completed).forEach(s => {
    const k = dayKey(s.startedAt);
    if (k in dayCounts) dayCounts[k]++;
  });
  const maxCount = Math.max(1, ...Object.values(dayCounts));

  return (
    <div className="space-y-4">
      {/* Today cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: '今日番茄', value: todayCount, unit: '个', color: 'text-red-400' },
          { label: '专注时长', value: todayMinutes, unit: '分钟', color: 'text-cyan-400' },
          { label: '完成任务', value: todayDoneTasks, unit: '项', color: 'text-violet-400' },
          { label: '连续专注', value: streak, unit: '轮', color: 'text-amber-400' },
        ].map(({ label, value, unit, color }) => (
          <div key={label} className="rounded-xl bg-white/5 border border-white/10 p-3 text-center">
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            <p className="text-xs text-white/40 mt-0.5">{label} <span className="text-white/25">{unit}</span></p>
          </div>
        ))}
      </div>

      {/* 7-day bar chart */}
      <div className="rounded-xl bg-white/5 border border-white/10 p-4">
        <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider mb-3">最近 7 天</h3>
        <div className="flex items-end gap-1.5 h-16">
          {days.map(k => {
            const count = dayCounts[k];
            const h = Math.max(4, (count / maxCount) * 56);
            const isToday_ = k === dayKey(Date.now());
            return (
              <div key={k} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-[10px] text-white/40">{count > 0 ? count : ''}</span>
                <div
                  className={`w-full rounded-t-sm transition-all ${isToday_ ? 'bg-red-400' : 'bg-white/20'}`}
                  style={{ height: h }}
                />
                <span className="text-[9px] text-white/30 whitespace-nowrap">{dayLabel(k).replace('月', '/').replace('日', '')}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
