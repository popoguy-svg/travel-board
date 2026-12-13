import { useState } from 'react';
import type { Task } from '../../types';
import { useStore } from '../../store/store';
import { Field, Modal } from '../ui';

type Draft = Omit<Task, 'id' | 'done'>;

export default function TaskEditor({
  initial,
  title,
  onClose,
  onSave,
}: {
  initial: Draft;
  title: string;
  onClose: () => void;
  onSave: (d: Draft) => void;
}) {
  const { state } = useStore();
  const [d, setD] = useState<Draft>(initial);
  const tags = Array.from(new Set(['交通', '住宿', ...state.categories, d.tag].filter(Boolean)));
  return (
    <Modal title={title} onClose={onClose}>
      <Field label="時間（例：09:30–10:30）">
        <input className="input" value={d.time} onChange={(e) => setD({ ...d, time: e.target.value })} />
      </Field>
      <Field label="標題">
        <input className="input" autoFocus value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
      </Field>
      <Field label="地點">
        <input className="input" value={d.place} onChange={(e) => setD({ ...d, place: e.target.value })} />
      </Field>
      <Field label="Naver 搜尋關鍵字（韓文更準，留空則用地點）">
        <input className="input" value={d.ko ?? ''} onChange={(e) => setD({ ...d, ko: e.target.value })} />
      </Field>
      <Field label="備註">
        <textarea className="textarea" value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} />
      </Field>
      <Field label="分類標籤">
        <input className="input" list="tag-list" value={d.tag} onChange={(e) => setD({ ...d, tag: e.target.value })} />
        <datalist id="tag-list">
          {tags.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
      </Field>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn" onClick={onClose}>取消</button>
        <button className="btn pink" disabled={!d.title.trim()} onClick={() => onSave({ ...d, title: d.title.trim() })}>
          SAVE
        </button>
      </div>
    </Modal>
  );
}
