'use client';

import React from 'react';
import { AcademicTask } from '../../types/academics.types';

interface TasksProps {
  tasks: AcademicTask[];
  newTaskTitle: string;
  onTitleChange: (v: string) => void;
  newTaskPriority: AcademicTask['priority'];
  onPriorityChange: (v: AcademicTask['priority']) => void;
  newTaskCategory: AcademicTask['category'];
  onCategoryChange: (v: AcademicTask['category']) => void;
  onAddTask: (e: React.FormEvent) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

export function TasksView({
  tasks,
  newTaskTitle,
  onTitleChange,
  newTaskPriority,
  onPriorityChange,
  newTaskCategory,
  onCategoryChange,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}: TasksProps) {
  const openTasks = tasks.filter((t) => !t.completed);
  const completedTasks = tasks.filter((t) => t.completed);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-200/80 dark:border-slate-800/90 bg-white/95 dark:bg-[#0F1626]/95 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-wider text-indigo-600 dark:text-indigo-400 uppercase">To-Do</p>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight mt-0.5">Tasks</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            {openTasks.length} open · {completedTasks.length} completed
          </p>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/85 dark:bg-[#131C31] px-4 py-2.5 w-fit">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Open</p>
            <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">{openTasks.length}</p>
          </div>
          <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Done</p>
            <p className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">{completedTasks.length}</p>
          </div>
        </div>
      </div>

      {/* Task Add Form */}
      <form
        onSubmit={onAddTask}
        className="bg-white/95 dark:bg-[#0F1626]/95 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800/90 shadow-xs flex flex-wrap items-center gap-3"
      >
        <input
          type="text"
          value={newTaskTitle}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="Add a task, deadline or reminder..."
          className="flex-1 min-w-50 text-sm px-3 py-2 outline-hidden bg-transparent text-slate-800 dark:text-slate-100 placeholder:text-slate-400"
        />
        <select
          value={newTaskPriority}
          onChange={(e) => onPriorityChange(e.target.value as AcademicTask['priority'])}
          className="text-xs bg-slate-50 dark:bg-[#131C31] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-200 outline-hidden"
        >
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>
        <select
          value={newTaskCategory}
          onChange={(e) => onCategoryChange(e.target.value as AcademicTask['category'])}
          className="text-xs bg-slate-50 dark:bg-[#131C31] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-slate-700 dark:text-slate-200 outline-hidden"
        >
          <option value="Assignment">Assignment</option>
          <option value="Exam prep">Exam prep</option>
          <option value="Practical">Practical</option>
          <option value="Personal">Personal</option>
          <option value="Reminder">Reminder</option>
        </select>
        <button
          type="submit"
          className="bg-indigo-600 text-white text-xs font-semibold px-4 py-2 rounded-xl hover:bg-indigo-700 transition-colors shadow-xs cursor-pointer"
        >
          + Add
        </button>
      </form>

      {/* Two-Column Tasks Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Open Tasks */}
        <div className="bg-white/95 dark:bg-[#0F1626]/95 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800/90 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-900 dark:text-white text-base mb-4">Open</h3>
          {openTasks.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-500/40 bg-slate-50/75 dark:bg-[#131C31]/85 transition-colors"
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={t.completed}
                  onChange={() => onToggleTask(t.id)}
                  className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                />
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">{t.title}</p>
                  <p className="text-[11px] text-slate-400">{t.dueDateText}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded font-medium">
                  {t.category}
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteTask(t.id)}
                  className="text-slate-300 dark:text-slate-600 hover:text-rose-500 text-xs px-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Completed Tasks */}
        <div className="bg-white/95 dark:bg-[#0F1626]/95 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800/90 shadow-xs space-y-3">
          <h3 className="font-bold text-slate-900 dark:text-white text-base mb-4">Completed</h3>
          {completedTasks.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-[#131C31]/60 opacity-75"
            >
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={t.completed}
                  onChange={() => onToggleTask(t.id)}
                  className="rounded border-slate-300 dark:border-slate-600 text-indigo-600 w-4 h-4 cursor-pointer"
                />
                <p className="text-xs line-through text-slate-500 dark:text-slate-400">{t.title}</p>
              </div>
              <button
                type="button"
                onClick={() => onDeleteTask(t.id)}
                className="text-slate-300 dark:text-slate-600 hover:text-rose-500 text-xs px-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}