import { useState } from 'react';
import type { BagType, PrepStage, ReadyItem, ReadyKind } from '../../types';
import { BAG_OPTIONS, PREP_STAGE_OPTIONS } from '../../store/ready';
import { useStore } from '../../store/store';
import { Field, Modal } from '../ui';

interface ReadyItemEditorProps {
  kind: ReadyKind;
  initial?: ReadyItem | null;
  defaultCategory?: string;
  onClose: () => void;
}

export default function ReadyItemEditor({
  kind,
  initial,
  defaultCategory,
  onClose,
}: ReadyItemEditorProps) {
  const { ready, addReadyItem, updateReadyItem, deleteReadyItem, addReadyCategory } = useStore();
  const categories = kind === 'prep' ? ready.prepCategories : ready.packCategories;
  const fallbackCat = defaultCategory && categories.includes(defaultCategory) ? defaultCategory : categories[0] ?? '其他';

  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState(initial?.category ?? fallbackCat);
  const [customCat, setCustomCat] = useState('');
  const [note, setNote] = useState(initial?.note ?? '');
  const [stage, setStage] = useState<PrepStage>(initial?.stage ?? 'before');
  const [important, setImportant] = useState(!!initial?.important);
  const [qtyStr, setQtyStr] = useState(initial?.qty && initial.qty > 1 ? String(initial.qty) : '1');
  const [bag, setBag] = useState<BagType>(initial?.bag ?? 'carry');
  const [saving, setSaving] = useState(false);

  const handleAddCat = async () => {
    const trimmed = customCat.trim();
    if (!trimmed) return;
    await addReadyCategory(kind, trimmed);
    setCategory(trimmed);
    setCustomCat('');
  };

  const handleSave = async () => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    setSaving(true);
    try {
      const parsedQty = Math.max(1, Math.floor(Number(qtyStr) || 1));
      const payload =
        kind === 'prep'
          ? {
              kind,
              title: cleanTitle,
              category,
              note: note.trim(),
              done: initial?.done ?? false,
              stage,
              important,
            }
          : {
              kind,
              title: cleanTitle,
              category,
              note: note.trim(),
              done: initial?.done ?? false,
              qty: parsedQty > 1 ? parsedQty : undefined,
              bag,
            };

      if (initial) {
        await updateReadyItem(initial.id, payload);
      } else {
        await addReadyItem(payload);
      }
      onClose();
    } catch (e) {
      alert(`儲存失敗：${(e as Error).message}`);
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initial) return;
    if (!confirm(`確定刪除「${initial.title}」？`)) return;
    setSaving(true);
    try {
      await deleteReadyItem(initial.id);
      onClose();
    } catch (e) {
      alert(`刪除失敗：${(e as Error).message}`);
      setSaving(false);
    }
  };

  return (
    <Modal
      title={initial ? (kind === 'prep' ? 'EDIT PREP' : 'EDIT PACK') : kind === 'prep' ? 'NEW PREP' : 'NEW PACK'}
      onClose={onClose}
    >
      <Field label="項目名稱">
        <input
          className="input"
          autoFocus
          placeholder={kind === 'prep' ? '例：確認線上報到' : '例：韓國圓頭轉接頭'}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </Field>

      <Field label="分類">
        <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </Field>

      <div className="row nowrap" style={{ marginBottom: 10 }}>
        <input
          className="input"
          placeholder="新增自訂分類…"
          value={customCat}
          onChange={(e) => setCustomCat(e.target.value)}
        />
        <button
          type="button"
          className="btn sm"
          disabled={!customCat.trim()}
          onClick={handleAddCat}
        >
          ＋分類
        </button>
      </div>

      {kind === 'prep' ? (
        <>
          <Field label="時程階段">
            <select
              className="select"
              value={stage}
              onChange={(e) => setStage(e.target.value as PrepStage)}
            >
              {PREP_STAGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Field>
          <label className="row" style={{ marginBottom: 10, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={important}
              onChange={(e) => setImportant(e.target.checked)}
            />
            <b>★ 標記為必做重要事項</b>
          </label>
        </>
      ) : (
        <div className="row" style={{ marginBottom: 8 }}>
          <div style={{ flex: '1 1 110px' }}>
            <Field label="數量">
              <input
                className="input"
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                value={qtyStr}
                onChange={(e) => setQtyStr(e.target.value)}
              />
            </Field>
          </div>
          <div style={{ flex: '2 1 160px' }}>
            <Field label="放置方式">
              <select
                className="select"
                value={bag}
                onChange={(e) => setBag(e.target.value as BagType)}
              >
                {BAG_OPTIONS.map((opt) => (
                  <option key={opt.id || 'none'} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </div>
      )}

      <Field label="備註（選填）">
        <textarea
          className="textarea"
          placeholder="注意事項、數量說明或預約提醒…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>

      <div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}>
        {initial ? (
          <button
            type="button"
            className="btn sm danger"
            disabled={saving}
            onClick={handleDelete}
          >
            🗑 刪除
          </button>
        ) : (
          <span />
        )}
        <div className="row">
          <button type="button" className="btn" onClick={onClose}>
            取消
          </button>
          <button
            type="button"
            className="btn pink"
            disabled={!title.trim() || saving}
            onClick={handleSave}
          >
            {saving ? 'SAVING...' : 'SAVE'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
