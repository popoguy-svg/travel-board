import { useMemo, useState, type FormEvent } from 'react';
import type { BagType, PrepStage, ReadyItem, ReadyKind } from '../../types';
import {
  BAG_LABELS,
  PREP_STAGE_LABELS,
  PREP_STAGE_OPTIONS,
  filterReadyItems,
  groupItemsByCategory,
  readyProgress,
} from '../../store/ready';
import { useStore } from '../../store/store';
import { ProgressBar, WinCard } from '../ui';
import ReadyItemEditor from './ReadyItemEditor';

type StatusFilter = 'all' | 'todo' | 'done';

export default function ReadyPage() {
  const {
    ready,
    toggleReadyItem,
    addReadyItem,
    clearReadyDone,
    resetReadyToSeed,
  } = useStore();

  const [subTab, setSubTab] = useState<ReadyKind>('prep');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [stageFilter, setStageFilter] = useState<'all' | PrepStage>('all');
  const [onlyImportant, setOnlyImportant] = useState(false);
  const [bagFilter, setBagFilter] = useState<'all' | 'carry' | 'checked'>('all');
  const [quickTitle, setQuickTitle] = useState('');
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<ReadyItem | null>(null);

  const totalProg = useMemo(() => readyProgress(ready.items), [ready.items]);
  const prepProg = useMemo(() => readyProgress(ready.items, 'prep'), [ready.items]);
  const packProg = useMemo(() => readyProgress(ready.items, 'pack'), [ready.items]);
  const activeProg = subTab === 'prep' ? prepProg : packProg;

  const categories = subTab === 'prep' ? ready.prepCategories : ready.packCategories;

  const filteredItems = useMemo(
    () =>
      filterReadyItems(ready.items, {
        kind: subTab,
        status: statusFilter,
        category: catFilter,
        bag: bagFilter,
        stage: stageFilter,
        onlyImportant,
      }),
    [ready.items, subTab, statusFilter, catFilter, bagFilter, stageFilter, onlyImportant],
  );

  const groups = useMemo(
    () => groupItemsByCategory(filteredItems, categories),
    [filteredItems, categories],
  );

  const allCollapsed = groups.length > 0 && groups.every((g) => !!collapsed[`${subTab}:${g.category}`]);

  const switchSubTab = (next: ReadyKind) => {
    if (next === subTab) return;
    setSubTab(next);
    setCatFilter('all');
  };

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    const title = quickTitle.trim();
    if (!title) return;
    const category = catFilter !== 'all' ? catFilter : categories[0] ?? '其他';
    setQuickTitle('');
    try {
      if (subTab === 'prep') {
        await addReadyItem({
          kind: 'prep',
          title,
          category,
          done: false,
          note: '',
          stage: stageFilter !== 'all' ? stageFilter : 'before',
          important: onlyImportant,
        });
      } else {
        const bag: BagType = bagFilter !== 'all' ? bagFilter : 'carry';
        await addReadyItem({
          kind: 'pack',
          title,
          category,
          done: false,
          note: '',
          bag,
        });
      }
    } catch (err) {
      setQuickTitle(title);
      alert(`新增失敗：${(err as Error).message}`);
    }
  };

  const toggleGroup = (cat: string) => {
    const key = `${subTab}:${cat}`;
    setCollapsed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAllGroups = () => {
    const nextVal = !allCollapsed;
    setCollapsed((prev) => {
      const next = { ...prev };
      for (const g of groups) {
        next[`${subTab}:${g.category}`] = nextVal;
      }
      return next;
    });
  };

  const handleClearDone = async () => {
    const label = subTab === 'prep' ? '行前待辦' : '行李打包';
    if (!confirm(`確定要清空「${label}」的所有勾選狀態嗎？（不會刪除項目）`)) return;
    await clearReadyDone(subTab);
  };

  const handleResetSeed = async () => {
    if (!confirm('確定重設為「釜山 × 慶州冬季預設清單」嗎？你目前的 READY 項目與勾選將會被覆蓋。')) {
      return;
    }
    await resetReadyToSeed();
  };

  const stageShortMap: Record<PrepStage, string> = {
    before: '行前',
    soon: '前3天',
    day: '當天',
  };

  return (
    <>
      <WinCard
        title="READY CHECK"
        sub="行前 & 行李"
        color="purple"
        right={
          totalProg.total > 0 && totalProg.pct === 100 ? (
            <span className="ready-all-badge px">ALL READY! ★</span>
          ) : (
            <span className="px" style={{ fontSize: 9 }}>
              {totalProg.done}/{totalProg.total}
            </span>
          )
        }
      >
        <ProgressBar
          label="OVERALL READY"
          done={totalProg.done}
          total={totalProg.total}
          pct={totalProg.pct}
        />

        <div className="ready-tabs">
          <button
            type="button"
            className={`ready-tab ${subTab === 'prep' ? 'on' : ''}`}
            onClick={() => switchSubTab('prep')}
          >
            <span>📋 行前待辦</span>
            <small className="px">
              {prepProg.done}/{prepProg.total}
            </small>
          </button>
          <button
            type="button"
            className={`ready-tab ${subTab === 'pack' ? 'on' : ''}`}
            onClick={() => switchSubTab('pack')}
          >
            <span>🧳 行李打包</span>
            <small className="px">
              {packProg.done}/{packProg.total}
            </small>
          </button>
        </div>

        <ProgressBar
          label={subTab === 'prep' ? 'PREP PROGRESS' : 'PACK PROGRESS'}
          done={activeProg.done}
          total={activeProg.total}
          pct={activeProg.pct}
        />

        <form className="ready-quick" onSubmit={handleQuickAdd}>
          <input
            className="input grow"
            placeholder={
              subTab === 'prep'
                ? '快速新增行前待辦（Enter 送出）…'
                : '快速新增攜帶物品（Enter 送出）…'
            }
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
          />
          <button type="submit" className="btn mint" disabled={!quickTitle.trim()}>
            ＋
          </button>
          <button type="button" className="btn pink" onClick={() => setAdding(true)}>
            ＋ 詳細
          </button>
        </form>
      </WinCard>

      <WinCard title="FILTERS" color="blue" right={
        groups.length > 0 && (
          <button type="button" className="btn sm" onClick={toggleAllGroups}>
            {allCollapsed ? '▾ 全部展開' : '▴ 全部收合'}
          </button>
        )
      }>
        <div className="row" style={{ marginBottom: 8 }}>
          {(
            [
              ['all', '全部'],
              ['todo', '未完成'],
              ['done', '已完成'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`chip ${statusFilter === id ? 'on' : ''}`}
              onClick={() => setStatusFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>

        {subTab === 'prep' ? (
          <div className="row" style={{ marginBottom: 8 }}>
            <button
              type="button"
              className={`chip ${stageFilter === 'all' ? 'on' : ''}`}
              onClick={() => setStageFilter('all')}
            >
              全時程
            </button>
            {PREP_STAGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`chip ${stageFilter === opt.id ? 'on' : ''}`}
                onClick={() => setStageFilter(opt.id)}
              >
                {opt.short}
              </button>
            ))}
            <button
              type="button"
              className={`chip ${onlyImportant ? 'on' : ''}`}
              onClick={() => setOnlyImportant((v) => !v)}
            >
              ★ 只看必做
            </button>
          </div>
        ) : (
          <div className="row" style={{ marginBottom: 8 }}>
            {(
              [
                ['all', '全放置'],
                ['carry', '隨身 🎒'],
                ['checked', '託運 🧳'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={`chip ${bagFilter === id ? 'on' : ''}`}
                onClick={() => setBagFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <div className="row">
          <button
            type="button"
            className={`chip ${catFilter === 'all' ? 'on' : ''}`}
            onClick={() => setCatFilter('all')}
          >
            全分類
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${catFilter === cat ? 'on' : ''}`}
              onClick={() => setCatFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </WinCard>

      {groups.length === 0 ? (
        <div className="win">
          <div className="win-body empty">
            <div className="px">NO ITEMS</div>
            <p style={{ marginBottom: 10 }}>目前篩選條件下沒有項目。</p>
            <button
              type="button"
              className="btn sm"
              onClick={() => {
                setStatusFilter('all');
                setCatFilter('all');
                setStageFilter('all');
                setOnlyImportant(false);
                setBagFilter('all');
              }}
            >
              重設篩選
            </button>
          </div>
        </div>
      ) : (
        groups.map((group) => {
          const isCollapsed = !!collapsed[`${subTab}:${group.category}`];
          const groupClear = group.total > 0 && group.done === group.total;
          return (
            <section key={group.category} className="win ready-group">
              <button
                type="button"
                className={`ready-group-head ${groupClear ? 'clear' : ''}`}
                onClick={() => toggleGroup(group.category)}
                aria-expanded={!isCollapsed}
              >
                <span className="ready-arrow">{isCollapsed ? '▶' : '▼'}</span>
                <span className="ready-group-title">{group.category}</span>
                <span className="grow" />
                {groupClear && <span className="ready-badge-clear px">CLEAR</span>}
                <span className="px ready-group-count">
                  {group.done}/{group.total}
                </span>
              </button>

              {!isCollapsed && (
                <div className="win-body" style={{ padding: '10px 12px' }}>
                  {group.items.map((item) => (
                    <div
                      key={item.id}
                      className={`ready-item ${item.done ? 'done' : ''}`}
                    >
                      <button
                        type="button"
                        className={`check ${item.done ? 'on' : ''}`}
                        onClick={() => toggleReadyItem(item.id)}
                        aria-label={item.done ? `取消完成 ${item.title}` : `完成 ${item.title}`}
                      >
                        {item.done ? '✓' : ''}
                      </button>

                      <div className="grow" style={{ minWidth: 0 }}>
                        <div className="ready-item-title">{item.title}</div>
                        <div className="row" style={{ gap: 5, marginTop: 4 }}>
                          {item.kind === 'prep' ? (
                            <>
                              {item.important && <span className="pill pill-star">★ 必做</span>}
                              <span
                                className="pill pill-stage"
                                title={PREP_STAGE_LABELS[item.stage ?? 'before']}
                              >
                                {stageShortMap[item.stage ?? 'before']}
                              </span>
                            </>
                          ) : (
                            <>
                              {item.bag && (
                                <span
                                  className={`pill ${
                                    item.bag === 'carry' ? 'pill-carry' : 'pill-checked'
                                  }`}
                                >
                                  {BAG_LABELS[item.bag]}
                                </span>
                              )}
                              {item.qty && item.qty > 1 && (
                                <span className="pill pill-qty">×{item.qty}</span>
                              )}
                            </>
                          )}
                        </div>
                        {item.note && <div className="t-note">{item.note}</div>}
                      </div>

                      <button
                        type="button"
                        className="btn sm"
                        onClick={() => setEditing(item)}
                        aria-label={`編輯 ${item.title}`}
                      >
                        ✎
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          );
        })
      )}

      <div className="ready-footer row">
        <button
          type="button"
          className="btn sm"
          disabled={activeProg.done === 0}
          onClick={handleClearDone}
        >
          ↺ 清空本區勾選
        </button>
        <button type="button" className="btn sm yellow" onClick={handleResetSeed}>
          📦 重設為釜山預設清單
        </button>
      </div>

      {adding && (
        <ReadyItemEditor
          kind={subTab}
          defaultCategory={catFilter !== 'all' ? catFilter : undefined}
          onClose={() => setAdding(false)}
        />
      )}

      {editing && (
        <ReadyItemEditor
          kind={editing.kind}
          initial={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
