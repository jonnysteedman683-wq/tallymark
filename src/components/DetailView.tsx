import { useState } from 'react';
import { BadgeCheck, CheckCheck, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { DebtList, DetailFilterTab, LedgerSettings } from '../types';
import { computeListMetrics, formatMoney, getNextDueDisplay } from '../utils/ledger';
import { TicketBadge } from './TicketBadge';

interface DetailViewProps {
  list: DebtList;
  settings: LedgerSettings;
  onToggleItem: (listId: string, itemId: string) => void;
  onDeleteItem: (listId: string, itemId: string) => void;
  onSettleList: (listId: string) => void;
  onReopenList: (listId: string) => void;
  onOpenAddItem: () => void;
  onRequestDeleteList: (listId: string) => void;
}

export function DetailView({
  list,
  settings,
  onToggleItem,
  onDeleteItem,
  onSettleList,
  onReopenList,
  onOpenAddItem,
  onRequestDeleteList,
}: DetailViewProps) {
  const [itemFilter, setItemFilter] = useState<DetailFilterTab>('all');
  const m = computeListMetrics(list);
  const isOwed = list.direction === 'owed';

  const visibleItems = list.items.filter((item) => {
    if (itemFilter === 'all') return true;
    if (itemFilter === 'remaining') return !item.checked;
    return item.checked;
  });

  const tabs: { id: DetailFilterTab; label: string }[] = [
    { id: 'all', label: `All Items (${m.totalCount})` },
    { id: 'remaining', label: `Remaining (${m.remainingCount})` },
    { id: 'ticked', label: `Ticked (${m.tickedCount})` },
  ];

  return (
    <>
      {/* Upper Band: Rule-Bounded List Summary & Progress */}
      <section className="bg-surface px-gutter-md md:px-gutter-xl pt-gutter-md md:pt-gutter-xl pb-gutter-md md:pb-gutter-lg border-b border-outline">
        <div className="border-t-2 border-b-2 border-outline py-gutter-md md:py-gutter-lg px-gutter-md md:px-gutter-lg bg-surface-card flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md md:gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs max-w-xl">
            <div className="flex items-start justify-between gap-gutter-sm lg:block">
              <span className="font-label text-label-sm md:text-label-md text-on-surface-variant uppercase tabular-nums">
                [LIST #{list.listNumber} — {m.isSettled ? `SETTLED ${list.settledDateLabel ?? 'TODAY'}` : `DUE ${list.dueFullLabel}`}]
              </span>
              <div className="lg:hidden">
                <TicketBadge
                  compact
                  topLabel={`LIST ${list.listNumber}`}
                  mainLabel={`${m.percentCleared}% CLEARED`}
                  icon={<BadgeCheck className="w-3.5 h-3.5" />}
                />
              </div>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-primary tabular-nums text-balance">
              {formatMoney(m.remainingAmount, settings.currency)} remaining
            </h1>

            <p className="font-body text-body-md text-on-surface-variant text-pretty tabular-nums">
              <strong className="font-semibold text-on-surface">
                {formatMoney(m.paidAmount, settings.currency)}
              </strong>{' '}
              {isOwed ? 'received' : 'paid'} of{' '}
              <strong className="font-semibold text-on-surface">
                {formatMoney(m.totalAmount, settings.currency)}
              </strong>{' '}
              total across {m.totalCount} scheduled item{m.totalCount === 1 ? '' : 's'}.
            </p>
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-gutter-lg xl:gap-gutter-xl pt-gutter-sm lg:pt-0 border-t lg:border-t-0 border-outline-variant">
            <div className="grid grid-cols-2 gap-gutter-md lg:gap-gutter-lg lg:border-l lg:border-outline-variant lg:pl-gutter-lg w-full lg:w-auto">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [TICKED]
                </span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-primary tabular-nums">
                  {m.tickedCount}/{m.totalCount}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs border-l lg:border-l-0 border-outline-variant pl-gutter-md lg:pl-0">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [NEXT DUE]
                </span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-primary tabular-nums">
                  {getNextDueDisplay(list)}
                </span>
              </div>
            </div>

            <div className="hidden lg:block">
              <TicketBadge
                topLabel={`LIST ${list.listNumber}`}
                mainLabel={`${m.percentCleared}% CLEARED`}
                icon={<BadgeCheck className="w-4 h-4" />}
                ariaLabel={`${m.percentCleared} percent cleared`}
              />
            </div>
          </div>
        </div>

        {/* Progress Track + Hanging Filter Tabs + Mark All Settled */}
        <div className="flex flex-col gap-gutter-md mt-gutter-md md:mt-gutter-lg">
          <div className="flex flex-col sm:flex-row sm:items-center gap-gutter-xs sm:gap-gutter-md">
            <div className="flex-1 h-2.5 bg-surface-container border border-outline rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-surface-enter"
                style={{ width: `${m.percentCleared}%` }}
              />
            </div>
            <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums shrink-0">
              [{formatMoney(m.paidAmount, settings.currency)} / {formatMoney(m.totalAmount, settings.currency)}{' '}
              {isOwed ? 'RECEIVED' : 'PAID'}]
            </span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-gutter-sm md:gap-gutter-md">
            <div role="tablist" aria-label="Filter list items" className="flex items-center overflow-x-auto no-scrollbar">
              {tabs.map((tab, idx) => {
                const active = itemFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setItemFilter(tab.id)}
                    className={`shrink-0 px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm border-outline rounded-sm transition-colors duration-state-change whitespace-nowrap cursor-pointer ${
                      idx === 0 ? 'border' : 'border-t border-b border-r'
                    } ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-card text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                    }`}
                  >
                    <span className="font-label text-label-md md:text-label-lg uppercase">
                      {tab.label}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-gutter-sm">
              {m.isSettled ? (
                <button
                  type="button"
                  onClick={() => onReopenList(list.id)}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs md:py-gutter-sm bg-surface-card text-primary border border-outline rounded-sm hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span className="font-label text-label-md uppercase">Reopen List</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onSettleList(list.id)}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs md:py-gutter-sm bg-surface-card text-primary border border-outline rounded-sm hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change whitespace-nowrap cursor-pointer"
                >
                  <CheckCheck className="w-4 h-4" aria-hidden="true" />
                  <span className="font-label text-label-md uppercase">Mark All Settled</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onRequestDeleteList(list.id)}
                aria-label="Delete this list"
                className="inline-flex items-center justify-center px-gutter-sm py-gutter-xs md:py-gutter-sm bg-surface-card text-on-surface-variant border border-outline-variant hover:border-error hover:text-error transition-colors duration-state-change cursor-pointer"
                title="Delete list"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Lower Band: Warm Ledger Sheet with Detailed Tick List Rows */}
      <main className="flex-1 bg-surface-band px-gutter-md md:px-gutter-xl py-gutter-md md:py-gutter-xl">
        <div className="bg-surface-card border border-outline rounded-sm">
          {/* Desktop Table Column Header */}
          <div className="hidden md:grid grid-cols-12 items-center gap-gutter-md px-gutter-lg py-gutter-sm border-b border-outline bg-surface-container-low">
            <div className="col-span-5">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [DEBT ITEM &amp; NOTE]
              </span>
            </div>
            <div className="col-span-2">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [STATUS]
              </span>
            </div>
            <div className="col-span-2">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [DUE / PAID DATE]
              </span>
            </div>
            <div className="col-span-2 text-right">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [AMOUNT]
              </span>
            </div>
            <div className="col-span-1 text-right">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [ACT]
              </span>
            </div>
          </div>

          {visibleItems.length === 0 ? (
            <div className="p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [NO ITEMS MATCH FILTER]
              </span>
              <p className="font-body text-body-md text-on-surface-variant">
                {itemFilter === 'remaining'
                  ? 'Every scheduled item in this list has been ticked off.'
                  : itemFilter === 'ticked'
                    ? 'No items have been ticked off yet.'
                    : 'Add your first debt item to start tracking this list.'}
              </p>
              <button
                type="button"
                onClick={onOpenAddItem}
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-primary text-on-primary border border-primary font-label text-label-lg uppercase hover:bg-primary-container hover:text-on-primary-container cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Debt Item</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-outline-variant">
              {visibleItems.map((item) => {
                const statusBadge = item.checked
                  ? { label: 'TICKED', cls: 'bg-success-container text-on-success-container' }
                  : item.dueSoon
                    ? { label: 'DUE SOON', cls: 'bg-warning-container text-on-warning-container' }
                    : { label: 'SCHEDULED', cls: 'bg-surface-container text-on-surface' };

                return (
                  <div
                    key={item.id}
                    className={`grid grid-cols-1 md:grid-cols-12 items-start md:items-center gap-gutter-sm md:gap-gutter-md px-gutter-md md:px-gutter-lg py-gutter-md transition-colors duration-state-change group ${
                      item.checked ? 'bg-surface-container-low/50' : 'hover:bg-surface-container-low'
                    }`}
                  >
                    {/* Title & Note */}
                    <label className="md:col-span-5 flex items-start gap-gutter-md cursor-pointer min-w-0">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => onToggleItem(list.id, item.id)}
                        className="ledger-checkbox mt-1"
                      />
                      <div className="flex flex-col min-w-0">
                        <span
                          className={`font-title text-title-md ${
                            item.checked ? 'text-on-surface-variant line-through' : 'text-primary'
                          }`}
                        >
                          {item.title}
                        </span>
                        <span className="font-body text-body-md text-on-surface-variant">
                          {item.note}
                        </span>
                      </div>
                    </label>

                    {/* Status */}
                    <div className="md:col-span-2 flex items-center justify-between md:justify-start pl-8 md:pl-0">
                      <span
                        className={`font-label text-label-sm px-gutter-sm py-gutter-xs uppercase whitespace-nowrap ${statusBadge.cls}`}
                      >
                        {statusBadge.label}
                      </span>
                      <span className="md:hidden font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
                        {item.dateLabel}
                      </span>
                    </div>

                    {/* Date (desktop) */}
                    <div className="hidden md:block md:col-span-2">
                      <span className="font-label text-label-md text-on-surface-variant uppercase tabular-nums">
                        {item.dateLabel}
                      </span>
                    </div>

                    {/* Amount */}
                    <div className="md:col-span-2 flex items-center justify-between md:justify-end pl-8 md:pl-0">
                      <span
                        className={`font-headline text-headline-md tabular-nums ${
                          item.checked ? 'text-on-surface-variant line-through' : 'text-primary'
                        }`}
                      >
                        {formatMoney(item.amount, settings.currency)}
                      </span>

                      <div className="md:hidden flex items-center gap-gutter-sm">
                        <button
                          type="button"
                          onClick={() => onToggleItem(list.id, item.id)}
                          className={`font-label text-label-sm uppercase px-gutter-sm py-gutter-xs border cursor-pointer ${
                            item.checked
                              ? 'border-success text-success bg-success-container'
                              : 'border-outline text-primary bg-surface'
                          }`}
                        >
                          {item.checked ? 'DONE' : isOwed ? 'Got it' : 'Pay'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteItem(list.id, item.id)}
                          aria-label={`Remove ${item.title}`}
                          className="p-1 text-on-surface-variant hover:text-error cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Action (desktop) */}
                    <div className="hidden md:flex md:col-span-1 items-center justify-end gap-gutter-xs">
                      {item.checked ? (
                        <button
                          type="button"
                          onClick={() => onToggleItem(list.id, item.id)}
                          className="font-label text-label-sm text-success uppercase hover:underline cursor-pointer"
                          title="Click to un-tick"
                        >
                          DONE
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleItem(list.id, item.id)}
                          className="font-label text-label-sm text-primary uppercase hover:underline cursor-pointer"
                        >
                          {isOwed ? 'Rec' : 'Pay'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteItem(list.id, item.id)}
                        aria-label={`Remove ${item.title}`}
                        className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 text-on-surface-variant hover:text-error transition-opacity duration-state-change cursor-pointer ml-1"
                        title="Delete item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </>
  );
}
