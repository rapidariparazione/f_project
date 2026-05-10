import { useState, useEffect } from 'react';
import type { Task } from '../types';
import { TaskItem } from './TaskItem';

interface Props {
  tasks: Task[];
  currentTaskId: string | null;
  onTasksChange: (tasks: Task[]) => void;
  onSelectTask: (id: string | null) => void;
  openAddTask: boolean;
  onAddTaskClose: () => void;
}

export function TaskList({ tasks, currentTaskId, onTasksChange, onSelectTask, openAddTask, onAddTaskClose }: Props) {
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPomodoros, setNewPomodoros] = useState(1);
  const [newNotes, setNewNotes] = useState('');

  useEffect(() => {
    if (openAddTask) { setAdding(true); onAddTaskClose(); }
  }, [openAddTask, onAddTaskClose]);

  function addTask() {
    if (!newTitle.trim()) return;
    const task: Task = {
      id: crypto.randomUUID(),
      title: newTitle.trim(),
      estimatedPomodoros: newPomodoros,
      completedPomodoros: 0,
      status: 'pending',
      notes: newNotes.trim() || undefined,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    onTasksChange([...tasks, task]);
    setNewTitle('');
    setNewPomodoros(1);
    setNewNotes('');
    setAdding(false);
  }

  function updateTask(updated: Task) {
    onTasksChange(tasks.map(t => t.id === updated.id ? updated : t));
  }

  function deleteTask(id: string) {
    onTasksChange(tasks.filter(t => t.id !== id));
    if (currentTaskId === id) onSelectTask(null);
  }

  function toggleComplete(task: Task) {
    const next: Task = {
      ...task,
      status: task.status === 'completed' ? 'pending' : 'completed',
      updatedAt: Date.now(),
    };
    updateTask(next);
    if (next.status === 'completed' && currentTaskId === task.id) onSelectTask(null);
  }

  const active = tasks.filter(t => t.status !== 'completed');
  const done = tasks.filter(t => t.status === 'completed');

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-white/60 uppercase tracking-wider">今日任务</h2>
        <button
          onClick={() => setAdding(true)}
          className="px-3 py-1 rounded-lg bg-red-500/20 text-red-300 text-xs hover:bg-red-500/30 transition-colors font-medium"
        >
          + 添加任务
        </button>
      </div>

      {/* Add form */}
      {adding && (
        <div className="rounded-xl p-3 border border-red-500/30 bg-red-500/5 space-y-2">
          <input
            autoFocus
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') addTask(); if (e.key === 'Escape') setAdding(false); }}
            placeholder="任务名称..."
            className="w-full bg-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none border border-white/10 focus:border-red-400 placeholder:text-white/30"
          />
          <div className="flex items-center gap-3">
            <label className="text-xs text-white/50 flex-shrink-0">预计番茄数</label>
            <div className="flex items-center gap-2">
              <button onClick={() => setNewPomodoros(p => Math.max(1, p - 1))} className="w-6 h-6 rounded bg-white/10 text-white/60 hover:bg-white/20 text-sm">−</button>
              <span className="text-sm text-white w-4 text-center">{newPomodoros}</span>
              <button onClick={() => setNewPomodoros(p => p + 1)} className="w-6 h-6 rounded bg-white/10 text-white/60 hover:bg-white/20 text-sm">+</button>
            </div>
          </div>
          <input
            value={newNotes}
            onChange={e => setNewNotes(e.target.value)}
            placeholder="备注（可选）"
            className="w-full bg-white/10 rounded-lg px-3 py-1.5 text-xs text-white/70 outline-none border border-white/10 focus:border-red-400 placeholder:text-white/30"
          />
          <div className="flex gap-2">
            <button onClick={addTask} className="px-4 py-1.5 bg-red-500 text-white rounded-lg text-sm hover:bg-red-400 font-medium">添加</button>
            <button onClick={() => setAdding(false)} className="px-4 py-1.5 bg-white/10 text-white/60 rounded-lg text-sm hover:bg-white/20">取消</button>
          </div>
        </div>
      )}

      {/* Empty state */}
      {tasks.length === 0 && !adding && (
        <div className="text-center py-8 text-white/30 text-sm">
          添加一个任务，开始第一个番茄钟。
        </div>
      )}

      {/* Active tasks */}
      <div className="space-y-2">
        {active.map(task => (
          <TaskItem
            key={task.id}
            task={task}
            isActive={currentTaskId === task.id}
            onSelect={() => onSelectTask(currentTaskId === task.id ? null : task.id)}
            onUpdate={updateTask}
            onDelete={() => deleteTask(task.id)}
            onToggleComplete={() => toggleComplete(task)}
          />
        ))}
      </div>

      {/* Completed tasks */}
      {done.length > 0 && (
        <details className="group">
          <summary className="text-xs text-white/30 cursor-pointer hover:text-white/50 select-none">
            已完成 ({done.length})
          </summary>
          <div className="space-y-2 mt-2">
            {done.map(task => (
              <TaskItem
                key={task.id}
                task={task}
                isActive={false}
                onSelect={() => {}}
                onUpdate={updateTask}
                onDelete={() => deleteTask(task.id)}
                onToggleComplete={() => toggleComplete(task)}
              />
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
