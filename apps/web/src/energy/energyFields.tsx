import type { ReactNode } from 'react';
import { CommitInput, Field, inputClass } from '../inspector/fields';
import { parseOptionalNumber, toInput } from './parseNumber';

/**
 * A number field that may be left empty: empty means "use the default", which is shown as the
 * placeholder. Invalid input snaps back.
 */
export function OptionalNumberField(props: {
  readonly label: string;
  readonly value: number | undefined;
  readonly placeholder?: string;
  readonly min: number;
  readonly max: number;
  readonly unit?: string;
  readonly testId?: string;
  readonly onCommit: (value: number | undefined) => void;
}) {
  return (
    <Field label={props.unit ? `${props.label} [${props.unit}]` : props.label}>
      <CommitInput
        key={String(props.value)}
        value={toInput(props.value)}
        inputMode="decimal"
        {...(props.placeholder === undefined ? {} : { placeholder: props.placeholder })}
        {...(props.testId === undefined ? {} : { testId: props.testId })}
        onCommit={(text) => {
          const parsed = parseOptionalNumber(text, props.min, props.max);
          if (parsed !== 'invalid') props.onCommit(parsed.value);
        }}
      />
    </Field>
  );
}

/** A select over a fixed list of keys with translated labels. */
export function SelectField<K extends string>(props: {
  readonly label: string;
  readonly value: K;
  readonly options: readonly K[];
  readonly optionLabel: (key: K) => string;
  readonly testId?: string;
  readonly onChange: (key: K) => void;
}) {
  return (
    <Field label={props.label}>
      <select
        className={inputClass}
        value={props.value}
        data-testid={props.testId}
        onChange={(e) => {
          const key = props.options.find((o) => o === e.target.value);
          if (key !== undefined) props.onChange(key);
        }}
      >
        {props.options.map((o) => (
          <option key={o} value={o}>
            {props.optionLabel(o)}
          </option>
        ))}
      </select>
    </Field>
  );
}

export function CheckboxField(props: {
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
}) {
  return (
    <label className="mb-2 flex items-center gap-2">
      <input
        type="checkbox"
        checked={props.checked}
        onChange={(e) => props.onChange(e.target.checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

/** A collapsible settings group. */
export function Section(props: {
  readonly title: string;
  readonly open?: boolean;
  readonly children: ReactNode;
}) {
  return (
    <details className="mb-3 border-t border-slate-200 pt-3" open={props.open}>
      <summary className="mb-2 cursor-pointer font-semibold">{props.title}</summary>
      {props.children}
    </details>
  );
}
