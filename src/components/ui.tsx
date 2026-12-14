import type { ReactNode } from 'react';

export function WinCard({
  title,
  sub,
  color = '',
  right,
  tilt = '',
  children,
}: {
  title: string;
  sub?: string;
  color?: '' | 'blue' | 'pink' | 'purple';
  right?: ReactNode;
  tilt?: '' | 'tilt-l' | 'tilt-r';
  children: ReactNode;
}) {
  return (
    <section className={`win ${tilt}`}>
      <div className={`win-bar ${color}`}>
        <span className="dots">
          <i />
          <i />
          <i />
        </span>
        <span>{title}</span>
        {sub && <span className="sub">{sub}</span>}
        <span className="grow" />
        {right}
      </div>
      <div className="win-body">{children}</div>
    </section>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <WinCard title={title} color="pink" right={<button className="btn sm" onClick={onClose}>✕</button>}>
          {children}
        </WinCard>
      </div>
    </div>
  );
}

export function ProgressBar({ label, done, total, pct }: { label: string; done: number; total: number; pct: number }) {
  return (
    <div>
      <div className="prog-label">
        <span>{label}</span>
        <span>
          {done}/{total} · {pct}%
        </span>
      </div>
      <div className="prog">
        <i style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}
