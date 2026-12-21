import { renameProject } from '@hf/model';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useProjectStore } from '../state/projectStore';

/** The project name in the header, editable in place (Enter or leaving the field commits). */
export function ProjectName() {
  const { t } = useTranslation();
  const name = useProjectStore((s) => s.history.present.name);
  const apply = useProjectStore((s) => s.apply);
  const [text, setText] = useState<string | null>(null);
  const commit = () => {
    if (text !== null) apply((p) => renameProject(p, text));
    setText(null);
  };
  return (
    <input
      className="w-56 min-w-0 truncate rounded border border-transparent px-1.5 py-0.5 text-sm text-muted hover:border-border focus:border-primary focus:text-slate-900"
      value={text ?? name}
      aria-label={t('app.projectName')}
      autoComplete="off"
      spellCheck={false}
      data-testid="project-name"
      onChange={(e) => setText(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur();
        if (e.key === 'Escape') setText(null);
      }}
    />
  );
}
