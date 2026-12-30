import { Landmark } from 'lucide-react';
import type { AggregateStats, DebtList, LedgerSettings, MonthlyDatum } from '../types';
import {
  computeListMetrics,
  formatMoney,
  formatShortTitleCaseDate,
  formatSignedMoney,
} from '../utils/ledger';
import { TicketBadge } from './TicketBadge';

interface BalanceViewProps {
  lists: DebtList[];
  stats: AggregateStats;
  monthly: MonthlyDatum[];
  settings: LedgerSettings;
  onToggleItem: (listId: string, itemId: string) => void;
  onOpenList: (listId: string) => void;
  onNavigateLists: () => void;
}

export function BalanceView({
  lists,
  stats,
  monthly,
  settings,
  onToggleItem,
  onOpenList,
  onNavigateLists,
}: BalanceViewProps) {
  // Active outgoing lists ("I Owe")
  const oweLists = lists
    .map((list) => ({ list, metrics: computeListMetrics(list) }))
    .filter(({ list, metrics }) => list.direction === 'owe' && !metrics.isSettled)
    .sort((a, b) => b.metrics.remainingAmount - a.metrics.remainingAmount);

  const totalOweItemsLeft = oweLists.reduce((acc, entry) => acc + entry.metrics.remainingCount, 0);

  // Incoming items ("Owed to Me") — show unchecked first, keep recently ticked items cleared in place
  const owedEntries = lists
    .filter((list) => list.direction === 'owed')
    .flatMap((list) =>
      list.items
        .filter((item) => !item.checked)
        .map((item) => ({ list, item })),
    )
    .sort((a, b) => b.item.amount - a.item.amount);

  const netLabel = formatSignedMoney(
    stats.netPosition,
    settings.currency,
    settings.showSignPrefix,
  );

  return (
    <>
      {/* Upper Band: Net Balance Summary Lockup & Owe vs Owed Ratio */}
      <section className="bg-surface px-gutter-md md:px-gutter-xl pt-gutter-md md:pt-gutter-xl pb-gutter-md md:pb-gutter-lg border-b border-outline">
        <div className="border-t-2 border-b-2 border-outline py-gutter-md md:py-gutter-lg px-gutter-md md:px-gutter-lg bg-surface-card flex flex-col gap-gutter-md md:gap-gutter-lg">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md md:gap-gutter-lg">
            <div className="flex flex-col gap-gutter-xs max-w-xl">
              <div className="flex items-start justify-between gap-gutter-sm lg:block">
                <span className="font-label text-label-sm md:text-label-md text-on-surface-variant uppercase">
                  <span className="hidden sm:inline">[NET LEDGER BALANCE — ALL ACTIVE LISTS]</span>
                  <span className="sm:hidden">[NET POSITION]</span>
                </span>
                <div className="lg:hidden">
                  <TicketBadge
                    compact
                    topLabel="NET LEDGER"
                    mainLabel={`${stats.overallPercentCleared}% CLEARED`}
                    icon={<Landmark className="w-3.5 h-3.5" />}
                  />
                </div>
              </div>

              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-primary tabular-nums text-balance">
                <span className="hidden sm:inline">{netLabel} net position</span>
                <span className="sm:hidden">{netLabel} net</span>
              </h1>

              <p className="hidden sm:block font-body text-body-md text-on-surface-variant text-pretty tabular-nums">
                Total outgoing obligations of{' '}
                <strong className="font-semibold text-on-surface">
                  {formatMoney(stats.totalOwe, settings.currency)}
                </strong>{' '}
                offset by{' '}
                <strong className="font-semibold text-success">
                  {formatMoney(stats.totalOwed, settings.currency)}
                </strong>{' '}
                owed back to you.
              </p>
            </div>

            <div className="hidden lg:flex items-center gap-gutter-xl">
              <div className="grid grid-cols-2 gap-gutter-lg border-l border-outline-variant pl-gutter-lg">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    [LIFETIME CLEARED]
                  </span>
                  <span className="font-headline text-headline-lg text-success tabular-nums">
                    {formatMoney(stats.lifetimeCleared, settings.currency)}
                  </span>
                </div>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    [NEXT SETTLEMENT]
                  </span>
                  <span className="font-headline text-headline-lg text-primary tabular-nums">
                    {stats.nextSettlementLabel}
                  </span>
                </div>
              </div>

              <TicketBadge
                topLabel="NET LEDGER"
                mainLabel={`${stats.overallPercentCleared}% CLEARED`}
                icon={<Landmark className="w-4 h-4" />}
                ariaLabel={`${stats.overallPercentCleared} percent cleared`}
              />
            </div>
          </div>

          {/* Proportional Owe vs. Owed Ledger Bar */}
          <div className="flex flex-col gap-gutter-xs pt-gutter-sm md:pt-gutter-md border-t border-outline-variant">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface uppercase tabular-nums">
                <span className="hidden sm:inline">
                  [I OWE: {formatMoney(stats.totalOwe, settings.currency)} · {stats.oweRatioPct}%]
                </span>
                <span className="sm:hidden">
                  OWE {formatMoney(stats.totalOwe, settings.currency)}
                </span>
              </span>
              <span className="font-label text-label-sm text-success uppercase tabular-nums">
                <span className="hidden sm:inline">
                  [OWED TO ME: {formatMoney(stats.totalOwed, settings.currency)} · {stats.owedRatioPct}%]
                </span>
                <span className="sm:hidden">
                  OWED {formatMoney(stats.totalOwed, settings.currency)}
                </span>
              </span>
            </div>
            <div className="w-full h-2.5 md:h-3 bg-surface-container border border-outline rounded-full overflow-hidden flex">
              <div
                className="h-full bg-primary transition-all duration-surface-enter"
                style={{ width: `${stats.oweRatioPct}%` }}
              />
              <div
                className="h-full bg-success transition-all duration-surface-enter"
                style={{ width: `${stats.owedRatioPct}%` }}
              />
            </div>
          </div>

          {/* Mobile secondary metrics */}
          <div className="lg:hidden grid grid-cols-2 gap-gutter-md pt-gutter-sm border-t border-outline-variant">
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [CLEARED]
              </span>
              <span className="font-headline text-headline-lg-mobile text-success tabular-nums">
                {formatMoney(stats.lifetimeCleared, settings.currency)}
              </span>
            </div>
            <div className="flex flex-col border-l border-outline-variant pl-gutter-md">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [NEXT DUE]
              </span>
              <span className="font-headline text-headline-lg-mobile text-primary tabular-nums">
                {stats.nextSettlementLabel}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Lower Band: Two-Column Balance Breakdown + Monthly Payoff Momentum */}
      <main className="flex-1 bg-surface-band px-gutter-md md:px-gutter-xl py-gutter-md md:py-gutter-xl flex flex-col gap-gutter-md md:gap-gutter-xl">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md md:gap-gutter-lg items-stretch">
          {/* Left Column: I Owe Breakdown */}
          <article className="bg-surface-card border border-outline p-gutter-md md:p-gutter-lg flex flex-col justify-between gap-gutter-md rounded-sm h-full">
            <div className="flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm border-b border-outline pb-gutter-sm">
                <div className="flex items-center gap-gutter-xs md:gap-gutter-sm">
                  <span className="font-label text-label-sm px-gutter-xs md:px-gutter-sm py-gutter-xs bg-warning-container text-on-warning-container uppercase">
                    OUTGOING
                  </span>
                  <h2 className="font-headline text-headline-md text-primary">I Owe</h2>
                </div>
                <span className="font-headline text-headline-md md:text-headline-lg text-primary tabular-nums">
                  {formatMoney(stats.totalOwe, settings.currency)}
                </span>
              </header>

              {oweLists.length === 0 ? (
                <div className="py-gutter-lg text-center">
                  <p className="font-body text-body-md text-on-surface-variant">
                    All outgoing debt lists are settled. Zero balance remaining.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-outline-variant">
                  {oweLists.map(({ list, metrics }) => {
                    const sharePct =
                      stats.totalOwe > 0
                        ? Math.round((metrics.remainingAmount / stats.totalOwe) * 1000) / 10
                        : 0;
                    const barWidth = Math.max(sharePct > 0 ? 4 : 0, Math.round(sharePct));
                    return (
                      <div key={list.id} className="py-gutter-sm md:py-gutter-md flex flex-col gap-gutter-xs">
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <button
                            type="button"
                            onClick={() => onOpenList(list.id)}
                            className="font-title text-title-md text-primary hover:underline text-left cursor-pointer"
                          >
                            {list.title}
                          </button>
                          <span className="font-headline text-headline-md text-primary tabular-nums shrink-0">
                            {formatMoney(metrics.remainingAmount, settings.currency)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-gutter-sm">
                          <span className="font-body text-body-md text-on-surface-variant">
                            {metrics.remainingCount} item{metrics.remainingCount === 1 ? '' : 's'} left
                            {metrics.nextItem
                              ? ` · ${metrics.nextItem.title} due ${formatShortTitleCaseDate(metrics.nextItem.dateLabel)}`
                              : ''}
                          </span>
                          <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums shrink-0">
                            {sharePct.toFixed(1)}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                          <div className="h-full bg-primary transition-all duration-surface-enter" style={{ width: `${barWidth}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <footer className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
                [{totalOweItemsLeft} UNPAID ITEM{totalOweItemsLeft === 1 ? '' : 'S'} TOTAL]
              </span>
              {oweLists[0] ? (
                <button
                  type="button"
                  onClick={() => onOpenList(oweLists[0].list.id)}
                  className="font-label text-label-md md:text-label-lg text-primary uppercase hover:underline cursor-pointer whitespace-nowrap"
                >
                  Inspect {oweLists[0].list.title} →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onNavigateLists}
                  className="font-label text-label-md md:text-label-lg text-primary uppercase hover:underline cursor-pointer whitespace-nowrap"
                >
                  View All Lists →
                </button>
              )}
            </footer>
          </article>

          {/* Right Column: Owed to Me Breakdown */}
          <article className="bg-surface-card border border-outline p-gutter-md md:p-gutter-lg flex flex-col justify-between gap-gutter-md rounded-sm h-full">
            <div className="flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm border-b border-outline pb-gutter-sm">
                <div className="flex items-center gap-gutter-xs md:gap-gutter-sm">
                  <span className="font-label text-label-sm px-gutter-xs md:px-gutter-sm py-gutter-xs bg-success-container text-on-success-container uppercase">
                    INCOMING
                  </span>
                  <h2 className="font-headline text-headline-md text-primary">Owed to Me</h2>
                </div>
                <span className="font-headline text-headline-md md:text-headline-lg text-success tabular-nums">
                  {settings.showSignPrefix && stats.totalOwed > 0 ? '+' : ''}
                  {formatMoney(stats.totalOwed, settings.currency)}
                </span>
              </header>

              {owedEntries.length === 0 ? (
                <div className="py-gutter-lg text-center">
                  <p className="font-body text-body-md text-on-surface-variant">
                    Every incoming reimbursement has been received and cleared.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-outline-variant">
                  {owedEntries.map(({ list, item }) => (
                    <div
                      key={item.id}
                      className="py-gutter-sm md:py-gutter-md flex items-center justify-between gap-gutter-md"
                    >
                      <div className="flex flex-col min-w-0">
                        <button
                          type="button"
                          onClick={() => onOpenList(list.id)}
                          className="font-title text-title-md text-primary hover:underline text-left truncate cursor-pointer"
                        >
                          {item.title}
                        </button>
                        <span className="font-body text-body-md text-on-surface-variant">
                          {list.title} · Due {formatShortTitleCaseDate(item.dateLabel)}
                        </span>
                      </div>

                      <div className="flex items-center gap-gutter-sm md:gap-gutter-md shrink-0">
                        <span className="font-headline text-headline-md text-success tabular-nums">
                          {settings.showSignPrefix ? '+' : ''}
                          {formatMoney(item.amount, settings.currency)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onToggleItem(list.id, item.id)}
                          className="px-gutter-sm py-gutter-xs bg-surface border border-outline font-label text-label-sm text-primary uppercase hover:bg-primary hover:text-on-primary transition-colors duration-state-change whitespace-nowrap cursor-pointer"
                        >
                          <span className="hidden sm:inline">Received</span>
                          <span className="sm:hidden">Got it</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <footer className="pt-gutter-sm border-t border-outline-variant flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
                [{owedEntries.length} PENDING REIMBURSEMENT{owedEntries.length === 1 ? '' : 'S'}]
              </span>
              <button
                type="button"
                onClick={onNavigateLists}
                className="font-label text-label-md md:text-label-lg text-primary uppercase hover:underline cursor-pointer whitespace-nowrap"
              >
                View All Lists →
              </button>
            </footer>
          </article>
        </div>

        {/* Monthly Payoff Momentum Strip */}
        <section className="bg-surface-card border border-outline p-gutter-md md:p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
          <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
            <h2 className="font-headline text-headline-md text-primary">Monthly Payoff Momentum</h2>
            <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
              <span className="hidden sm:inline">[Q1–Q2 2026 SETTLED TOTALS]</span>
              <span className="sm:hidden">[2026]</span>
            </span>
          </header>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter-sm md:gap-gutter-md">
            {monthly.map((entry, idx) => {
              const isCurrent = idx === monthly.length - 1;
              return (
                <div
                  key={entry.month}
                  className={`p-gutter-sm md:p-gutter-md flex flex-col gap-gutter-xs border ${
                    isCurrent
                      ? 'border-outline bg-surface-container-low'
                      : 'border-outline-variant bg-surface'
                  }`}
                >
                  <span
                    className={`font-label text-label-sm uppercase ${
                      isCurrent ? 'text-primary' : 'text-on-surface-variant'
                    }`}
                  >
                    [{entry.month} 2026{isCurrent ? ' · MTD' : ''}]
                  </span>
                  <span
                    className={`font-headline text-headline-md tabular-nums ${
                      entry.month === 'MAR' ? 'text-success' : 'text-primary'
                    }`}
                  >
                    {formatMoney(entry.amount, settings.currency)}
                  </span>
                  <span className="font-body text-body-md text-on-surface-variant">
                    {entry.note}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </>
  );
}
