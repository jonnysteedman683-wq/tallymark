import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Check, Menu, Plus } from 'lucide-react';
import type {
  DebtList,
  FilterTab,
  LedgerSettings,
  ListDirection,
  SortOption,
  ViewId,
} from './types';
import { DEFAULT_SETTINGS, INITIAL_LISTS } from './data/seed';
import {
  buildLedgerCsv,
  computeAggregateStats,
  computeListMetrics,
  computeMonthlyMomentum,
} from './utils/ledger';
import { OverviewView } from './components/OverviewView';
import { DetailView } from './components/DetailView';
import { BalanceView } from './components/BalanceView';
import { SettingsView } from './components/SettingsView';
import { LedgerDrawer } from './components/LedgerDrawer';
import { AddItemModal, ConfirmModal, NewListModal } from './components/Modals';

const STORAGE_KEYS = {
  lists: 'tallymark_lists_v1',
  settings: 'tallymark_settings_v1',
};

const SORT_CYCLE: SortOption[] = ['due', 'balance', 'progress'];

interface ToastState {
  message: string;
  undo?: () => void;
}

function loadLists(): DebtList[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.lists);
    if (!raw) return INITIAL_LISTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    if (Array.isArray(parsed)) return parsed;
    return INITIAL_LISTS;
  } catch {
    return INITIAL_LISTS;
  }
}

