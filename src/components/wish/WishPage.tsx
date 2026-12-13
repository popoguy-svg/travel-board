import { useState } from 'react';
import type { Wish } from '../../types';
import { useStore } from '../../store/store';
import { mapUrl, scheduledDays, searchQuery } from '../../store/reducer';
import { Field, Modal, WinCard } from '../ui';

const doneLabel = (c: string) => (c === '購物' ? '已入手' : '已預約');

type Draft = Omit<Wish, 'id'>;

function WishEditor({ initial, title, onClose, onSave }: { initial: Draft; title: string; onClose: () => void; onSave: (d: Draft) => void }) {
  const { state, dispatch } = useStore();
  const [d, setD] = useState<Draft>(initial);
  const [custom, setCustom] = useState('');
  return (
    <Modal title={title} onClose={onClose}>
      <Field label="名稱">
        <input className="input" autoFocus value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
      </Field>
      <Field label="分類">
        <select className="select" value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })}>
          {state.categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </Field>
      <div className="row nowrap" style={{ marginBottom: 8 }}>
        <input className="input" placeholder="自訂新分類…" value={custom} onChange={(e) => setCustom(e.target.value)} />
        <button
          className="btn sm"
          disabled={!custom.trim()}
          onClick={() => {
            dispatch({ type: 'addCategory', name: custom });
            setD({ ...d, category: custom.trim() });
            setCustom('');
          }}
        >
          ＋分類
        </button>
      </div>
      <Field label="所屬區域">
        <input className="input" value={d.area} onChange={(e) => setD({ ...d, area: e.target.value })} />
      </Field>
      <Field label="建議關卡">
        <select
          className="select"
          value={d.suggestedLevel ?? ''}
          onChange={(e) => setD({ ...d, suggestedLevel: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">未指定</option>
          {state.levels.map((l) => (
            <option key={l.id} value={l.day}>LV.{String(l.day).padStart(2, '0')} {l.date}</option>
          ))}
        </select>
      </Field>
      <Field label="地圖搜尋關鍵字（留空用名稱）">
        <input className="input" value={d.mapQuery} onChange={(e) => setD({ ...d, mapQuery: e.target.value })} />
      </Field>
      <Field label="Naver 搜尋關鍵字（韓文更準）">
        <input className="input" value={d.ko ?? ''} onChange={(e) => setD({ ...d, ko: e.target.value })} />
      </Field>
      <Field label="備註">
        <textarea className="textarea" value={d.note} onChange={(e) => setD({ ...d, note: e.target.value })} />
      </Field>
      <label className="row" style={{ marginBottom: 10 }}>
        <input type="checkbox" checked={d.booked} onChange={(e) => setD({ ...d, booked: e.target.checked })} />
        <b>{doneLabel(d.category)}</b>
      </label>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn" onClick={onClose}>取消</button>
        <button className="btn pink" disabled={!d.name.trim()} onClick={() => onSave({ ...d, name: d.name.trim() })}>SAVE</button>
      </div>
    </Modal>
  );
}

function ScheduleDialog({ wish, onClose }: { wish: Wish; onClose: () => void }) {
  const { state, dispatch } = useStore();
  const [levelId, setLevelId] = useState(
    state.levels.find((l) => l.day === wish.suggestedLevel)?.id ?? state.levels[0].id,
  );
  const [time, setTime] = useState('');
  return (
    <Modal title="ADD TO LEVEL" onClose={onClose}>
      <p style={{ marginTop: 0 }}>將「<b>{wish.name}</b>」排入：</p>
      <Field label="關卡">
        <select className="select" value={levelId} onChange={(e) => setLevelId(e.target.value)}>
          {state.levels.map((l) => (
            <option key={l.id} value={l.id}>LV.{String(l.day).padStart(2, '0')} {l.date} {l.title}</option>
          ))}
        </select>
      </Field>
      <Field label="時間（可空白）">
        <input className="input" placeholder="例：15:00–16:30" value={time} onChange={(e) => setTime(e.target.value)} />
      </Field>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn" onClick={onClose}>取消</button>
        <button
          className="btn mint"
          onClick={() => {
            dispatch({ type: 'scheduleWish', wishId: wish.id, levelId, time });
            onClose();
          }}
        >
          ▶ 排入行程
        </button>
      </div>
    </Modal>
  );
}

export default function WishPage() {
  const { state, dispatch, canEdit } = useStore();
  const [filter, setFilter] = useState('全部');
  const [editing, setEditing] = useState<Wish | null>(null);
  const [adding, setAdding] = useState(false);
  const [scheduling, setScheduling] = useState<Wish | null>(null);
  const list = state.wishes.filter((w) => filter === '全部' || w.category === filter);
  const got = state.wishes.filter((w) => w.booked).length;

  return (
    <>
      <WinCard title="INVENTORY" sub="願望清單" color="blue" right={<span className="px" style={{ fontSize: 9 }}>★ {got}/{state.wishes.length}</span>}>
        <p style={{ margin: '0 0 10px', fontSize: 14 }}>想去、想吃、想買的先收進來，再一鍵排進某一天。</p>
        <div className="row" style={{ marginBottom: 10 }}>
          {['全部', ...state.categories].map((c) => (
            <button key={c} className={`chip ${filter === c ? 'on' : ''}`} onClick={() => setFilter(c)}>
              {c}
            </button>
          ))}
        </div>
        <button className="btn pink" onClick={() => setAdding(true)}>＋ 新增願望</button>
        {!canEdit && (
          <div className="hint-bar">
            🔒 唯讀模式：願望清單為個人資料可自由管理；若要「排入共用行程」，請點右上角「⋯ → 輸入編輯密碼」。
          </div>
        )}
      </WinCard>

      {list.length === 0 && (
        <div className="win">
          <div className="win-body empty">
            <div className="px">EMPTY BAG</div>
            <p>這個分類還沒有願望。</p>
          </div>
        </div>
      )}

      {list.map((w, i) => {
        const days = scheduledDays(state.levels, w.id);
        return (
          <div key={w.id} className={`polaroid ${i % 2 ? 'tilt-r' : ''}`} style={i % 2 ? { transform: 'rotate(0.9deg)' } : undefined} data-testid="wish">
            <div className="row" style={{ marginBottom: 4 }}>
              <span className="tag">{w.category}</span>
              {w.area && <span className="tag" style={{ background: 'var(--sky-light)' }}>{w.area}</span>}
              {w.suggestedLevel && <span className="px" style={{ fontSize: 8 }}>建議 LV.{String(w.suggestedLevel).padStart(2, '0')}</span>}
            </div>
            <div className="t-title" style={{ fontWeight: 900, fontSize: 17, textDecoration: w.booked ? 'line-through' : 'none' }}>{w.name}</div>
            {w.note && <div className="t-note" style={{ fontSize: 13, color: '#555' }}>{w.note}</div>}
            {days.length > 0 && (
              <div className="row" style={{ marginTop: 6 }}>
                {days.map((d) => (
                  <span key={d} className="tag" style={{ background: 'var(--mint)' }}>已排入 LV.{String(d).padStart(2, '0')}</span>
                ))}
              </div>
            )}
            <div className="actions">
              <label className="btn sm" style={{ display: 'inline-flex', gap: 4, alignItems: 'center', background: w.booked ? 'var(--mint)' : '#fff' }}>
                <input type="checkbox" checked={w.booked} onChange={() => dispatch({ type: 'updateWish', id: w.id, patch: { booked: !w.booked } })} />
                {doneLabel(w.category)}
              </label>
              <a className="btn sm sky" href={mapUrl(searchQuery(w))} target="_blank" rel="noreferrer">🗺 NAVER</a>
              <button
                className="btn sm mint"
                disabled={!canEdit}
                title={canEdit ? '排入某天行程' : '需輸入編輯密碼才能排入行程'}
                onClick={() => setScheduling(w)}
              >
                ▶ 排入行程
              </button>
              <button className="btn sm yellow" onClick={() => setEditing(w)}>✎</button>
              <button className="btn sm danger" onClick={() => confirm(`刪除「${w.name}」？`) && dispatch({ type: 'deleteWish', id: w.id })}>🗑</button>
            </div>
          </div>
        );
      })}

      {adding && (
        <WishEditor
          title="NEW ITEM"
          initial={{ name: '', category: filter === '全部' ? state.categories[0] : filter, area: '', suggestedLevel: null, note: '', booked: false, mapQuery: '' }}
          onClose={() => setAdding(false)}
          onSave={(wish) => {
            dispatch({ type: 'addWish', wish: { ...wish, mapQuery: wish.mapQuery || wish.name } });
            setAdding(false);
          }}
        />
      )}
      {editing && (
        <WishEditor
          title="EDIT ITEM"
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(patch) => {
            dispatch({ type: 'updateWish', id: editing.id, patch });
            setEditing(null);
          }}
        />
      )}
      {scheduling && <ScheduleDialog wish={scheduling} onClose={() => setScheduling(null)} />}
    </>
  );
}
