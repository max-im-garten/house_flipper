import { useState, type ReactNode } from 'react';

export function Field({
  label,
  children,
}: {
  readonly label: string;
  readonly children: ReactNode;
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-xs text-slate-500">{label}</span>
      {children}
    </label>
  );
}

export function ReadOnly({
  label,
  value,
  testId,
}: {
  readonly label: string;
  readonly value: string;
  readonly testId?: string;
}) {
  return (
    <div className="mb-2 flex justify-between">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium" data-testid={testId}>
        {value}
      </span>
    </div>
  );
}

export const inputClass =
  'w-full rounded border border-slate-300 px-2 py-1 focus:border-sky-500 focus:outline-none';

/**
 * A text/number input that edits locally and commits on blur or Enter (one undo step per edit).
 * Re-mount it with a `key` when the edited entity changes.
 */
export function CommitInput(props: {
  readonly value: string;
  readonly onCommit: (value: string) => void;
  readonly inputMode?: 'decimal' | 'text';
  readonly testId?: string;
}) {
  const [text, setText] = useState(props.value);
  const commit = () => {
    if (text !== props.value) props.onCommit(text);
  };
  return (
    <input
      className={inputClass}
      value={text}
      inputMode={props.inputMode ?? 'text'}
      data-testid={props.testId}
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') setText(props.value);
      }}
    />
  );
}
