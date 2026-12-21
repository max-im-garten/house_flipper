import type { Tool } from '../state/projectStore';

/** 16 px line icons in plan-symbol style: what each tool draws, as it appears on the plan. */
const PATHS: Record<Tool, React.ReactNode> = {
  select: (
    <path d="M4 2.5v10l2.8-2.6 1.9 4.3 1.6-.7-1.9-4.2H12z" fill="currentColor" stroke="none" />
  ),
  wall: <rect x="1.5" y="6" width="13" height="4" fill="currentColor" stroke="none" />,
  room: (
    <>
      <rect x="2" y="2" width="12" height="12" />
      <path d="M2 5.5h12M2 10.5h12" strokeDasharray="1.5 1.5" opacity="0.5" />
    </>
  ),
  window: (
    <>
      <path d="M1 5.5h3v5H1zM12 5.5h3v5h-3z" fill="currentColor" stroke="none" />
      <path d="M4 6.5h8M4 9.5h8" strokeWidth="1" />
    </>
  ),
  door: (
    <>
      <path d="M1 12h3M12 12h3" strokeWidth="2.5" />
      <path d="M4 12V4" />
      <path d="M4 4a8 8 0 0 1 8 8" strokeDasharray="1.5 1.5" />
    </>
  ),
};

export function ToolIcon({ tool }: { readonly tool: Tool }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className="size-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      aria-hidden
    >
      {PATHS[tool]}
    </svg>
  );
}
