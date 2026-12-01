'use client';

import type { Lesson } from '@/content/lessons';

export default function LessonCard({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lesson-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">New idea: {lesson.idea}</p>
        <h2 id="lesson-title" className="mt-1 text-2xl font-bold">{lesson.title}</h2>
        <div className="mt-4 space-y-3 text-slate-700">
          {lesson.body.map((p, i) => <p key={i}>{p}</p>)}
        </div>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-sm text-slate-600">
          {lesson.tips.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
        <details className="mt-4 rounded-lg bg-slate-50 p-3">
          <summary className="cursor-pointer font-semibold text-slate-800">Go deeper (the math)</summary>
          <div className="mt-2 space-y-2 text-sm text-slate-700">
            {lesson.deeper.map((p, i) => <p key={i}>{p}</p>)}
          </div>
        </details>
        <button
          onClick={onClose}
          className="mt-6 w-full rounded-lg bg-blue-600 py-2.5 font-semibold text-white hover:bg-blue-700"
          autoFocus
        >
          Let&apos;s train
        </button>
      </div>
    </div>
  );
}
