import { useMemo, useState } from 'react';
import type { Expense } from '../../types';
import { useStore } from '../../store/store';
import {
  expenseBreakdown,
  expensesToCsv,
  formatMoney,
  PAYMENT_OPTIONS,
  paymentLabel,
  safeRate,
  summarizeExpenses,
} from '../../store/coin';
import { Field, Modal, WinCard } from '../ui';
import CoinStats from './CoinStats';
import ExpenseEditor from './ExpenseEditor';

function CoinSettingsModal({ onClose }: { onClose: () => void }) {
  const { coinSettings, updateCoinSettings } = useStore();
  const [rateStr, setRateStr] = useState(String(coinSettings.krwPerTwd));
  const [budgetStr, setBudgetStr] = useState(
    coinSettings.budgetTwd ? String(coinSettings.budgetTwd) : '',
  );
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const rate = safeRate(Number(rateStr));
    const budgetRaw = budgetStr.trim() ? Number(budgetStr) : null;
    const budgetTwd = budgetRaw && budgetRaw > 0 ? Math.round(budgetRaw) : null;
    setSaving(true);
    try {
      await updateCoinSettings({ krwPerTwd: rate, budgetTwd });
      onClose();
    } catch (e) {
      alert(`儲存設定失敗：${(e as Error).message}`);
      setSaving(false);
    }
  };

  return (
    <Modal title="COIN SETTINGS" onClose={onClose}>
      <Field label="匯率設定（1 TWD = ? KRW）">
        <input
          className="input"
          type="number"
          inputMode="decimal"
          min="1"
          step="any"
          value={rateStr}
          onChange={(e) => setRateStr(e.target.value)}
        />
      </Field>
      <Field label="個人總預算上限（TWD，留空不顯示血條）">
        <input
          className="input"
          type="number"
          inputMode="numeric"
          min="0"
          step="100"
          placeholder="例：35000"
          value={budgetStr}
          onChange={(e) => setBudgetStr(e.target.value)}
        />
      </Field>
      <div className="hint-bar">
        💡 含代墊消費會以「個人實花（扣掉代墊份額）」計算預算血條；未結清代墊會另列於看板。
      </div>
      <div className="row" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
        <button type="button" className="btn" onClick={onClose}>
          取消
        </button>
        <button type="button" className="btn pink" disabled={saving} onClick={handleSave}>
          {saving ? 'SAVING...' : 'SAVE'}
        </button>
      </div>
    </Modal>
  );
}

