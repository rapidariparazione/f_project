import { useState } from 'react';
import type { Settings } from '../types';
import { DEFAULT_SETTINGS } from '../utils/storage';
import { exportJSON, exportCSV } from '../utils/export';

interface Props {
  settings: Settings;
  onSave: (s: Settings) => void;
  onClose: () => void;
  onClearTodayTasks: () => void;
  onClearAllData: () => void;
  notificationPermission: NotificationPermission | string;
  onRequestNotification: () => void;
}

export function SettingsPanel({
  settings, onSave, onClose,
  onClearTodayTasks, onClearAllData,
  notificationPermission, onRequestNotification,
}: Props) {
  const [s, setS] = useState<Settings>({ ...settings });
  const [confirmClearToday, setConfirmClearToday] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  function field<K extends keyof Settings>(key: K) {
    return (value: Settings[K]) => setS(prev => ({ ...prev, [key]: value }));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-white/10 rounded-2xl w-full max-w-md max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
          <h2 className="text-white font-semibold">设置</h2>
          <button onClick={onClose} className="text-white/40 hover:text-white text-xl leading-none">×</button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 space-y-6">
          {/* 时间设置 */}
          <Section title="时间设置">
            <NumberField label="专注时长（分钟）" value={s.focusMinutes} min={1} max={90} onChange={field('focusMinutes')} />
            <NumberField label="短休息（分钟）" value={s.shortBreakMinutes} min={1} max={30} onChange={field('shortBreakMinutes')} />
            <NumberField label="长休息（分钟）" value={s.longBreakMinutes} min={5} max={60} onChange={field('longBreakMinutes')} />
            <NumberField label="长休息间隔（个番茄）" value={s.longBreakInterval} min={2} max={10} onChange={field('longBreakInterval')} />
          </Section>

          {/* 自动化 */}
          <Section title="自动化">
            <Toggle label="专注结束自动开始休息" value={s.autoStartBreak} onChange={field('autoStartBreak')} />
            <Toggle label="休息结束自动开始专注" value={s.autoStartFocus} onChange={field('autoStartFocus')} />
            <Toggle label="启用长休息规则" value={s.enableLongBreak} onChange={field('enableLongBreak')} />
          </Section>

          {/* 提醒 */}
          <Section title="提醒设置">
            <Toggle label="开启声音" value={s.soundEnabled} onChange={field('soundEnabled')} />
            {s.soundEnabled && (
              <>
                <div className="flex items-center justify-between">
                  <label className="text-sm text-white/70">音量</label>
                  <input
                    type="range" min={0} max={1} step={0.1}
                    value={s.volume}
                    onChange={e => field('volume')(parseFloat(e.target.value))}
                    className="w-32 accent-red-400"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label className="text-sm text-white/70">提示音</label>
                  <select
                    value={s.soundType}
                    onChange={e => field('soundType')(e.target.value as Settings['soundType'])}
                    className="bg-white/10 text-white/80 rounded-lg px-2 py-1 text-sm outline-none"
                  >
                    <option value="bell">Bell</option>
                    <option value="digital">Digital</option>
                    <option value="soft">Soft</option>
                  </select>
                </div>
              </>
            )}
            <div className="flex items-center justify-between">
              <label className="text-sm text-white/70">系统通知</label>
              {notificationPermission === 'granted'
                ? <span className="text-xs text-green-400">已授权</span>
                : notificationPermission === 'denied'
                  ? <span className="text-xs text-red-400">已拒绝（请在浏览器设置中开启）</span>
                  : <button onClick={onRequestNotification} className="text-xs text-red-300 hover:text-red-200 underline">请求权限</button>
              }
            </div>
          </Section>

          {/* 外观 */}
          <Section title="外观">
            <div className="flex items-center justify-between">
              <label className="text-sm text-white/70">主题</label>
              <div className="flex gap-2">
                {(['light', 'dark'] as const).map(t => (
                  <button key={t} onClick={() => field('theme')(t)}
                    className={`px-3 py-1 rounded-lg text-xs ${s.theme === t ? 'bg-red-500 text-white' : 'bg-white/10 text-white/50'}`}>
                    {t === 'light' ? '浅色' : '深色'}
                  </button>
                ))}
              </div>
            </div>
            <Toggle label="简洁模式（隐藏统计）" value={s.compactMode} onChange={field('compactMode')} />
          </Section>

          {/* 数据 */}
          <Section title="数据">
            <div className="flex gap-2 flex-wrap">
              <button onClick={exportJSON} className="px-3 py-1.5 rounded-lg bg-white/10 text-white/70 text-xs hover:bg-white/20">导出 JSON</button>
              <button onClick={exportCSV} className="px-3 py-1.5 rounded-lg bg-white/10 text-white/70 text-xs hover:bg-white/20">导出 CSV</button>
            </div>
            <div className="flex gap-2 flex-wrap">
              {confirmClearToday ? (
                <>
                  <button onClick={() => { onClearTodayTasks(); setConfirmClearToday(false); }} className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs">确认清空今日任务</button>
                  <button onClick={() => setConfirmClearToday(false)} className="px-3 py-1.5 rounded-lg bg-white/10 text-white/50 text-xs">取消</button>
                </>
              ) : (
                <button onClick={() => setConfirmClearToday(true)} className="px-3 py-1.5 rounded-lg bg-white/10 text-red-300/70 text-xs hover:bg-red-500/20">清空今日任务</button>
              )}
              {confirmClearAll ? (
                <>
                  <button onClick={() => { onClearAllData(); setConfirmClearAll(false); onClose(); }} className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs">确认清空全部数据</button>
                  <button onClick={() => setConfirmClearAll(false)} className="px-3 py-1.5 rounded-lg bg-white/10 text-white/50 text-xs">取消</button>
                </>
              ) : (
                <button onClick={() => setConfirmClearAll(true)} className="px-3 py-1.5 rounded-lg bg-white/10 text-red-300/70 text-xs hover:bg-red-500/20">清空全部数据</button>
              )}
              <button onClick={() => setS({ ...DEFAULT_SETTINGS, theme: s.theme })} className="px-3 py-1.5 rounded-lg bg-white/10 text-white/50 text-xs hover:bg-white/20">恢复默认设置</button>
            </div>
          </Section>
        </div>

        <div className="px-5 py-4 border-t border-white/10 flex gap-3">
          <button
            onClick={() => { onSave(s); onClose(); }}
            className="flex-1 py-2 bg-red-500 text-white rounded-xl font-medium hover:bg-red-400 transition-colors"
          >
            保存
          </button>
          <button onClick={onClose} className="px-5 py-2 bg-white/10 text-white/60 rounded-xl hover:bg-white/20">
            取消
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-3">{title}</h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <label className="text-sm text-white/70">{label}</label>
      <button
        onClick={() => onChange(!value)}
        className={`w-10 h-6 rounded-full transition-colors relative ${value ? 'bg-red-500' : 'bg-white/20'}`}
      >
        <span className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${value ? 'left-5' : 'left-1'}`} />
      </button>
    </div>
  );
}

function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between">
      <label className="text-sm text-white/70">{label}</label>
      <div className="flex items-center gap-2">
        <button onClick={() => onChange(Math.max(min, value - 1))} className="w-6 h-6 rounded bg-white/10 text-white/60 hover:bg-white/20">−</button>
        <span className="text-sm text-white w-8 text-center">{value}</span>
        <button onClick={() => onChange(Math.min(max, value + 1))} className="w-6 h-6 rounded bg-white/10 text-white/60 hover:bg-white/20">+</button>
      </div>
    </div>
  );
}
