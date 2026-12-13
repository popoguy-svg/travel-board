import { useState } from 'react';
import type { Level } from '../../types';
import { formatMoney, type ExpenseSummary } from '../../store/coin';
import { WinCard } from '../ui';

export default function CoinStats({
  summary,
  levels,
}: {
  summary: ExpenseSummary;
  levels: Level[];
}) {
  const [open, setOpen] = useState(false);

  const dayRows = [
    { key: 'pre', label: '行前準備' },
    ...levels.map((l) => ({
      key: l.id,
      label: `LV.${String(l.day).padStart(2, '0')} ${l.date}`,
    })),
    { key: 'other', label: '其他' },
  ].filter((d) => summary.byDay[d.key]?.count);

  return (
    <WinCard
      title="STATS"
      sub="個人實花統計"
      color="blue"
      right={
        <button className="btn sm" onClick={() => setOpen((o) => !o)}>
          {open ? '▲ 收合' : '▼ 展開'}
        </button>
      }
    >
      {!open ? (
        <div className="toast-hint">
          {summary.byCategory.length === 0
            ? '尚無記帳資料，記一筆後可查看分類佔比與每日小計。'
            : `共 ${summary.byCategory.length} 個分類 · 最高花費「${summary.byCategory[0].category}」（${summary.byCategory[0].pct}%），點「展開」看圖表`}
        </div>
      ) : summary.byCategory.length === 0 ? (
        <div className="toast-hint">尚無消費紀錄。</div>
      ) : (
        <div className="stats-wrap">
          <div>
            <div className="stats-title">分類佔比（依個人實花）</div>
            {summary.byCategory.map((c) => (
              <div key={c.category} className="stat-row">
                <div className="stat-head">
                  <span>
                    <b>{c.category}</b> <small>（{c.count} 筆）</small>
                  </span>
                  <span>
                    {formatMoney(c.selfTwd, 'TWD')} · {c.pct}%
                  </span>
                </div>
                <div className="stat-bar">
                  <i style={{ width: `${c.pct}%` }} />
                </div>
              </div>
            ))}
          </div>

          <div>
            <div className="stats-title">每日花費小計</div>
            <div className="day-totals">
              {dayRows.map((d) => {
                const row = summary.byDay[d.key];
                return (
                  <div key={d.key} className="day-total-row">
                    <span>
                      <b>{d.label}</b> <small>（{row.count} 筆）</small>
                    </span>
                    <span>
                      <b>{formatMoney(row.selfTwd, 'TWD')}</b>{' '}
                      <small>/ {formatMoney(row.selfKrw, 'KRW')}</small>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </WinCard>
  );
}
