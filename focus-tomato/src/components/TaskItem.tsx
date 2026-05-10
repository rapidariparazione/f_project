import { useState } from 'react';
import type { Task } from '../types';

interface Props {
  task: Task;
  isActive: boolean;
  onSelect: () => void;
  onUpdate: (t: Task) => void;
  onDelete: () => void;
  onToggleComplete: () => void;
}

export function TaskItem({ task, isActive, onSelect, onUpdate, onDelete, onToggleComplete }: Props) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  function saveEdit() {
    if (!title.trim()) return;
    onUpdate({ ...task, title: title.trim(), notes: notes.trim() || undefined, updatedAt: Date.now() });
    setEditing(false);
  }

  function adjustPomodoros(delta: number) {
    const next = Math.max(1, task.estimatedPomodoros + delta);
    onUpdate({ ...task, estimatedPomodoros: next, updatedAt: Date.now() });
  }

  const done = task.status === 'completed';
  const progress = Math.min(task.estimatedPomodoros, task.completedPomodoros);

  return (
    <div
      className={`rounded-xl p-3 border transition-all ${
        isActive
          ? 'border-red-500/60 bg-red-500/10'
          : 'border-white/10 bg-white/5 hover:bg-white/8'
      } ${done ? 'opacity-50' : ''}`}
    >
      {editing ? (
        <div className="space-y-2">
          <input
            autoFocus
            value={title}
            onChange={e => setTitle(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditing(false); }}
            className="w-full bg-white/10 rounded-lg px-3 py-1.5 text-sm text-white outline-none border border-white/20 focus:border-red-400"
          />
          <input
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="备注（可选）"
            className="w-full bg-white/10 rounded-lg px-3 py-1.5 text-xs text-white/70 outline-none border border-white/10 focus:border-red-400"
          />
          <div className="flex gap-2">
            <button onClick={saveEdit} className="px-3 py-1 bg-red-500 text-white rounded-lg text-xs hover:bg-red-400">保存</button>
            <button onClick={() => setEditing(false)} className="px-3 py-1 bg-white/10 text-white/70 rounded-lg text-xs hover:bg-white/20">取消</button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-2">
          {/* Checkbox */}
          <button
            onClick={onToggleComplete}
            className={`mt-0.5 w-5 h-5 rounded-full border-2 flex-shrink-0 flex items-center justify-center transition-colors ${
              done ? 'bg-green-500 border-green-500' : 'border-white/30 hover:border-green-400'
            }`}
          >
            {done && <span className="text-white text-xs">✓</span>}
          </button>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <p className={`text-sm font-medium truncate ${done ? 'line-through text-white/40' : 'text-white'}`}>
              {task.title}
            </p>
            {task.notes && <p className="text-xs text-white/40 truncate mt-0.5">{task.notes}</p>}

            {/* Pomodoro count */}
            <div className="flex items-center gap-1.5 mt-1.5">
              <div className="flex gap-0.5">
                {Array.from({ length: task.estimatedPomodoros }).map((_, i) => (
                  <span key={i} className={`w-3 h-3 rounded-sm text-[8px] leading-3 text-center ${
                    i < progress ? 'bg-red-400' : 'bg-white/20'
                  }`}>🍅</span>
                ))}
              </div>
              <span className="text-xs text-white/40">{task.completedPomodoros}/{task.estimatedPomodoros}</span>
              <button onClick={() => adjustPomodoros(-1)} className="text-white/30 hover:text-white/70 text-xs leading-none px-0.5">−</button>
              <button onClick={() => adjustPomodoros(1)} className="text-white/30 hover:text-white/70 text-xs leading-none px-0.5">+</button>
            </div>
          </div>

          {/* Actions */}
          <div className="flex-shrink-0 flex gap-1">
            {!done && (
              <button
                onClick={onSelect}
                title="设为当前任务"
                className={`px-2 py-1 rounded-lg text-xs transition-colors ${
                  isActive ? 'bg-red-500 text-white' : 'bg-white/10 text-white/50 hover:bg-white/20 hover:text-white'
                }`}
              >
                {isActive ? '进行中' : '专注'}
              </button>
            )}
            <button
              onClick={() => setEditing(true)}
              className="px-2 py-1 rounded-lg text-xs bg-white/10 text-white/50 hover:bg-white/20 hover:text-white"
            >
              编辑
            </button>
            {confirmDelete ? (
              <>
                <button onClick={onDelete} className="px-2 py-1 rounded-lg text-xs bg-red-600 text-white">确认</button>
                <button onClick={() => setConfirmDelete(false)} className="px-2 py-1 rounded-lg text-xs bg-white/10 text-white/50">取消</button>
              </>
            ) : (
              <button onClick={() => setConfirmDelete(true)} className="px-2 py-1 rounded-lg text-xs bg-white/10 text-white/50 hover:bg-red-500/30 hover:text-red-300">删除</button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
