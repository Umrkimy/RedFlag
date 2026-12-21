"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ErrorText } from "@/components/error-text";
import type { Schemas } from "@/lib/api/client";

export type QuizAnswers = Schemas["TestAnswers"]["answers"];

type QuizFormProps = {
  questions: Schemas["QuestionOut"][];
  onSubmit: (answers: QuizAnswers) => void;
  submitting?: boolean;
  error?: string | null;
  submitLabel?: string;
};

export function QuizForm({
  questions,
  onSubmit,
  submitting = false,
  error,
  submitLabel = "Submit answers",
}: QuizFormProps) {
  const groupName = useId();
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const legend = useRef<HTMLLegendElement>(null);
  const focusNextQuestion = useRef(false);
  const question = questions[index];
  const canSubmit = questions.length > 0 && questions.every(({ id }) => Boolean(answers[id]));
  const isLast = index === questions.length - 1;

  useEffect(() => {
    if (focusNextQuestion.current) {
      legend.current?.focus();
      focusNextQuestion.current = false;
    }
  }, [index]);

  function moveTo(nextIndex: number) {
    focusNextQuestion.current = true;
    setIndex(nextIndex);
  }

  if (!question) return <ErrorText>No questions are available.</ErrorText>;

  return (
    <Card className="mt-5">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (submitting) return;
          if (!isLast && answers[question.id]) moveTo(index + 1);
          if (isLast && canSubmit) onSubmit(answers);
        }}
        className="space-y-5"
      >
        <p role="status" className="font-mono text-sm text-muted">
          <span className="sr-only">Question </span>{index + 1} / {questions.length}
        </p>
        <fieldset disabled={submitting}>
          <legend ref={legend} tabIndex={-1} className="mb-4 text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red">{question.text}</legend>
          <div className="space-y-2">
            {question.options.map((option) => (
              <label
                key={option.id}
                className="flex min-h-11 cursor-pointer items-start gap-3 rounded-md border border-line p-3 has-checked:border-red has-checked:bg-red-soft"
              >
                <input
                  className="mt-1 size-4 shrink-0 accent-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red"
                  type="radio"
                  name={groupName}
                  checked={answers[question.id] === option.id}
                  onChange={() => setAnswers((previous) => ({ ...previous, [question.id]: option.id }))}
                />
                <span>{option.text}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <ErrorText>{error}</ErrorText>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="secondary" disabled={index === 0 || submitting} onClick={() => moveTo(index - 1)}>
            Back
          </Button>
          <Button type="submit" loading={submitting} disabled={isLast ? !canSubmit : !answers[question.id]}>
            {isLast ? (submitting ? "Submitting…" : submitLabel) : "Next"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
