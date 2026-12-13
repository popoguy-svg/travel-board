import { useState } from 'react';
import { useStore } from '../store/store';
import { Field, Modal } from './ui';

export function UnlockEditDialog({ onClose }: { onClose: () => void }) {
  const { unlockEdit, hasEditCode } = useStore();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    if (!code.trim()) return;
    setBusy(true);
    setErr('');
    const res = await unlockEdit(code);
    setBusy(false);
    if (res.ok) onClose();
    else setErr(res.reason ?? '解鎖失敗');
  };

  return (
    <Modal title="UNLOCK EDIT" onClose={onClose}>
      <p style={{ marginTop: 0, fontSize: 14 }}>
        {hasEditCode
          ? '輸入主辦人提供的「編輯密碼」即可新增、編輯或調整共用行程。'
          : '主辦人尚未設定編輯密碼，請先請主辦人登入並設定密碼。'}
      </p>
      <Field label="編輯密碼">
        <input
          className="input"
          type="password"
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
      </Field>
      {err && <div className="err-msg">{err}</div>}
      <div className="row" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
        <button className="btn" onClick={onClose}>取消</button>
        <button className="btn mint" disabled={busy || !code.trim() || !hasEditCode} onClick={submit}>
          {busy ? '驗證中…' : '▶ 解鎖'}
        </button>
      </div>
    </Modal>
  );
}

export function SetEditCodeDialog({ onClose }: { onClose: () => void }) {
  const { setEditCode, hasEditCode } = useStore();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    if (code.trim().length < 2) {
      setErr('密碼至少 2 個字元');
      return;
    }
    setBusy(true);
    setErr('');
    try {
      await setEditCode(code);
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={hasEditCode ? 'CHANGE CODE' : 'SET EDIT CODE'} onClose={onClose}>
      <p style={{ marginTop: 0, fontSize: 14 }}>
        {hasEditCode
          ? '更改密碼後，原本輸入過舊密碼的旅伴會自動回到唯讀模式，需重新輸入新密碼才能編輯。'
          : '設定一組「編輯密碼」給同行旅伴。未輸入密碼的人仍可看行程、勾選自己的進度與管理個人願望。'}
      </p>
      <Field label="新編輯密碼">
        <input
          className="input"
          autoFocus
          placeholder="例如：busan2026"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
      </Field>
      {err && <div className="err-msg">{err}</div>}
      <div className="row" style={{ justifyContent: 'flex-end', marginTop: 10 }}>
        <button className="btn" onClick={onClose}>取消</button>
        <button className="btn pink" disabled={busy || !code.trim()} onClick={submit}>
          {busy ? '儲存中…' : 'SAVE'}
        </button>
      </div>
    </Modal>
  );
}
