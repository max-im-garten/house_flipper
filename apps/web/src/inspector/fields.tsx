import { formatNumber } from '../format/numbers';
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
      <span className="mb-1 block text-xs text-muted">{label}</span>
      {children}
    </label>
  );
}

export function ReadOnly({
  label,
  value,
  testId,
}: {
  readonly label: ReactNode;
  readonly value: string;
  readonly testId?: string;
}) {
  return (
    <div className="mb-2 flex justify-between">
      <span className="text-muted">{label}</span>
      <span className="text-right font-medium tabular-nums" data-testid={testId}>
        {value}
      </span>
    </div>
  );
}

export const inputClass = 'w-full rounded border border-border px-2 py-1 focus:border-primary';

/**
 * A text/number input that edits locally and commits on blur or Enter (one undo step per edit).
 * Re-mount it with a `key` when the edited entity changes.
 */
export function CommitInput(props: {
  readonly value: string;
  readonly onCommit: (value: string) => void;
  readonly inputMode?: 'decimal' | 'text';
  readonly placeholder?: string;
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
      autoComplete="off"
      spellCheck={false}
      placeholder={props.placeholder}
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

const toCm = (m: number) => formatNumber(m * 100, 0, 2, false);

/** A length field edited in centimetres; commits metres. Empty or invalid input snaps back. */
export function CmField(props: {
  readonly label: string;
  readonly value_m: number;
  readonly onCommit: (m: number) => void;
  readonly allowZero?: boolean;
  readonly testId?: string;
}) {
  return (
    <Field label={props.label}>
      <CommitInput
        key={props.value_m}
        value={toCm(props.value_m)}
        inputMode="decimal"
        {...(props.testId ? { testId: props.testId } : {})}
        onCommit={(text) => {
          const n = Number(text.replace(',', '.'));
          if (!Number.isFinite(n) || n < 0 || (n === 0 && !props.allowZero)) return;
          props.onCommit(n / 100);
        }}
      />
    </Field>
  );
}

/** An angle field in degrees within [min, max]. */
export function DegreeField(props: {
  readonly label: string;
  readonly value_deg: number;
  readonly min: number;
  readonly max: number;
  readonly onCommit: (deg: number) => void;
}) {
  return (
    <Field label={props.label}>
      <CommitInput
        key={props.value_deg}
        value={String(props.value_deg).replace('.', ',')}
        inputMode="decimal"
        onCommit={(text) => {
          const n = Number(text.replace(',', '.'));
          if (Number.isFinite(n) && n >= props.min && n <= props.max) props.onCommit(n);
        }}
      />
    </Field>
  );
}
