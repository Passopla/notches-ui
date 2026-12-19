'use client';

import * as React from 'react';
import { ArrowRight, Check, X } from 'lucide-react';

import { cn } from '@/lib/utils';
import { NotchButton } from '@/registry/notch/ui/notch-button';
import { NotchDock, NotchTile, NotchTileContent } from '@/registry/notch/ui/notch-tile';

export interface Question {
  topic: string;
  text: string;
  options: string[];
  /** Index of the right option. */
  answer: number;
  why: string;
}

const sample: Question[] = [
  {
    topic: 'Colour',
    text: 'Which change makes small text easier to read on a dark panel?',
    options: ['A thinner font weight', 'More contrast with the panel', 'Tighter letter spacing'],
    answer: 1,
    why: 'Contrast does the most work. WCAG asks for at least 4.5 to 1 at body size.',
  },
  {
    topic: 'Layout',
    text: 'What does a notch in this card follow?',
    options: ['The size of the control in it', 'A fixed 48 pixel grid', 'The width of the page'],
    answer: 0,
    why: 'The bite is measured from the control, so a longer label gets a longer bite.',
  },
];

export function QuestionCard({ questions = sample, className }: { questions?: Question[]; className?: string }) {
  const [index, setIndex] = React.useState(0);
  const [picked, setPicked] = React.useState<number | null>(null);
  const [score, setScore] = React.useState(0);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const done = index === questions.length;
  const question = questions[index];

  const go = (to: number) => {
    setIndex(to);
    setPicked(null);
    if (to === 0) setScore(0);
    heading.current?.focus();
  };

  return (
    <NotchTile className={cn('w-full max-w-xl', className)}>
      <NotchTileContent className="px-6 pt-20 pb-20 sm:px-8">
        <h2 ref={heading} tabIndex={-1} className="text-2xl leading-tight font-bold tracking-tight text-balance outline-none">
          {done ? `You got ${score} of ${questions.length}` : question.text}
        </h2>
        {!done && (
          <ul className="mt-6 grid gap-2">
            {question.options.map((option, i) => {
              const right = picked !== null && i === question.answer;
              const wrong = picked === i && i !== question.answer;
              return (
                <li key={option}>
                  <button
                    type="button"
                    disabled={picked !== null}
                    onClick={() => { setPicked(i); if (i === question.answer) setScore(score + 1); }}
                    className={cn(
                      'flex min-h-13 w-full cursor-pointer items-center justify-between gap-4 rounded-full border-2 border-current/15 px-5 py-2 text-left font-medium transition-colors outline-none hover:border-current/50 focus-visible:border-current disabled:cursor-default disabled:hover:border-current/15',
                      right && 'border-transparent bg-notch-accent text-notch-accent-foreground disabled:hover:border-transparent',
                      wrong && 'border-current/60 disabled:hover:border-current/60',
                    )}
                  >
                    {option}
                    {right && <Check aria-label="Correct" className="size-5 shrink-0" />}
                    {wrong && <X aria-label="Your answer, not correct" className="size-5 shrink-0" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
        <p aria-live="polite" className="mt-5 min-h-12 max-w-[48ch] text-sm leading-relaxed opacity-75">
          {!done && picked !== null && question.why}
        </p>
      </NotchTileContent>

      <NotchDock placement="top-left">
        <span className="inline-flex h-11 items-center rounded-(--notch-control-radius) bg-notch-control px-5 font-mono text-xs font-bold text-notch-control-foreground tabular-nums">
          {done ? 'Done' : `${index + 1} / ${questions.length}`}
        </span>
      </NotchDock>
      {!done && (
        <NotchDock placement="top-right">
          <span className="inline-flex h-11 items-center rounded-(--notch-control-radius) bg-notch-control px-5 font-mono text-[11px] font-bold tracking-[0.14em] text-notch-control-foreground uppercase">
            {question.topic}
          </span>
        </NotchDock>
      )}
      <NotchDock placement="bottom-right">
        <NotchButton disabled={!done && picked === null} onClick={() => go(done ? 0 : index + 1)}>
          {done ? 'Start again' : 'Next'} <ArrowRight />
        </NotchButton>
      </NotchDock>
    </NotchTile>
  );
}