function loadSettings(): LedgerSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [lists, setLists] = useState<DebtList[]>(loadLists);
  const [settings, setSettings] = useState<LedgerSettings>(loadSettings);
  const [settingsDraft, setSettingsDraft] = useState<LedgerSettings>(settings);
  const [settingsSavedFlag, setSettingsSavedFlag] = useState(false);

  const [activeView, setActiveView] = useState<ViewId>('lists');
  const [selectedListId, setSelectedListId] = useState<string>(INITIAL_LISTS[0].id);
  const [filter, setFilter] = useState<FilterTab>('all');
  const [sortBy, setSortBy] = useState<SortOption>(settings.defaultSort);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [newListOpen, setNewListOpen] = useState(false);
  const [addItemOpen, setAddItemOpen] = useState(false);
  const [confirmClearSettledOpen, setConfirmClearSettledOpen] = useState(false);
  const [deleteListTargetId, setDeleteListTargetId] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.lists, JSON.stringify(lists));
    } catch {
      // ignore storage quota failures
    }
  }, [lists]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore storage quota failures
    }
  }, [settings]);

  const showToast = (message: string, undo?: () => void) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ message, undo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const stats = useMemo(() => computeAggregateStats(lists), [lists]);
  const monthly = useMemo(() => computeMonthlyMomentum(lists), [lists]);
  const selectedList = useMemo(
    () => lists.find((l) => l.id === selectedListId) ?? null,
    [lists, selectedListId],
  );

  const handleNavigate = (view: ViewId, nextFilter?: FilterTab) => {
    if (view === 'settings') {
      setSettingsDraft(settings);
      setSettingsSavedFlag(false);
    }
    if (nextFilter) setFilter(nextFilter);
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenList = (listId: string) => {
    setSelectedListId(listId);
    setActiveView('detail');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleCycleSort = () => {
    const idx = SORT_CYCLE.indexOf(sortBy);
    const next = SORT_CYCLE[(idx + 1) % SORT_CYCLE.length];
    setSortBy(next);
  };

  const handleToggleItem = (listId: string, itemId: string) => {
    setLists((prev) =>
      prev.map((list) => {
        if (list.id !== listId) return list;
        const nextItems = list.items.map((item) => {
          if (item.id !== itemId) return item;
          const checked = !item.checked;
          return {
            ...item,
            checked,
            paidMonth: checked ? ('APR' as const) : undefined,
          };
        });
        const allDone = nextItems.length > 0 && nextItems.every((i) => i.checked);
        return {
          ...list,
          items: nextItems,
          settledDateLabel: allDone ? list.settledDateLabel ?? 'TODAY' : undefined,
        };
      }),
    );
  };

  const handleSettleList = (listId: string) => {
    const snapshot = lists;
    const target = lists.find((l) => l.id === listId);
    if (!target) return;

    setLists((prev) =>
      prev.map((list) => {
        if (list.id !== listId) return list;
        return {
          ...list,
          settledDateLabel: 'TODAY',
          items: list.items.map((item) => ({
            ...item,
            checked: true,
            paidMonth: item.paidMonth ?? 'APR',
          })),
        };
      }),
    );

    showToast(`Marked "${target.title}" as settled`, () => {
      setLists(snapshot);
    });
  };

  const handleReopenList = (listId: string) => {
    setLists((prev) =>
      prev.map((list) => {
        if (list.id !== listId) return list;
        return {
          ...list,
          settledDateLabel: undefined,
          items: list.items.map((item, idx) =>
            idx === 0 ? { ...item, checked: false, paidMonth: undefined } : item,
          ),
        };
      }),
    );
    showToast('List reopened for tracking');
  };

  const handleCreateList = (payload: {
    title: string;
    direction: ListDirection;
    amount: number;
    firstItemTitle: string;
    dueLabel: string;
  }) => {
    const nextNum = String(lists.length + 1).padStart(2, '0');
    const shortDue = payload.dueLabel.replace(/,\s*\d{4}$/, '').trim() || 'NEW';
    const id = `list-${Date.now()}`;
    const newList: DebtList = {
      id,
      listNumber: nextNum,
      title: payload.title,
      direction: payload.direction,
      dueLabel: shortDue,
      dueFullLabel: payload.dueLabel,
      dueOrder: 0,
      footerNote: 'Added just now',
      items: [
        {
          id: `${id}-item-1`,
          title: payload.firstItemTitle,
          note: 'Initial ledger entry',
          amount: payload.amount,
          dateLabel: payload.dueLabel,
          checked: false,
          dueSoon: true,
          showInOverview: true,
        },
      ],
    };

    setLists((prev) => [newList, ...prev]);
    if (filter === 'settled') setFilter('all');
    setActiveView('lists');
    showToast(`Created list "${payload.title}"`);
  };

  const handleAddItem = (payload: {
    title: string;
    note: string;
    amount: number;
    dateLabel: string;
    dueSoon: boolean;
  }) => {
    if (!selectedList) return;
    const newItem = {
      id: `item-${Date.now()}`,
      title: payload.title,
      note: payload.note,
      amount: payload.amount,
      dateLabel: payload.dateLabel,
      checked: false,
      dueSoon: payload.dueSoon,
      showInOverview: true,
    };

    setLists((prev) =>
      prev.map((list) => {
        if (list.id !== selectedList.id) return list;
        return {
          ...list,
          settledDateLabel: undefined,
          items: [newItem, ...list.items],
        };
      }),
    );
    showToast(`Added "${payload.title}"`);
  };

  const handleDeleteItem = (listId: string, itemId: string) => {
    const snapshot = lists;
    const targetList = lists.find((l) => l.id === listId);
    const targetItem = targetList?.items.find((i) => i.id === itemId);

    setLists((prev) =>
      prev.map((list) => {
        if (list.id !== listId) return list;
        return {
          ...list,
          items: list.items.filter((i) => i.id !== itemId),
        };
      }),
    );

    if (targetItem) {
      showToast(`Removed "${targetItem.title}"`, () => setLists(snapshot));
    }
  };

  const handleConfirmDeleteList = () => {
    if (!deleteListTargetId) return;
    const snapshot = lists;
    const target = lists.find((l) => l.id === deleteListTargetId);
    setLists((prev) => prev.filter((l) => l.id !== deleteListTargetId));
    setDeleteListTargetId(null);
    setActiveView('lists');
    if (target) {
      showToast(`Deleted list "${target.title}"`, () => setLists(snapshot));
    }
  };

  const handleSaveSettings = () => {
    setSettings(settingsDraft);
    setSortBy(settingsDraft.defaultSort);
    setSettingsSavedFlag(true);
    showToast('Ledger preferences saved');
  };

  const handleExportCsv = () => {
    const csv = buildLedgerCsv(lists, settings.currency);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tallymark-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported ledger to CSV');
  };

  const handleClearSettledArchive = () => {
    const snapshot = lists;
    const remaining = lists.filter((l) => !computeListMetrics(l).isSettled);
    const removedCount = lists.length - remaining.length;
    setLists(remaining);
    if (selectedList && computeListMetrics(selectedList).isSettled) {
      setActiveView('lists');
    }
    showToast(
      `Cleared ${removedCount} settled list${removedCount === 1 ? '' : 's'} from archive`,
      () => setLists(snapshot),
    );
  };

  const handleResetDemo = () => {
    setLists(INITIAL_LISTS);
    setSettings(DEFAULT_SETTINGS);
    setSettingsDraft(DEFAULT_SETTINGS);
    setSortBy(DEFAULT_SETTINGS.defaultSort);
    setFilter('all');
    setActiveView('lists');
    showToast('Restored sample ledger');
  };

  const selectedMetrics = selectedList ? computeListMetrics(selectedList) : null;

  const mobileTag =
    activeView === 'balance'
      ? '[BALANCE]'
      : activeView === 'settings'
        ? '[SETTINGS]'
        : '[LEDGER]';

  const deleteTargetList = deleteListTargetId
    ? lists.find((l) => l.id === deleteListTargetId) ?? null
    : null;

  return (
    <div className="min-h-screen flex bg-surface px-gutter-sm md:px-0">
      {/* Persistent Left Spine Rail (Desktop) */}
      <aside className="hidden md:flex w-16 shrink-0 border-r border-outline bg-surface flex-col items-center justify-between py-gutter-lg min-h-screen sticky top-0 h-screen">
        <div className="flex flex-col items-center gap-gutter-lg">
          <button
            type="button"
            aria-label="Open ledger menu"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center justify-center w-10 h-10 bg-surface-card text-primary border border-outline rounded-full hover:bg-primary hover:text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change cursor-pointer"
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>
          <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest vertical-spine-text select-none">
            TALLYMARK LEDGER — VOL. 04
          </span>
        </div>

        <div className="flex flex-col items-center gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant uppercase vertical-spine-text tabular-nums select-none">
            [DEC 2026]
          </span>
        </div>
      </aside>

      {/* Main Workspace Column with Inset Right Perimeter Rail */}
      <div className="flex-1 flex flex-col min-w-0 md:pr-gutter-lg">
        <div className="flex-1 flex flex-col border-l border-r md:border-l-0 border-outline min-h-screen">
          {/* Top Navigation Header */}
          {activeView === 'detail' && selectedList && selectedMetrics ? (
            <header className="bg-surface border-b border-outline px-gutter-md md:px-gutter-xl py-gutter-sm md:py-gutter-md flex items-center justify-between gap-gutter-sm md:gap-gutter-md">
              <div className="flex items-center gap-gutter-sm md:gap-gutter-lg min-w-0">
                <button
                  type="button"
                  onClick={() => handleNavigate('lists')}
                  className="inline-flex items-center gap-gutter-xs font-label text-label-md md:text-label-lg text-primary uppercase hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>All Lists</span>
                </button>
                <div className="flex items-center gap-gutter-sm border-l border-outline-variant pl-gutter-sm md:pl-gutter-lg min-w-0">
                  <span className="font-headline text-title-lg md:text-headline-md text-primary truncate">
                    {selectedList.title}
                  </span>
                  <span
                    className={`hidden sm:inline-block font-label text-label-sm px-gutter-sm py-gutter-xs uppercase shrink-0 whitespace-nowrap ${
                      selectedMetrics.isSettled || selectedList.direction === 'owed'
                        ? 'bg-success-container text-on-success-container'
                        : 'bg-warning-container text-on-warning-container'
                    }`}
                  >
                    {selectedMetrics.isSettled
                      ? 'SETTLED'
                      : selectedList.direction === 'owed'
                        ? 'OWED TO ME'
                        : 'I OWE'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-gutter-sm shrink-0">
                <button
                  type="button"
                  onClick={() => setAddItemOpen(true)}
                  className="inline-flex items-center justify-center gap-gutter-xs md:gap-gutter-sm px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm bg-primary text-on-primary border border-primary rounded-sm hover:bg-primary-container hover:text-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline font-label text-label-lg uppercase">
                    Add Debt Item
                  </span>
                  <span className="sm:hidden font-label text-label-md uppercase">Add</span>
                </button>

                <button
                  type="button"
                  aria-label="Open ledger menu"
                  onClick={() => setDrawerOpen(true)}
                  className="md:hidden inline-flex items-center justify-center w-9 h-9 bg-surface-card text-primary border border-outline rounded-full hover:bg-primary hover:text-on-primary transition-colors duration-state-change cursor-pointer"
                >
                  <Menu className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </header>
          ) : (
            <header className="bg-surface border-b border-outline px-gutter-md md:px-gutter-xl py-gutter-sm md:py-gutter-md flex items-center justify-between gap-gutter-sm md:gap-gutter-md">
              <div className="flex items-center gap-gutter-sm md:gap-gutter-lg min-w-0">
                <button
                  type="button"
                  onClick={() => handleNavigate('lists', 'all')}
                  className="flex items-baseline gap-gutter-sm text-left whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span className="font-headline text-headline-md text-primary">Tallymark</span>
                  <span className="hidden sm:inline font-label text-label-sm text-on-surface-variant uppercase">
                    [DEBT TICK LIST]
                  </span>
                  <span className="sm:hidden font-label text-label-sm text-on-surface-variant uppercase">
                    {mobileTag}
                  </span>
                </button>

                <nav
                  aria-label="Primary navigation"
                  className="hidden md:flex items-center gap-gutter-md border-l border-outline-variant pl-gutter-lg"
                >
                  <button
                    type="button"
                    onClick={() => handleNavigate('lists', 'all')}
                    className={`font-label text-label-lg uppercase pb-gutter-xs transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                      activeView === 'lists' && filter !== 'settled'
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-on-surface-variant hover:text-primary border-b-2 border-transparent'
                    }`}
                  >
                    All Lists
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('balance')}
                    className={`font-label text-label-lg uppercase pb-gutter-xs transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                      activeView === 'balance'
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-on-surface-variant hover:text-primary border-b-2 border-transparent'
                    }`}
                  >
                    Balance
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('lists', 'settled')}
                    className={`font-label text-label-lg uppercase pb-gutter-xs transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                      activeView === 'lists' && filter === 'settled'
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-on-surface-variant hover:text-primary border-b-2 border-transparent'
                    }`}
                  >
                    Settled
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigate('settings')}
                    className={`font-label text-label-lg uppercase pb-gutter-xs transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer ${
                      activeView === 'settings'
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-on-surface-variant hover:text-primary border-b-2 border-transparent'
                    }`}
                  >
                    Settings
                  </button>
                </nav>
              </div>

              <div className="flex items-center gap-gutter-sm md:gap-gutter-md shrink-0">
                {activeView === 'settings' ? (
                  <>
                    {settingsSavedFlag && (
                      <span className="hidden sm:inline-block font-label text-label-sm px-gutter-sm py-gutter-xs bg-primary-container text-on-primary-container uppercase whitespace-nowrap">
                        [PREFERENCES SAVED]
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveSettings}
                      className="inline-flex items-center justify-center gap-gutter-xs md:gap-gutter-sm px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm bg-primary text-on-primary border border-primary rounded-sm hover:bg-primary-container hover:text-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span className="hidden sm:inline font-label text-label-lg uppercase">
                        Save Changes
                      </span>
                      <span className="sm:hidden font-label text-label-md uppercase">Save</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setNewListOpen(true)}
                    className="inline-flex items-center justify-center gap-gutter-xs md:gap-gutter-sm px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm bg-primary text-on-primary border border-primary rounded-sm hover:bg-primary-container hover:text-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline font-label text-label-lg uppercase">
                      New Debt List
                    </span>
                    <span className="sm:hidden font-label text-label-md uppercase">New</span>
                  </button>
                )}

                <button
                  type="button"
                  aria-label="Open ledger menu"
                  onClick={() => setDrawerOpen(true)}
                  className="md:hidden inline-flex items-center justify-center w-9 h-9 bg-surface-card text-primary border border-outline rounded-full hover:bg-primary hover:text-on-primary transition-colors duration-state-change cursor-pointer"
                >
                  <Menu className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </header>
          )}

          {/* Mobile Nav Strip (non-detail views) */}
          {activeView !== 'detail' && (
            <nav
              aria-label="Mobile navigation"
              className="md:hidden bg-surface border-b border-outline px-gutter-md py-gutter-xs flex items-center gap-gutter-md overflow-x-auto no-scrollbar"
            >
              <button
                type="button"
                onClick={() => handleNavigate('lists', 'all')}
                className={`shrink-0 font-label text-label-md uppercase whitespace-nowrap cursor-pointer ${
                  activeView === 'lists' && filter !== 'settled'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                All Lists
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('balance')}
                className={`shrink-0 font-label text-label-md uppercase whitespace-nowrap cursor-pointer ${
                  activeView === 'balance'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                Balance
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('lists', 'settled')}
                className={`shrink-0 font-label text-label-md uppercase whitespace-nowrap cursor-pointer ${
                  activeView === 'lists' && filter === 'settled'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                Settled
              </button>
              <button
                type="button"
                onClick={() => handleNavigate('settings')}
                className={`shrink-0 font-label text-label-md uppercase whitespace-nowrap cursor-pointer ${
                  activeView === 'settings'
                    ? 'text-primary border-b-2 border-primary'
                    : 'text-on-surface-variant'
                }`}
              >
                Settings
              </button>
            </nav>
          )}

          {/* Active Screen View */}
          {activeView === 'lists' && (
            <OverviewView
              lists={lists}
              stats={stats}
              monthly={monthly}
              settings={settings}
              filter={filter}
              sortBy={sortBy}
              onFilterChange={setFilter}
              onCycleSort={handleCycleSort}
              onToggleItem={handleToggleItem}
              onSettleList={handleSettleList}
              onOpenList={handleOpenList}
              onOpenNewList={() => setNewListOpen(true)}
            />
          )}

          {activeView === 'detail' && selectedList && (
            <DetailView
              list={selectedList}
              settings={settings}
              onToggleItem={handleToggleItem}
              onDeleteItem={handleDeleteItem}
              onSettleList={handleSettleList}
              onReopenList={handleReopenList}
              onOpenAddItem={() => setAddItemOpen(true)}
              onRequestDeleteList={(id) => setDeleteListTargetId(id)}
            />
          )}

          {activeView === 'balance' && (
            <BalanceView
              lists={lists}
              stats={stats}
              monthly={monthly}
              settings={settings}
              onToggleItem={handleToggleItem}
              onOpenList={handleOpenList}
              onNavigateLists={() => handleNavigate('lists', 'all')}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              draft={settingsDraft}
              savedFlag={settingsSavedFlag}
              settledCount={stats.settledListCount}
              onChangeDraft={(next) => {
                setSettingsDraft(next);
                setSettingsSavedFlag(false);
              }}
              onExportCsv={handleExportCsv}
              onRequestClearSettled={() => setConfirmClearSettledOpen(true)}
            />
          )}

          {/* Minimal Footer */}
          <footer className="bg-surface border-t border-outline px-gutter-md md:px-gutter-xl py-gutter-sm md:py-gutter-md flex items-center justify-center sm:justify-between">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              <span className="hidden sm:inline">
                TALLYMARK PERSONAL LEDGER — ALL BALANCES IN {settings.currency}
              </span>
              <span className="sm:hidden">TALLYMARK LEDGER · {settings.currency}</span>
            </span>
            <span className="hidden sm:inline font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
              [LAST SYNCED TODAY]
            </span>
          </footer>
        </div>
      </div>

      {/* Slide-out Ledger Drawer */}
      <LedgerDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        activeView={activeView}
        activeFilter={filter}
        lists={lists}
        settings={settings}
        onNavigate={handleNavigate}
        onOpenList={handleOpenList}
        onOpenNewList={() => setNewListOpen(true)}
        onResetDemo={handleResetDemo}
      />

      {/* Modals */}
      <NewListModal
        open={newListOpen}
        currency={settings.currency}
        onClose={() => setNewListOpen(false)}
        onCreate={handleCreateList}
      />

      <AddItemModal
        open={addItemOpen}
        listTitle={selectedList?.title ?? 'Debt List'}
        currency={settings.currency}
        onClose={() => setAddItemOpen(false)}
        onAdd={handleAddItem}
      />

      <ConfirmModal
        open={confirmClearSettledOpen}
        title="Clear Settled Archive"
        description={`Remove all ${stats.settledListCount} settled list${stats.settledListCount === 1 ? '' : 's'} from your ledger archive? You can undo right after or restore sample data from the menu.`}
        confirmLabel="Clear Archive"
        tone="danger"
        onClose={() => setConfirmClearSettledOpen(false)}
        onConfirm={handleClearSettledArchive}
      />

      <ConfirmModal
        open={Boolean(deleteTargetList)}
        title="Delete Debt List"
        description={
          deleteTargetList
            ? `Delete "${deleteTargetList.title}" and all ${deleteTargetList.items.length} item${deleteTargetList.items.length === 1 ? '' : 's'} inside it?`
            : ''
        }
        confirmLabel="Delete List"
        tone="danger"
        onClose={() => setDeleteListTargetId(null)}
        onConfirm={handleConfirmDeleteList}
      />

      {/* Crisp Ledger Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-gutter-lg right-gutter-lg z-40 bg-on-surface text-on-primary border-2 border-primary px-gutter-md py-gutter-sm flex items-center gap-gutter-md max-w-sm"
        >
          <span className="font-label text-label-sm uppercase">{toast.message}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => {
                toast.undo?.();
                setToast(null);
              }}
              className="font-label text-label-sm text-primary-container uppercase underline shrink-0 cursor-pointer"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}
