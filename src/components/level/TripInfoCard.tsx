import { useState } from 'react';
import type { TripInfo } from '../../types';
import { useStore } from '../../store/store';
import { Field, Modal, ProgressBar, WinCard } from '../ui';
import { tripProgress } from '../../store/reducer';

export default function TripInfoCard() {
  const { state, dispatch, canEdit } = useStore();
  const { trip } = state;
  const [editing, setEditing] = useState(false);
  const p = tripProgress(state.levels, state.done);

  return (
    <>
      <WinCard
        title="MISSION"
        sub="旅程總覽"
        color="blue"
        right={canEdit ? <button className="btn sm" onClick={() => setEditing(true)}>✎ 編輯</button> : undefined}
      >
        <h2 className="dot" style={{ margin: '0 0 2px', fontSize: 22 }}>{trip.title}</h2>
        <div style={{ fontSize: 13, marginBottom: 10 }}>📅 {trip.dateRange}</div>
        <ProgressBar label="TOTAL PROGRESS" {...p} />
        <details style={{ marginTop: 12 }}>
          <summary className="px" style={{ fontSize: 10, cursor: 'pointer' }}>▶ INFO 住宿・航班・交通</summary>
          <h4 style={{ margin: '10px 0 4px' }}>🏨 住宿安排</h4>
          {trip.hotels.map((h) => (
            <div className="hotel" key={h.id}>
              <b>{h.name}</b>
              <span>{h.dates}</span>
            </div>
          ))}
          <h4 style={{ margin: '10px 0 4px' }}>✈️ 航班參考</h4>
          <div style={{ fontSize: 14 }}>去程　{trip.flightOut}</div>
          <div style={{ fontSize: 14 }}>回程　{trip.flightBack}</div>
          <h4 style={{ margin: '10px 0 4px' }}>🚆 交通重點</h4>
          <ul className="info-list">
            {trip.transport.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </details>
      </WinCard>
      {editing && (
        <TripEditor
          trip={trip}
          onClose={() => setEditing(false)}
          onSave={(patch) => {
            dispatch({ type: 'updateTrip', patch });
            setEditing(false);
          }}
        />
      )}
    </>
  );
}

function TripEditor({ trip, onClose, onSave }: { trip: TripInfo; onClose: () => void; onSave: (p: TripInfo) => void }) {
  const [d, setD] = useState<TripInfo>(structuredClone(trip));
  const [transport, setTransport] = useState(trip.transport.join('\n'));
  return (
    <Modal title="EDIT MISSION" onClose={onClose}>
      <Field label="行程標題">
        <input className="input" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
      </Field>
      <Field label="日期">
        <input className="input" value={d.dateRange} onChange={(e) => setD({ ...d, dateRange: e.target.value })} />
      </Field>
      <b style={{ fontSize: 12 }}>住宿</b>
      {d.hotels.map((h, i) => (
        <div className="row nowrap" key={h.id} style={{ marginBottom: 6 }}>
          <input
            className="input"
            value={h.name}
            onChange={(e) => setD({ ...d, hotels: d.hotels.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
          />
          <input
            className="input"
            value={h.dates}
            onChange={(e) => setD({ ...d, hotels: d.hotels.map((x, j) => (j === i ? { ...x, dates: e.target.value } : x)) })}
          />
          <button className="btn sm danger" onClick={() => setD({ ...d, hotels: d.hotels.filter((_, j) => j !== i) })}>✕</button>
        </div>
      ))}
      <button
        className="btn sm"
        style={{ marginBottom: 10 }}
        onClick={() => setD({ ...d, hotels: [...d.hotels, { id: `h${Date.now()}`, name: '', dates: '' }] })}
      >
        ＋ 住宿
      </button>
      <Field label="去程航班">
        <textarea className="textarea" value={d.flightOut} onChange={(e) => setD({ ...d, flightOut: e.target.value })} />
      </Field>
      <Field label="回程航班">
        <textarea className="textarea" value={d.flightBack} onChange={(e) => setD({ ...d, flightBack: e.target.value })} />
      </Field>
      <Field label="交通重點（一行一項）">
        <textarea className="textarea" rows={5} value={transport} onChange={(e) => setTransport(e.target.value)} />
      </Field>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn" onClick={onClose}>取消</button>
        <button
          className="btn pink"
          onClick={() => onSave({ ...d, transport: transport.split('\n').map((s) => s.trim()).filter(Boolean) })}
        >
          SAVE
        </button>
      </div>
    </Modal>
  );
}
