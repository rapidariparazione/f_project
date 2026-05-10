import type { PomodoroSession, Task } from '../types';
import { storage } from './storage';

function download(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportJSON() {
  const data = {
    exportedAt: new Date().toISOString(),
    settings: storage.loadSettings(),
    tasks: storage.loadTasks(),
    sessions: storage.loadSessions(),
  };
  download(JSON.stringify(data, null, 2), 'focus-tomato-export.json', 'application/json');
}

export function exportCSV() {
  const sessions = storage.loadSessions();
  const tasks: Record<string, Task> = {};
  storage.loadTasks().forEach(t => { tasks[t.id] = t; });

  const header = ['日期', '开始时间', '结束时间', '专注时长(分钟)', '任务名称', '是否完整'];
  const rows = sessions.map((s: PomodoroSession) => [
    new Date(s.startedAt).toLocaleDateString('zh-CN'),
    new Date(s.startedAt).toLocaleTimeString('zh-CN'),
    new Date(s.endedAt).toLocaleTimeString('zh-CN'),
    s.actualMinutes.toFixed(1),
    s.taskTitle ?? '',
    s.completed ? '是' : '否',
  ]);

  const csv = [header, ...rows].map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
  download('﻿' + csv, 'focus-tomato-history.csv', 'text/csv;charset=utf-8');
}
