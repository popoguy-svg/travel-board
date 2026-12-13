import { useState } from 'react';
import { useStore } from '../../store/store';
import { levelProgress } from '../../store/reducer';
import TripInfoCard from './TripInfoCard';
import LevelDetail from './LevelDetail';

export default function LevelPage() {
  const { state } = useStore();
  const [active, setActive] = useState(state.levels[0]?.id);
  const level = state.levels.find((l) => l.id === active) ?? state.levels[0];
  if (!level) return null;
  return (
    <>
      <TripInfoCard />
      <div className="lv-tabs">
        {state.levels.map((l) => {
          const p = levelProgress(l, state.done);
          return (
            <button
              key={l.id}
              className={`lv-tab ${l.id === level.id ? 'on' : ''} ${p.total > 0 && p.done === p.total ? 'clear' : ''}`}
              onClick={() => setActive(l.id)}
            >
              <span className="px">LV.{String(l.day).padStart(2, '0')}</span>
              <b>{l.date.split('（')[0]}</b>
              <small>{l.date.includes('（') ? `（${l.date.split('（')[1]}` : ''}</small>
            </button>
          );
        })}
      </div>
      <LevelDetail level={level} />
    </>
  );
}
