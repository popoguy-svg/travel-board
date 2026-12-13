import { useState } from 'react';
import { useStore } from '../store/store';
import type { HistoryEntry } from '../types';
import { Modal } from './ui';

const fmtTime = (ts: number) => {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function HistoryDialog({ onClose }: { onClose: () => void }) {
  const { history, canEdit, undoHistory } = useStore();
  const [busyId, setBusyId] = useState<string | null>(null);

  const onUndo = async (entry: HistoryEntry) => {
    if (!confirm(`確定要復原「${entry.summary}」前的狀態嗎？（該天或總覽會回到該次修改前）`)) return;
    setBusyId(entry.id);
    try {
      await undoHistory(entry);
    } catch (e) {
      alert(`復原失敗：${(e as Error).message}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal title="HISTORY" onClose={onClose}>
      <p style={{ marginTop: 0, fontSize: 13, color: '#444' }}>
        最近 {history.length} 筆共用行程修改紀錄。點擊「↺ 復原」可退回該次修改前的內容。
      </p>
      {history.length === 0 && (
        <div className="empty">
          <div className="px">NO HISTORY</div>
          <p>目前還沒有修改紀錄。</p>
        </div>
      )}
      <div className="hist-list">
        {history.map((h) => (
          <div className="hist-item" key={h.id}>
            <div className="grow">
              <div className="hist-meta">
                <span>{fmtTime(h.ts)}</span> · <b>{h.name}</b>
              </div>
              <div style={{ fontSize: 14, fontWeight: 700 }}>{h.summary}</div>
            </div>
            {canEdit && (
              <button
                className="btn sm yellow"
                disabled={busyId === h.id}
                onClick={() => onUndo(h)}
              >
                {busyId === h.id ? '…' : '↺ 復原'}
              </button>
            )}
          </div>
        ))}
      </div>
    </Modal>
  );
}