export default function CoinPage() {
  const {
    state,
    expenses,
    coinSettings,
    addExpense,
    updateExpense,
    deleteExpense,
    toggleExpenseSettled,
  } = useStore();

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [dayFilter, setDayFilter] = useState<string>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [payFilter, setPayFilter] = useState<string>('all');
  const [onlyUnsettled, setOnlyUnsettled] = useState(false);

  const rate = coinSettings.krwPerTwd;

  const dayLabelMap = useMemo(() => {
    const map: Record<string, string> = { pre: '行前', other: '其他' };
    for (const l of state.levels) {
      map[l.id] = `LV.${String(l.day).padStart(2, '0')}`;
    }
    return map;
  }, [state.levels]);

  const summary = useMemo(() => summarizeExpenses(expenses, rate), [expenses, rate]);

  const filtered = useMemo(
    () =>
      expenses.filter((exp) => {
        if (dayFilter !== 'all' && exp.dayKey !== dayFilter) return false;
        if (catFilter !== 'all' && exp.category !== catFilter) return false;
        if (payFilter !== 'all' && exp.payment !== payFilter) return false;
        if (onlyUnsettled) {
          const b = expenseBreakdown(exp, rate);
          if (!b.hasSplit || exp.settled) return false;
        }
        return true;
      }),
    [expenses, dayFilter, catFilter, payFilter, onlyUnsettled, rate],
  );

  const budget = coinSettings.budgetTwd;
  const budgetPct = budget && budget > 0 ? Math.round((summary.selfTwd / budget) * 100) : 0;
  const budgetStatus =
    budgetPct > 100 ? 'over' : budgetPct >= 80 ? 'warn' : 'ok';

  const exportCsv = () => {
    const csv = expensesToCsv(expenses, rate, dayLabelMap);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `busan-coin-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <>
      <WinCard
        title="COIN BANK"
        sub="個人記帳"
        right={
          <button className="btn sm pink" onClick={() => setAdding(true)}>
            ＋ 記一筆
          </button>
        }
      >
        <div className="coin-hero">
          <div className="coin-hero-label">個人實花總計（扣掉代墊）</div>
          <div className="coin-hero-main">{formatMoney(summary.selfTwd, 'TWD')}</div>
          <div className="coin-hero-sub">≈ {formatMoney(summary.selfKrw, 'KRW')}</div>
        </div>

        <div className="coin-kpis">
          <div className="coin-kpi">
            <small>實際掏出總額</small>
            <b>{formatMoney(summary.totalTwd, 'TWD')}</b>
            <span>{formatMoney(summary.totalKrw, 'KRW')}</span>
          </div>
          <button
            type="button"
            className={`coin-kpi owed ${summary.unsettledCount > 0 ? 'has-owed' : ''} ${onlyUnsettled ? 'active' : ''}`}
            onClick={() => setOnlyUnsettled((v) => !v)}
            title="點擊篩選未結清代墊項目"
          >
            <small>待收回代墊</small>
            <b>{formatMoney(summary.unsettledOwedTwd, 'TWD')}</b>
            <span>
              {summary.unsettledCount > 0
                ? `${summary.unsettledCount} 筆未結清（點此篩選）`
                : '皆已結清'}
            </span>
          </button>
        </div>

        {budget && budget > 0 && (
          <div style={{ marginTop: 12 }}>
            <div className="prog-label">
              <span>HP BUDGET ({budgetPct}%)</span>
              <span>
                {summary.selfTwd <= budget
                  ? `剩餘 ${formatMoney(budget - summary.selfTwd, 'TWD')}`
                  : `超支 ${formatMoney(summary.selfTwd - budget, 'TWD')}!`}
              </span>
            </div>
            <div className="prog">
              <i
                className={`budget-fill ${budgetStatus}`}
                style={{ width: `${Math.min(100, budgetPct)}%` }}
              />
            </div>
            <div className="conv-hint" style={{ textAlign: 'right' }}>
              已花 {formatMoney(summary.selfTwd, 'TWD')} / 預算 {formatMoney(budget, 'TWD')}
            </div>
          </div>
        )}

        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn sm yellow" onClick={() => setSettingsOpen(true)}>
            ⚙ 匯率 1:{rate} / 預算
          </button>
          <button className="btn sm mint" disabled={expenses.length === 0} onClick={exportCsv}>
            ⬇ 匯出 CSV
          </button>
          <span className="grow" />
          <span className="toast-hint">共 {expenses.length} 筆</span>
        </div>
      </WinCard>

      <CoinStats summary={summary} levels={state.levels} />

      <div className="row" style={{ marginBottom: 8, gap: 6 }}>
        {[
          { id: 'all', label: '全部' },
          { id: 'pre', label: '行前' },
          ...state.levels.map((l) => ({
            id: l.id,
            label: `LV.${String(l.day).padStart(2, '0')}`,
          })),
          { id: 'other', label: '其他' },
        ].map((d) => (
          <button
            key={d.id}
            className={`chip ${dayFilter === d.id ? 'on' : ''}`}
            onClick={() => setDayFilter(d.id)}
          >
            {d.label}
          </button>
        ))}
      </div>

      <div className="row" style={{ marginBottom: 14, gap: 6 }}>
        <select
          className="select"
          style={{ width: 'auto', flex: 1, minWidth: 110 }}
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
        >
          <option value="all">全部分類</option>
          {coinSettings.categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          className="select"
          style={{ width: 'auto', flex: 1, minWidth: 120 }}
          value={payFilter}
          onChange={(e) => setPayFilter(e.target.value)}
        >
          <option value="all">全部付款方式</option>
          {PAYMENT_OPTIONS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.icon} {p.label}
            </option>
          ))}
        </select>
        <button
          className={`chip ${onlyUnsettled ? 'on' : ''}`}
          onClick={() => setOnlyUnsettled((v) => !v)}
        >
          未結清{summary.unsettledCount > 0 ? ` (${summary.unsettledCount})` : ''}
        </button>
      </div>

      {filtered.length === 0 ? (
        <WinCard title="EMPTY" color="pink">
          <div className="empty">
            <div className="px">NO COIN LOG</div>
            <p>
              {expenses.length === 0
                ? '還沒有記帳紀錄，點上方「＋ 記一筆」或從 LEVEL 任務卡點 🪙 快速記帳！'
                : '沒有符合目前篩選條件的消費紀錄。'}
            </p>
          </div>
        </WinCard>
      ) : (
        filtered.map((exp) => {
          const b = expenseBreakdown(exp, rate);
          const altText =
            exp.currency === 'KRW'
              ? formatMoney(b.totalTwd, 'TWD')
              : formatMoney(b.totalKrw, 'KRW');

          return (
            <div key={exp.id} className="exp-card">
              <div className="row nowrap" style={{ alignItems: 'flex-start' }}>
                <div className="grow">
                  <div className="row" style={{ gap: 5, marginBottom: 4 }}>
                    <span className="t-time">{dayLabelMap[exp.dayKey] ?? exp.dayKey}</span>
                    <span className="tag">{exp.category}</span>
                    <span className="tag" style={{ background: 'var(--sky-light)' }}>
                      {paymentLabel(exp.payment)}
                    </span>
                  </div>
                  <div className="t-title">{exp.title}</div>
                  {exp.note && <div className="t-note">{exp.note}</div>}
                </div>
                <div className="exp-amt">
                  <b>{formatMoney(exp.amount, exp.currency)}</b>
                  <small>≈ {altText}</small>
                </div>
              </div>

              {b.hasSplit && (
                <div className={`exp-split ${exp.settled ? 'settled' : ''}`}>
                  <div className="grow">
                    <div>
                      <b>
                        {exp.splitMode === 'equal'
                          ? `平分 ${Math.max(2, exp.splitPeople ?? 2)} 人`
                          : '自訂代墊'}
                      </b>
                      {exp.splitWith ? ` · 對象：${exp.splitWith}` : ''}
                    </div>
                    <small>
                      實花 {formatMoney(b.selfTwd, 'TWD')} · 代墊 {formatMoney(b.owedTwd, 'TWD')}
                    </small>
                  </div>
                  <button
                    className={`btn sm ${exp.settled ? 'mint' : 'yellow'}`}
                    onClick={() => toggleExpenseSettled(exp.id)}
                  >
                    {exp.settled ? '✓ 已結清' : '⏳ 標記結清'}
                  </button>
                </div>
              )}

              <div className="actions">
                <button className="btn sm yellow" onClick={() => setEditing(exp)}>
                  ✎ 編輯
                </button>
                <button
                  className="btn sm danger"
                  onClick={() => {
                    if (confirm(`刪除記帳「${exp.title}」？`)) {
                      deleteExpense(exp.id).catch((e) =>
                        alert(`刪除失敗：${(e as Error).message}`),
                      );
                    }
                  }}
                >
                  🗑
                </button>
              </div>
            </div>
          );
        })
      )}

      {adding && (
        <ExpenseEditor
          title="NEW COIN"
          onClose={() => setAdding(false)}
          onSave={addExpense}
        />
      )}

      {editing && (
        <ExpenseEditor
          title="EDIT COIN"
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(draft) => updateExpense(editing.id, draft)}
        />
      )}

      {settingsOpen && <CoinSettingsModal onClose={() => setSettingsOpen(false)} />}
    </>
  );
}
