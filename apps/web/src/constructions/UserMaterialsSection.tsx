import type { Material } from '@hf/materials-db';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { downloadText } from '../persistence/fileIO';
import { useCatalogueStore } from './catalogueStore';
import { parseUserMaterials, serializeUserMaterials } from './userMaterials';
import { i18n } from '../i18n/setup';
import { notify, useToastStore } from '../ui/toastStore';

/** Own products live outside the project's undo history; the toast offers the way back. */
function deleteUserMaterial(m: Material): void {
  const { removeUserMaterial, restoreUserMaterial } = useCatalogueStore.getState();
  removeUserMaterial(m.id);
  useToastStore.getState().show(i18n.t('userMaterial.deleted', { name: m.name_de }), {
    action: { label: i18n.t('edit.undo'), run: () => restoreUserMaterial(m) },
  });
}

async function importFile(file: File | undefined): Promise<void> {
  if (!file) return;
  const parsed = parseUserMaterials(await file.text());
  if (!parsed) return notify(i18n.t('userMaterial.importError'), 'error');
  useCatalogueStore.getState().importUserMaterials(parsed);
  notify(i18n.t('userMaterial.imported', { n: parsed.length }));
}

/** List of the user's own products with delete, export and import. */
export function UserMaterialsSection() {
  const { t } = useTranslation();
  const materials = useCatalogueStore((s) => s.userMaterials);
  const fileInput = useRef<HTMLInputElement>(null);
  return (
    <section className="mt-6 border-t border-slate-200 pt-4" data-testid="user-materials">
      <h3 className="mb-2 font-semibold">{t('userMaterial.title')}</h3>
      <ul className="mb-2">
        {materials.map((m) => (
          <li key={m.id} className="flex justify-between gap-2">
            <span className="min-w-0 break-words">{m.name_de}</span>
            <button
              type="button"
              className="text-xs text-red-700 hover:underline"
              onClick={() => deleteUserMaterial(m)}
            >
              {t('userMaterial.delete')}
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2 text-xs">
        <button
          type="button"
          className="rounded border px-2 py-1 disabled:opacity-40"
          disabled={materials.length === 0}
          onClick={() => downloadText(serializeUserMaterials(materials), 'eigene-produkte.json')}
        >
          {t('userMaterial.export')}
        </button>
        <button
          type="button"
          className="rounded border px-2 py-1"
          onClick={() => fileInput.current?.click()}
        >
          {t('userMaterial.import')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => void importFile(e.target.files?.[0])}
        />
      </div>
    </section>
  );
}
