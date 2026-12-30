import { useEffect } from 'react';
import { X, Plus, RotateCcw, ArrowRight } from 'lucide-react';
import type { DebtList, FilterTab, LedgerSettings, ViewId } from '../types';
import { computeListMetrics, formatMoney } from '../utils/ledger';

interface LedgerDrawerProps {
  open: boolean;
  onClose: () => void;
  activeView: ViewId;
  activeFilter: FilterTab;
  lists: DebtList[];
  settings: LedgerSettings;
  onNavigate: (view: ViewId, filter?: FilterTab) => void;
  onOpenList: (listId: string) => void;
  onOpenNewList: () => void;
  onResetDemo: () => void;
}

export function LedgerDrawer({
  open,
  onClose,
  activeView,
  activeFilter,
  lists,
  settings,
  onNavigate,
  onOpenList,
  onOpenNewList,
  onResetDemo,
}: LedgerDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const navItems: { label: string; meta: string; view: ViewId; filter?: FilterTab; active: boolean }[] = [
    {
      label: 'All Lists',
      meta: `${lists.length} total`,
      view: 'lists',
      filter: 'all',
      active: activeView === 'lists' && activeFilter !== 'settled',
    },
    {
      label: 'Balance',
      meta: 'Net position',
      view: 'balance',
      active: activeView === 'balance',
    },
    {
      label: 'Settled',
      meta: `${lists.filter((l) => computeListMetrics(l).isSettled).length} archived`,
      view: 'lists',
      filter: 'settled',
      active: activeView === 'lists' && activeFilter === 'settled',
    },
    {
      label: 'Settings',
      meta: settings.currency,
      view: 'settings',
      active: activeView === 'settings',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex bg-on-surface/40"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Ledger navigation menu"
        className="w-full max-w-xs h-full bg-surface-card border-r-2 border-outline flex flex-col justify-between overflow-y-auto"
      >
        <div className="flex flex-col">
          <div className="px-gutter-lg py-gutter-md border-b border-outline flex items-center justify-between bg-surface">
            <div className="flex flex-col">
              <span className="font-headline text-headline-md text-primary leading-tight">Tallymark</span>
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [LEDGER — VOL. 04]
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close ledger menu"
              className="inline-flex items-center justify-center w-9 h-9 bg-surface-card text-primary border border-outline hover:bg-primary hover:text-on-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="p-gutter-lg flex flex-col gap-gutter-xs border-b border-outline-variant">
            <span className="font-label text-label-sm text-on-surface-variant uppercase mb-gutter-xs">
              [NAVIGATION]
            </span>
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  onNavigate(item.view, item.filter);
                  onClose();
                }}
                className={`w-full flex items-center justify-between px-gutter-md py-gutter-sm border transition-colors duration-state-change cursor-pointer ${
                  item.active
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-on-surface border-outline-variant hover:border-outline hover:text-primary'
                }`}
              >
                <span className="font-label text-label-lg uppercase">{item.label}</span>
                <span
                  className={`font-label text-label-sm tabular-nums ${
                    item.active ? 'text-primary-container' : 'text-on-surface-variant'
                  }`}
                >
                  {item.meta}
                </span>
              </button>
            ))}
          </nav>

          <div className="p-gutter-lg flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between mb-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [QUICK JUMP — LISTS]
              </span>
              <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                {lists.length}
              </span>
            </div>
            <div className="flex flex-col divide-y divide-outline-variant border border-outline-variant bg-surface">
              {lists.map((list) => {
                const m = computeListMetrics(list);
                return (
                  <button
                    key={list.id}
                    type="button"
                    onClick={() => {
                      onOpenList(list.id);
                      onClose();
                    }}
                    className="w-full px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm text-left hover:bg-surface-container-low transition-colors duration-state-change cursor-pointer"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className={`font-title text-body-md font-semibold truncate ${m.isSettled ? 'line-through text-on-surface-variant' : 'text-primary'}`}>
                        {list.title}
                      </span>
                      <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                        {m.tickedCount}/{m.totalCount} · {m.isSettled ? 'SETTLED' : list.direction === 'owe' ? 'I OWE' : 'OWED'}
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <span className="font-label text-label-sm text-on-surface tabular-nums">
                        {formatMoney(m.remainingAmount, settings.currency)}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-primary" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-gutter-lg border-t border-outline bg-surface flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenNewList();
            }}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm bg-primary text-on-primary border border-primary font-label text-label-lg uppercase hover:bg-primary-container hover:text-on-primary-container transition-colors duration-state-change cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>New Debt List</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onResetDemo();
              onClose();
            }}
            className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-xs bg-surface-card text-on-surface-variant border border-outline-variant font-label text-label-sm uppercase hover:text-primary hover:border-outline transition-colors duration-state-change cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restore Sample Ledger</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
