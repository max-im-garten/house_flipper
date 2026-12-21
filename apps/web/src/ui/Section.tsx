import type { ReactNode } from 'react';

const titleClass = 'font-semibold text-slate-900';

/**
 * A titled group in a side panel; optionally collapsible (native <details>, keyboard-friendly)
 * with a short status badge next to the title.
 */
export function Section(props: {
  readonly title: ReactNode;
  readonly children: ReactNode;
  readonly help?: ReactNode;
  readonly badge?: ReactNode;
  readonly collapsible?: boolean;
  readonly defaultOpen?: boolean;
  readonly testId?: string;
  /** Anchor for links that open and scroll to this section. */
  readonly id?: string;
}) {
  const head = (
    <>
      <span className={titleClass}>{props.title}</span>
      {props.badge && <span className="ml-2 text-xs font-normal text-muted">{props.badge}</span>}
    </>
  );
  const body = (
    <>
      {props.help && <p className="mb-2 text-xs text-muted">{props.help}</p>}
      {props.children}
    </>
  );
  if (props.collapsible)
    return (
      <details
        className="mt-4 border-t border-slate-200 pt-3"
        open={props.defaultOpen ?? true}
        data-testid={props.testId}
        id={props.id}
      >
        <summary className="mb-2 cursor-pointer">{head}</summary>
        {body}
      </details>
    );
  return (
    <section
      className="mt-4 border-t border-slate-200 pt-3 first:mt-0 first:border-0 first:pt-0"
      data-testid={props.testId}
      id={props.id}
    >
      <h3 className="mb-2">{head}</h3>
      {body}
    </section>
  );
}
