'use client';

import type { Lesson } from '@/content/lessons';
import { useDialog } from './useDialog';

export default function LessonCard({ lesson, onClose }: { lesson: Lesson; onClose: () => void }) {
  const dialogRef = useDialog<HTMLDivElement>(onClose);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-4" onClick={onClose}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="lesson-title"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg bg-white shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="border-b-[6px] border-grass bg-soil px-6 pb-4 pt-5 text-paper">
          <h2 id="lesson-title" className="font-pixel text-2xl font-bold">{lesson.title}</h2>
          <p className="mt-1 text-paper/75">New in this level: {lesson.idea.toLowerCase()}</p>
        </div>
        <div className="px-6 pb-6 pt-5">
          <div className="space-y-3 text-[17px] leading-relaxed">
            {lesson.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          </div>
          <div className="mt-5 rounded-md bg-note px-4 py-3">
            <p className="font-bold">Tips</p>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-[15px]">
              {lesson.tips.map((tip, index) => <li key={index}>{tip}</li>)}
            </ul>
          </div>
          <details className="mt-4 text-[15px]">
            <summary className="cursor-pointer font-bold text-jumper hover:text-jumper-dark">Show me the math</summary>
            <div className="mt-2 space-y-2 border-l-2 border-line pl-4 text-muted">
              {lesson.deeper.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
            </div>
          </details>
          <button onClick={onClose} className="btn-go mt-6 w-full" data-autofocus>
            Start training
          </button>
        </div>
      </div>
    </div>
  );
}
