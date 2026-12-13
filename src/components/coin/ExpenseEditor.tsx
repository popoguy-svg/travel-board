import { useState } from 'react';
import type { Currency, Expense, PaymentMethod, SplitMode } from '../../types';
import { useStore } from '../../store/store';
import {
  expenseBreakdown,
  formatMoney,
  PAYMENT_OPTIONS,
  toKrw,
  toTwd,
} from '../../store/coin';
import { Field, Modal } from '../ui';

type Draft = Omit<Expense, 'id' | 'createdAt'>;

export default function ExpenseEditor({
  title,
  initial,
  onClose,
  onSave,
}: {
  title: string;
  initial?: Partial<Expense>;
  onClose: () => void;
  onSave: (draft: Draft) => Promise<void> | void;
}) {
  const { state, coinSettings, addExpenseCategory } = useStore();
  const rate = coinSettings.krwPerTwd;

  const [itemTitle, setItemTitle] = useState(initial?.title ?? '');
  const [amountStr, setAmountStr] = useState(initial?.amount ? String(initial.amount) : '');
  const [currency, setCurrency] = useState<Currency>(initial?.currency ?? 'KRW');
  const [category, setCategory] = useState(
    initial?.category ?? coinSettings.categories[0] ?? '美食',
  );
  const [customCat, setCustomCat] = useState('');
  const [dayKey, setDayKey] = useState(initial?.dayKey ?? 'lv1');
  const [payment, setPayment] = useState<PaymentMethod>(initial?.payment ?? 'card');
  const [note, setNote] = useState(initial?.note ?? '');
  const [splitMode, setSplitMode] = useState<SplitMode>(initial?.splitMode ?? 'none');
  const [splitPeopleStr, setSplitPeopleStr] = useState(
    String(initial?.splitPeople && initial.splitPeople >= 2 ? initial.splitPeople : 2),
  );
  const [splitOwedStr, setSplitOwedStr] = useState(
    initial?.splitOwed !== undefined ? String(initial.splitOwed) : '',
  );
  const [splitWith, setSplitWith] = useState(initial?.splitWith ?? '');
  const [settled, setSettled] = useState(!!initial?.settled);
  const [saving, setSaving] = useState(false);

  const amountNum = Number(amountStr) || 0;
  const convertedPreview =
    currency === 'KRW'
      ? formatMoney(toTwd(amountNum, 'KRW', rate), 'TWD')
      : formatMoney(toKrw(amountNum, 'TWD', rate), 'KRW');

  const previewExpense: Expense = {
    id: 'preview',
    title: itemTitle,
    amount: amountNum,
    currency,
    category,
    dayKey,
    payment,
    note,
    splitMode,
    splitPeople: Math.max(2, Math.floor(Number(splitPeopleStr) || 2)),
    splitOwed: Math.max(0, Number(splitOwedStr) || 0),
    splitWith,
    settled,
    createdAt: 0,
  };
  const previewBreakdown = expenseBreakdown(previewExpense, rate);

  const canSave = itemTitle.trim().length > 0 && amountNum > 0 && !saving;

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const draft: Draft = {
        title: itemTitle.trim(),
        amount: amountNum,
        currency,
        category,
        dayKey,
        payment,
        note: note.trim(),
        splitMode,
        ...(splitMode === 'equal'
          ? { splitPeople: Math.max(2, Math.floor(Number(splitPeopleStr) || 2)) }
          : {}),
        ...(splitMode === 'custom'
          ? { splitOwed: Math.min(amountNum, Math.max(0, Number(splitOwedStr) || 0)) }
          : {}),
        ...(splitMode !== 'none' && splitWith.trim() ? { splitWith: splitWith.trim() } : {}),
        ...(splitMode !== 'none' ? { settled } : {}),
        ...(initial?.taskId ? { taskId: initial.taskId } : {}),
      };
      await onSave(draft);
      onClose();
    } catch (e) {
      alert(`儲存失敗：${(e as Error).message}`);
      setSaving(false);
    }
  };

  return (
    <Modal title={title} onClose={onClose}>
      <Field label="金額與幣別">
        <div className="row nowrap">
          <input
            className="input grow"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            autoFocus
            placeholder={currency === 'KRW' ? '例：15000' : '例：350'}
            value={amountStr}
            onChange={(e) => setAmountStr(e.target.value)}
          />
          <div className="seg">
            <button
              type="button"
              className={`seg-btn ${currency === 'KRW' ? 'on' : ''}`}
              onClick={() => setCurrency('KRW')}
            >
              KRW ₩
            </button>
            <button
              type="button"
              className={`seg-btn ${currency === 'TWD' ? 'on' : ''}`}
              onClick={() => setCurrency('TWD')}
            >
              TWD $
            </button>
          </div>
        </div>
        <div className="conv-hint">
          ≈ {convertedPreview}（匯率 1 TWD = {rate} KRW）
        </div>
      </Field>

      <Field label="項目名稱">
        <input
          className="input"
          placeholder="例：豬肉湯飯、機場巴士、伴手禮…"
          value={itemTitle}
          onChange={(e) => setItemTitle(e.target.value)}
        />
      </Field>

      <div className="row">
        <div className="grow">
          <Field label="分類">
            <select
              className="select"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {coinSettings.categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              {!coinSettings.categories.includes(category) && (
                <option value={category}>{category}</option>
              )}
            </select>
          </Field>
        </div>
        <div className="grow">
          <Field label="所屬天數">
            <select
              className="select"
              value={dayKey}
              onChange={(e) => setDayKey(e.target.value)}
            >
              <option value="pre">行前準備</option>
              {state.levels.map((l) => (
                <option key={l.id} value={l.id}>
                  LV.{String(l.day).padStart(2, '0')} · {l.date}
                </option>
              ))}
              <option value="other">其他</option>
            </select>
          </Field>
        </div>
      </div>

      <div className="row nowrap" style={{ marginBottom: 8 }}>
        <input
          className="input"
          placeholder="自訂新分類…"
          value={customCat}
          onChange={(e) => setCustomCat(e.target.value)}
        />
        <button
          type="button"
          className="btn sm"
          disabled={!customCat.trim()}
          onClick={async () => {
            const next = customCat.trim();
            await addExpenseCategory(next);
            setCategory(next);
            setCustomCat('');
          }}
        >
          ＋分類
        </button>
      </div>

      <Field label="付款方式">
        <div className="row" style={{ gap: 6 }}>
          {PAYMENT_OPTIONS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`chip ${payment === p.id ? 'on' : ''}`}
              onClick={() => setPayment(p.id)}
            >
              {p.icon} {p.label}
            </button>
          ))}
        </div>
      </Field>

      <div className="split-box">
        <div className="split-head">分攤 / 幫人代墊</div>
        <div className="seg" style={{ width: '100%', marginBottom: splitMode === 'none' ? 0 : 8 }}>
          <button
            type="button"
            className={`seg-btn ${splitMode === 'none' ? 'on' : ''}`}
            onClick={() => setSplitMode('none')}
          >
            純自付
          </button>
          <button
            type="button"
            className={`seg-btn ${splitMode === 'equal' ? 'on' : ''}`}
            onClick={() => setSplitMode('equal')}
          >
            多人平分
          </button>
          <button
            type="button"
            className={`seg-btn ${splitMode === 'custom' ? 'on' : ''}`}
            onClick={() => setSplitMode('custom')}
          >
            自訂代墊
          </button>
        </div>

        {splitMode === 'equal' && (
          <div className="row">
            <div style={{ width: 96 }}>
              <Field label="總人數">
                <input
                  className="input"
                  type="number"
                  min="2"
                  step="1"
                  value={splitPeopleStr}
                  onChange={(e) => setSplitPeopleStr(e.target.value)}
                />
              </Field>
            </div>
            <div className="grow">
              <Field label="代墊對象（選填）">
                <input
                  className="input"
                  placeholder="例：旅伴A"
                  value={splitWith}
                  onChange={(e) => setSplitWith(e.target.value)}
                />
              </Field>
            </div>
          </div>
        )}

        {splitMode === 'custom' && (
          <div className="row">
            <div style={{ width: 140 }}>
              <Field label={`幫人代墊 (${currency})`}>
                <input
                  className="input"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={splitOwedStr}
                  onChange={(e) => setSplitOwedStr(e.target.value)}
                />
              </Field>
            </div>
            <div className="grow">
              <Field label="代墊對象（選填）">
                <input
                  className="input"
                  placeholder="例：旅伴A"
                  value={splitWith}
                  onChange={(e) => setSplitWith(e.target.value)}
                />
              </Field>
            </div>
          </div>
        )}

        {splitMode !== 'none' && (
          <>
            <div className="conv-hint" style={{ marginBottom: 6 }}>
              個人實花 <b>{formatMoney(previewBreakdown.selfTwd, 'TWD')}</b> · 幫人代墊{' '}
              <b>{formatMoney(previewBreakdown.owedTwd, 'TWD')}</b>
            </div>
            <label className="row" style={{ gap: 6, fontSize: 13 }}>
              <input
                type="checkbox"
                checked={settled}
                onChange={(e) => setSettled(e.target.checked)}
              />
              <b>已結清（對方已還款）</b>
            </label>
          </>
        )}
      </div>

      <Field label="備註（選填）">
        <input
          className="input"
          placeholder="品項明細、刷卡匯率或退稅備註…"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </Field>

      <div className="row" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
        <button type="button" className="btn" onClick={onClose}>
          取消
        </button>
        <button type="button" className="btn pink" disabled={!canSave} onClick={handleSave}>
          {saving ? 'SAVING...' : 'SAVE'}
        </button>
      </div>
    </Modal>
  );
}
