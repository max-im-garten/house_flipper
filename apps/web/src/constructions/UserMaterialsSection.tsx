import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { downloadText } from '../persistence/fileIO';
import { useCatalogueStore } from './catalogueStore';
import { parseUserMaterials, serializeUserMaterials } from './userMaterials';

/** List of the user's own products with delete, export and import. */
export function UserMaterialsSection() {
  const { t } = useTranslation();
  const materials = useCatalogueStore((s) => s.userMaterials);
  const remove = useCatalogueStore((s) => s.removeUserMaterial);
  const importMaterials = useCatalogueStore((s) => s.importUserMaterials);
  const fileInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const onFile = async (file: File | undefined) => {
    if (!file) return;
    const parsed = parseUserMaterials(await file.text());
    if (!parsed) return setMessage(t('userMaterial.importError'));
    importMaterials(parsed);
    setMessage(t('userMaterial.imported', { n: parsed.length }));
  };
  return (
    <section className="mt-6 border-t border-slate-200 pt-4" data-testid="user-materials">
      <h3 className="mb-2 font-semibold">{t('userMaterial.title')}</h3>
      <ul className="mb-2">
        {materials.map((m) => (
          <li key={m.id} className="flex justify-between">
            <span>{m.name_de}</span>
            <button
              type="button"
              className="text-xs text-red-700 hover:underline"
              onClick={() => remove(m.id)}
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
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </div>
      {message && <p className="mt-1 text-xs text-slate-600">{message}</p>}
    </section>
  );
}
