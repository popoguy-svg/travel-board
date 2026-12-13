import { useState } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import type { Level, Task } from '../../types';
import { useStore } from '../../store/store';
import { levelProgress, mapUrl, searchQuery } from '../../store/reducer';
import { mapTaskTagToExpenseCategory } from '../../store/coin';
import { ProgressBar, WinCard, Modal, Field } from '../ui';
import ExpenseEditor from '../coin/ExpenseEditor';
import TaskEditor from './TaskEditor';

function TaskItem({
  level,
  task,
  done,
  canEdit,
  index,
  last,
  onEdit,
  onQuickCoin,
}: {
  level: Level;
  task: Task;
  done: boolean;
  canEdit: boolean;
  index: number;
  last: boolean;
  onEdit: () => void;
  onQuickCoin: () => void;
}) {
  const { dispatch } = useStore();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: !canEdit,
  });
  const q = searchQuery(task);
  return (
    <div
      ref={setNodeRef}
      className={`task ${done ? 'done' : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1, position: 'relative', zIndex: isDragging ? 5 : 0 }}
      data-testid="task"
    >
      <div className="row nowrap">
        <button
          className={`check ${done ? 'on' : ''}`}
          aria-label={done ? '取消完成' : '標記完成'}
          onClick={() => dispatch({ type: 'toggleTask', taskId: task.id })}
        >
          {done ? '✓' : ''}
        </button>
        <div className="grow">
          <div className="row" style={{ gap: 6 }}>
            {task.time && <span className="t-time">{task.time}</span>}
            {task.tag && <span className="tag">{task.tag}</span>}
          </div>
          <div className="t-title">{task.title}</div>
          {(task.place || task.note) && (
            <div className="t-note">
              {task.place && <>📍 {task.place}</>} {task.note && <>· {task.note}</>}
            </div>
          )}
        </div>
        {canEdit && (
          <span className="grip" {...attributes} {...listeners} aria-label="拖曳排序" title="拖曳排序">
            ⋮⋮
          </span>
        )}
      </div>
      <div className="actions">
        <a className="btn sm sky" href={mapUrl(q)} target="_blank" rel="noreferrer">🗺 NAVER</a>
        <button className="btn sm yellow" onClick={onQuickCoin}>🪙 記帳</button>
        {canEdit && (
          <>
            <button className="btn sm" disabled={index === 0} onClick={() => dispatch({ type: 'moveTask', levelId: level.id, taskId: task.id, dir: -1 })}>▲</button>
            <button className="btn sm" disabled={last} onClick={() => dispatch({ type: 'moveTask', levelId: level.id, taskId: task.id, dir: 1 })}>▼</button>
            <button className="btn sm yellow" onClick={onEdit}>✎ 編輯</button>
            <button
              className="btn sm danger"
              onClick={() => confirm(`刪除「${task.title}」？`) && dispatch({ type: 'deleteTask', levelId: level.id, taskId: task.id })}
            >
              🗑
            </button>
          </>
        )}
      </div>
    </div>
  );
}

function LevelEditor({ level, onClose }: { level: Level; onClose: () => void }) {
  const { dispatch } = useStore();
  const [d, setD] = useState({ date: level.date, title: level.title });
  return (
    <Modal title={`EDIT LEVEL ${String(level.day).padStart(2, '0')}`} onClose={onClose}>
      <Field label="日期">
        <input className="input" value={d.date} onChange={(e) => setD({ ...d, date: e.target.value })} />
      </Field>
      <Field label="關卡標題">
        <input className="input" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} />
      </Field>
      <div className="row" style={{ justifyContent: 'flex-end' }}>
        <button className="btn" onClick={onClose}>取消</button>
        <button className="btn pink" onClick={() => { dispatch({ type: 'updateLevel', levelId: level.id, patch: d }); onClose(); }}>SAVE</button>
      </div>
    </Modal>
  );
}

export default function LevelDetail({ level }: { level: Level }) {
  const { state, dispatch, canEdit, addExpense } = useStore();
  const [editing, setEditing] = useState<Task | null>(null);
  const [adding, setAdding] = useState(false);
  const [editLevel, setEditLevel] = useState(false);
  const [coinTask, setCoinTask] = useState<Task | null>(null);
  const p = levelProgress(level, state.done);
  const cleared = p.total > 0 && p.done === p.total;
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = level.tasks.findIndex((t) => t.id === e.active.id);
    const to = level.tasks.findIndex((t) => t.id === e.over!.id);
    dispatch({ type: 'reorderTasks', levelId: level.id, from, to });
  };

  return (
    <>
      <div className="hero">
        <div className="stars" />
        <div className="skyline" />
        {cleared && <div className="stamp">CLEAR!</div>}
        <div className="lvl">LEVEL {String(level.day).padStart(2, '0')} ・ {level.date}</div>
        <h2>{level.title}</h2>
        <p>{level.subtitle}</p>
        {canEdit && (
          <button className="btn sm yellow" style={{ position: 'absolute', right: 10, bottom: 10 }} onClick={() => setEditLevel(true)}>✎</button>
        )}
      </div>
      <WinCard
        title="QUEST"
        sub="今日任務"
        color="blue"
        right={canEdit ? <button className="btn sm pink" onClick={() => setAdding(true)}>＋ 新增</button> : undefined}
      >
        <div style={{ marginBottom: 12 }}>
          <ProgressBar label={`LV.${String(level.day).padStart(2, '0')} PROGRESS`} {...p} />
        </div>
        {level.tasks.length === 0 && (
          <div className="empty">
            <div className="px">NO QUEST</div>
            <p>這天還沒有任務，按「＋ 新增」或從願望清單排入。</p>
          </div>
        )}
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={level.tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
            {level.tasks.map((t, i) => (
              <TaskItem
                key={t.id}
                level={level}
                task={t}
                done={!!state.done[t.id]}
                canEdit={canEdit}
                index={i}
                last={i === level.tasks.length - 1}
                onEdit={() => setEditing(t)}
                onQuickCoin={() => setCoinTask(t)}
              />
            ))}
          </SortableContext>
        </DndContext>
      </WinCard>
      {adding && (
        <TaskEditor
          title="NEW QUEST"
          initial={{ time: '', title: '', place: '', note: '', tag: '景點' }}
          onClose={() => setAdding(false)}
          onSave={(task) => {
            dispatch({ type: 'addTask', levelId: level.id, task });
            setAdding(false);
          }}
        />
      )}
      {editing && (
        <TaskEditor
          title="EDIT QUEST"
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(patch) => {
            dispatch({ type: 'updateTask', levelId: level.id, taskId: editing.id, patch });
            setEditing(null);
          }}
        />
      )}
      {editLevel && <LevelEditor level={level} onClose={() => setEditLevel(false)} />}
      {coinTask && (
        <ExpenseEditor
          title="QUICK COIN"
          initial={{
            title: coinTask.title,
            dayKey: level.id,
            category: mapTaskTagToExpenseCategory(coinTask.tag),
            taskId: coinTask.id,
          }}
          onClose={() => setCoinTask(null)}
          onSave={addExpense}
        />
      )}
    </>
  );
}
