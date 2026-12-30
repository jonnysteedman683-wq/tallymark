import { useState } from 'react';
import { ArrowUpDown, BadgeCheck, Plus } from 'lucide-react';
import type {
  AggregateStats,
  DebtList,
  FilterTab,
  LedgerSettings,
  MonthlyDatum,
  SortOption,
} from '../types';
import {
  computeListMetrics,
  formatMoney,
  getListFooterSummary,
  sortLists,
} from '../utils/ledger';
import { TicketBadge } from './TicketBadge';

interface OverviewViewProps {
  lists: DebtList[];
  stats: AggregateStats;
  monthly: MonthlyDatum[];
  settings: LedgerSettings;
  filter: FilterTab;
  sortBy: SortOption;
  onFilterChange: (filter: FilterTab) => void;
  onCycleSort: () => void;
  onToggleItem: (listId: string, itemId: string) => void;
  onSettleList: (listId: string) => void;
  onOpenList: (listId: string) => void;
  onOpenNewList: () => void;
}

const SORT_LABELS: Record<SortOption, string> = {
  due: 'Due Date',
  balance: 'Balance',
  progress: 'Progress',
};

export function OverviewView({
  lists,
  stats,
  monthly,
  settings,
  filter,
  sortBy,
  onFilterChange,
  onCycleSort,
  onToggleItem,
  onSettleList,
  onOpenList,
  onOpenNewList,
}: OverviewViewProps) {
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const sorted = sortLists(lists, sortBy);
  const filtered = sorted.filter((list) => {
    const m = computeListMetrics(list);
    if (filter === 'all') return true;
    if (filter === 'settled') return m.isSettled;
    return !m.isSettled && list.direction === filter;
  });

  // Top 3 active lists for the compact progress breakdown inside the chart card
  const breakdownLists = sorted
    .filter((l) => !computeListMetrics(l).isSettled)
    .slice(0, 3);

  // SVG chart scaling (max bar height = 74px inside 0..88 baseline)
  const maxMonthAmt = Math.max(...monthly.map((d) => d.amount), 840);
  const barColors = [
    'text-surface-container',
    'text-secondary-container',
    'text-secondary',
    'text-primary',
  ];
  const barXs = [20, 96, 172, 248];
  const points = monthly.map((d, idx) => {
    const h = Math.max(12, Math.round((d.amount / maxMonthAmt) * 74));
    const y = 88 - h;
    return { ...d, x: barXs[idx], cx: barXs[idx] + 18, y, h };
  });
  const polylinePoints = points.map((p) => `${p.cx},${p.y}`).join(' ');
  const activePoint =
    points.find((p) => p.month === hoveredMonth) ?? points[points.length - 1];

  const tabs: { id: FilterTab; label: string; mobileLabel: string }[] = [
    { id: 'all', label: `All Lists (${lists.length})`, mobileLabel: `All (${lists.length})` },
    { id: 'owe', label: `I Owe (${stats.activeOweCount})`, mobileLabel: 'I Owe' },
    { id: 'owed', label: `Owed to Me (${stats.activeOwedCount})`, mobileLabel: 'Owed' },
    { id: 'settled', label: `Settled (${stats.settledListCount})`, mobileLabel: 'Settled' },
  ];

  const netHeadlinePrefix =
    settings.showSignPrefix && stats.netPosition > 0 ? '+' : '';

  return (
    <>
      {/* Upper Band: Rule-Bounded Summary Lockup & Tilted Notched Ticket-Stub Badge */}
      <section className="bg-surface px-gutter-md md:px-gutter-xl pt-gutter-md md:pt-gutter-xl pb-gutter-md md:pb-gutter-lg border-b border-outline">
        <div className="border-t-2 border-b-2 border-outline py-gutter-md md:py-gutter-lg px-gutter-md md:px-gutter-lg bg-surface-card relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md md:gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs max-w-xl">
            <div className="flex items-start justify-between gap-gutter-sm lg:block">
              <span className="font-label text-label-sm md:text-label-md text-on-surface-variant uppercase">
                <span className="hidden sm:inline">[ALL LISTS OVERVIEW — PAYOFF MOMENTUM]</span>
                <span className="sm:hidden">[ALL LISTS OVERVIEW]</span>
              </span>
              <div className="lg:hidden">
                <TicketBadge
                  compact
                  topLabel="NO. 042"
                  mainLabel={`${stats.overallPercentCleared}% CLEARED`}
                  icon={<BadgeCheck className="w-3.5 h-3.5" />}
                  ariaLabel={`${stats.overallPercentCleared} percent cleared`}
                />
              </div>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-primary text-balance tabular-nums">
              {netHeadlinePrefix}
              {formatMoney(stats.netRemainingAbs, settings.currency)} net remaining
            </h1>

            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              <span className="hidden sm:inline">
                You owe{' '}
                <strong className="font-semibold text-on-surface tabular-nums">
                  {formatMoney(stats.totalOwe, settings.currency)}
                </strong>{' '}
                across {stats.activeOweCount} list{stats.activeOweCount === 1 ? '' : 's'} and are
                owed{' '}
                <strong className="font-semibold text-success tabular-nums">
                  {formatMoney(stats.totalOwed, settings.currency)}
                </strong>{' '}
                across {stats.activeOwedCount} list{stats.activeOwedCount === 1 ? '' : 's'}.
              </span>
              <span className="sm:hidden">
                Owe{' '}
                <strong className="font-semibold text-on-surface tabular-nums">
                  {formatMoney(stats.totalOwe, settings.currency)}
                </strong>{' '}
                · Owed{' '}
                <strong className="font-semibold text-success tabular-nums">
                  {formatMoney(stats.totalOwed, settings.currency)}
                </strong>
              </span>
            </p>
          </div>

          {/* Right Metric Strip + Tilted Notched Ticket-Stub Badge */}
          <div className="flex items-center justify-between lg:justify-end gap-gutter-lg xl:gap-gutter-xl pt-gutter-sm lg:pt-0 border-t lg:border-t-0 border-outline-variant">
            <div className="grid grid-cols-2 gap-gutter-md lg:gap-gutter-lg lg:border-l lg:border-outline-variant lg:pl-gutter-lg w-full lg:w-auto">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [ACTIVE LISTS]
                </span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-primary tabular-nums">
                  {String(stats.activeListCount).padStart(2, '0')}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs border-l lg:border-l-0 border-outline-variant pl-gutter-md lg:pl-0">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [ITEMS TICKED]
                </span>
                <span className="font-headline text-headline-lg-mobile md:text-headline-lg text-primary tabular-nums">
                  {stats.activeItemsTicked}/{stats.activeItemsTotal}
                </span>
              </div>
            </div>

            <div className="hidden lg:block">
              <TicketBadge
                topLabel="NO. 042"
                mainLabel={`${stats.overallPercentCleared}% CLEARED`}
                icon={<BadgeCheck className="w-4 h-4" />}
                ariaLabel={`${stats.overallPercentCleared} percent cleared`}
              />
            </div>
          </div>

          {/* Compact Mobile Progress & Ratio inside lockup (matches Mobile HTML) */}
          <div className="lg:hidden flex flex-col gap-gutter-md pt-gutter-sm border-t border-outline-variant">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [OVERALL PAYOFF]
                </span>
                <span className="font-label text-label-sm text-primary uppercase tabular-nums">
                  {stats.overallPercentCleared}% CLEARED
                </span>
              </div>
              <div
                className="w-full h-2.5 bg-surface-container border border-outline-variant rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={stats.overallPercentCleared}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Overall payoff progress"
              >
                <div
                  className="h-full bg-primary rounded-full transition-transform duration-surface-enter"
                  style={{ width: `${stats.overallPercentCleared}%` }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-outline-variant">
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [BALANCE RATIO]
                </span>
                <span className="font-label text-label-sm text-on-surface tabular-nums">
                  {stats.oweRatioPct}% OWE · {stats.owedRatioPct}% OWED
                </span>
              </div>
              <div className="w-full h-2.5 bg-surface-container border border-outline-variant rounded-full overflow-hidden flex">
                <div className="h-full bg-warning" style={{ width: `${stats.oweRatioPct}%` }} />
                <div className="h-full bg-primary" style={{ width: `${stats.owedRatioPct}%` }} />
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-outline-variant">
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [PAYOFF TREND]
                </span>
                <span className="font-label text-label-sm text-primary uppercase tabular-nums">
                  +{formatMoney(activePoint.amount, settings.currency)} {activePoint.month}
                </span>
              </div>
              <svg
                viewBox="0 0 320 112"
                className="w-full h-20 overflow-visible"
                role="img"
                aria-label="Monthly payoff momentum from January to April"
              >
                <line
                  x1="0"
                  y1="88"
                  x2="320"
                  y2="88"
                  className="text-outline-variant"
                  stroke="currentColor"
                  strokeWidth="1"
                />
                {points.map((p, idx) => (
                  <rect
                    key={p.month}
                    x={p.x}
                    y={p.y}
                    width="36"
                    height={p.h}
                    className={barColors[idx]}
                    fill="currentColor"
                  />
                ))}
                <polyline
                  points={polylinePoints}
                  fill="none"
                  className="text-primary"
                  stroke="currentColor"
                  strokeWidth="2"
                />
                {points.map((p, idx) => (
                  <circle
                    key={`c-${p.month}`}
                    cx={p.cx}
                    cy={p.y}
                    r={idx === 3 ? 4 : 3}
                    className="text-primary"
                    fill="currentColor"
                  />
                ))}
                {points.map((p, idx) => (
                  <text
                    key={`t-${p.month}`}
                    x={p.cx}
                    y="104"
                    textAnchor="middle"
                    className={`font-label text-[11px] ${idx === 3 ? 'text-primary' : 'text-on-surface-variant'}`}
                    fill="currentColor"
                  >
                    {p.month}
                  </text>
                ))}
              </svg>
            </div>
          </div>
        </div>

        {/* Desktop Graphs & Progress Bars Strip */}
        <div className="hidden lg:grid grid-cols-12 gap-gutter-lg mt-gutter-lg">
          {/* Overall Payoff & Balance Split Progress Bars */}
          <div className="col-span-5 bg-surface-card border border-outline p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [OVERALL PAYOFF PROGRESS]
                </span>
                <span className="font-label text-label-md text-primary uppercase tabular-nums">
                  {stats.overallPercentCleared}% · {stats.activeItemsTicked}/{stats.activeItemsTotal} TICKED
                </span>
              </div>
              <div
                className="w-full h-3 bg-surface-container border border-outline-variant rounded-full overflow-hidden"
                role="progressbar"
                aria-valuenow={stats.overallPercentCleared}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Overall payoff progress"
              >
                <div
                  className="h-full bg-primary rounded-full transition-all duration-surface-enter"
                  style={{ width: `${stats.overallPercentCleared}%` }}
                />
              </div>
              <div className="flex items-center justify-between font-label text-label-sm text-on-surface-variant tabular-nums">
                <span>0%</span>
                <span>25%</span>
                <span>50%</span>
                <span>75%</span>
                <span>100%</span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-outline-variant">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [DEBT VS. OWED RATIO]
                </span>
                <span className="font-label text-label-sm text-on-surface tabular-nums">
                  {stats.oweRatioPct}% / {stats.owedRatioPct}%
                </span>
              </div>
              <div className="w-full h-3 bg-surface-container border border-outline-variant rounded-full overflow-hidden flex">
                <div
                  className="h-full bg-warning transition-all duration-surface-enter"
                  style={{ width: `${stats.oweRatioPct}%` }}
                  title={`I Owe: ${formatMoney(stats.totalOwe, settings.currency)} (${stats.oweRatioPct}%)`}
                />
                <div
                  className="h-full bg-primary transition-all duration-surface-enter"
                  style={{ width: `${stats.owedRatioPct}%` }}
                  title={`Owed to Me: ${formatMoney(stats.totalOwed, settings.currency)} (${stats.owedRatioPct}%)`}
                />
              </div>
              <div className="flex items-center justify-between font-label text-label-sm tabular-nums">
                <span className="inline-flex items-center gap-gutter-xs text-warning">
                  <span className="w-2 h-2 bg-warning inline-block" aria-hidden="true" />
                  <span>I OWE {formatMoney(stats.totalOwe, settings.currency)}</span>
                </span>
                <span className="inline-flex items-center gap-gutter-xs text-primary">
                  <span className="w-2 h-2 bg-primary inline-block" aria-hidden="true" />
                  <span>OWED {formatMoney(stats.totalOwed, settings.currency)}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Monthly Payoff Momentum & List Distribution Graph */}
          <div className="col-span-7 bg-surface-card border border-outline p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [MONTHLY PAYOFF MOMENTUM — 2026]
              </span>
              <span className="font-label text-label-sm text-primary uppercase tabular-nums">
                +{formatMoney(activePoint.amount, settings.currency)} CLEARED IN {activePoint.month}
              </span>
            </div>

            <div className="grid grid-cols-12 gap-gutter-md items-end">
              {/* SVG Bar + Trend Line Chart */}
              <div className="col-span-7">
                <svg
                  viewBox="0 0 320 112"
                  className="w-full h-28 overflow-visible"
                  role="img"
                  aria-label="Monthly payoff momentum from January to April 2026"
                >
                  <line
                    x1="0"
                    y1="88"
                    x2="320"
                    y2="88"
                    className="text-outline-variant"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                  <line
                    x1="0"
                    y1="48"
                    x2="320"
                    y2="48"
                    className="text-outline-variant"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <line
                    x1="0"
                    y1="12"
                    x2="320"
                    y2="12"
                    className="text-outline-variant"
                    stroke="currentColor"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />

                  {points.map((p, idx) => (
                    <g
                      key={p.month}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredMonth(p.month)}
                      onMouseLeave={() => setHoveredMonth(null)}
                      onClick={() => setHoveredMonth(p.month === hoveredMonth ? null : p.month)}
                    >
                      <rect
                        x={p.x - 4}
                        y={0}
                        width="44"
                        height="110"
                        fill="transparent"
                      />
                      <rect
                        x={p.x}
                        y={p.y}
                        width="36"
                        height={p.h}
                        className={`${
                          activePoint.month === p.month ? 'text-primary' : barColors[idx]
                        } transition-colors duration-state-change`}
                        fill="currentColor"
                      />
                    </g>
                  ))}

                  <polyline
                    points={polylinePoints}
                    fill="none"
                    className="text-primary pointer-events-none"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  {points.map((p) => (
                    <circle
                      key={`pt-${p.month}`}
                      cx={p.cx}
                      cy={p.y}
                      r={activePoint.month === p.month ? 4.5 : 3}
                      className="text-primary pointer-events-none"
                      fill="currentColor"
                    />
                  ))}

                  {points.map((p) => (
                    <text
                      key={`lbl-${p.month}`}
                      x={p.cx}
                      y="104"
                      textAnchor="middle"
                      className={`font-label text-[11px] pointer-events-none ${
                        activePoint.month === p.month ? 'text-primary font-bold' : 'text-on-surface-variant'
                      }`}
                      fill="currentColor"
                    >
                      {p.month}
                    </text>
                  ))}
                </svg>
              </div>

              {/* Compact List Progress Breakdown */}
              <div className="col-span-5 flex flex-col gap-gutter-xs border-l border-outline-variant pl-gutter-md">
                {breakdownLists.length === 0 ? (
                  <span className="font-label text-label-sm text-on-surface-variant">
                    All active lists cleared.
                  </span>
                ) : (
                  breakdownLists.map((list, idx) => {
                    const m = computeListMetrics(list);
                    return (
                      <button
                        key={list.id}
                        type="button"
                        onClick={() => onOpenList(list.id)}
                        className={`flex flex-col gap-gutter-xs text-left group cursor-pointer ${
                          idx > 0 ? 'mt-gutter-xs' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-gutter-xs w-full">
                          <span className="font-label text-label-sm text-on-surface-variant group-hover:text-primary truncate transition-colors duration-state-change">
                            {list.title.replace(' Group', '')}
                          </span>
                          <span className="font-label text-label-sm text-primary tabular-nums shrink-0">
                            {m.percentCleared}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-surface-container rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary transition-all duration-surface-enter"
                            style={{ width: `${m.percentCleared}%` }}
                          />
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Hanging Tabs + Sort Controls */}
        <div className="flex flex-wrap items-end justify-between gap-gutter-sm md:gap-gutter-md mt-gutter-md md:mt-gutter-lg">
          <div role="tablist" aria-label="Filter debt lists" className="flex items-center overflow-x-auto no-scrollbar max-w-full">
            {tabs.map((tab, idx) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onFilterChange(tab.id)}
                  className={`shrink-0 px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm border-outline rounded-sm transition-colors duration-state-change whitespace-nowrap cursor-pointer ${
                    idx === 0 ? 'border' : 'border-t border-b border-r'
                  } ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-card text-on-surface-variant hover:bg-surface-container-low hover:text-primary'
                  }`}
                >
                  <span className="hidden sm:inline font-label text-label-lg uppercase">
                    {tab.label}
                  </span>
                  <span className="sm:hidden font-label text-label-md uppercase">
                    {tab.mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-gutter-sm">
            <span className="hidden md:inline font-label text-label-sm text-on-surface-variant uppercase">
              [SORT PRIORITY]
            </span>
            <button
              type="button"
              onClick={onCycleSort}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-xs md:py-gutter-sm bg-surface-card text-primary border border-outline rounded-sm hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="font-label text-label-md uppercase">{SORT_LABELS[sortBy]}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Lower Band: Warm Ledger Sheet with Compact Ledger Rows */}
      <main className="flex-1 bg-surface-band px-gutter-md md:px-gutter-xl py-gutter-md md:py-gutter-xl">
        <div className="flex flex-col gap-gutter-md">
          {filtered.length === 0 ? (
            <div className="bg-surface-card border border-outline p-gutter-xl flex flex-col items-center justify-center gap-gutter-md text-center">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [NO MATCHING LISTS]
              </span>
              <h2 className="font-headline text-headline-md text-primary">
                {filter === 'settled'
                  ? 'No settled lists in archive yet'
                  : 'No debt lists in this view'}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant max-w-md">
                {filter === 'settled'
                  ? 'Once every item inside a list is ticked off, it automatically appears here.'
                  : 'Create a new debt list to start tracking outgoing payments or incoming IOUs.'}
              </p>
              <div className="flex items-center gap-gutter-sm">
                {filter !== 'all' && (
                  <button
                    type="button"
                    onClick={() => onFilterChange('all')}
                    className="px-gutter-lg py-gutter-sm bg-surface text-primary border border-outline font-label text-label-lg uppercase hover:bg-surface-container-low cursor-pointer"
                  >
                    Show All Lists
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenNewList}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-primary text-on-primary border border-primary font-label text-label-lg uppercase hover:bg-primary-container hover:text-on-primary-container cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Debt List</span>
                </button>
              </div>
            </div>
          ) : (
            filtered.map((list) => {
              const m = computeListMetrics(list);
              const isOwed = list.direction === 'owed';
              const previewItems = (() => {
                const flagged = list.items.filter((i) => i.showInOverview);
                if (flagged.length > 0) return flagged;
                return list.items.slice(0, 3);
              })();

              // Compact settled row (matches Row 5 of All Lists Overview HTML)
              if (m.isSettled) {
                return (
                  <article
                    key={list.id}
                    className="bg-surface-container-low border border-outline-variant p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-sm rounded-sm"
                  >
                    <header className="grid grid-cols-1 md:grid-cols-12 items-start md:items-center gap-gutter-sm md:gap-gutter-md">
                      <div className="md:col-span-5 flex items-center gap-gutter-sm min-w-0">
                        <span className="font-label text-label-sm px-gutter-sm py-gutter-xs bg-success-container text-on-success-container uppercase shrink-0">
                          SETTLED
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenList(list.id)}
                          className="font-title text-title-md md:text-title-lg text-on-surface line-through hover:text-primary text-left truncate cursor-pointer"
                        >
                          {list.title}
                        </button>
                      </div>
                      <div className="md:col-span-3 flex items-center gap-gutter-sm">
                        <div className="flex-1 h-2.5 bg-surface-container border border-outline-variant rounded-full overflow-hidden">
                          <div className="h-full bg-success" style={{ width: '100%' }} />
                        </div>
                        <span className="font-label text-label-sm text-primary uppercase tabular-nums shrink-0">
                          100% [{m.tickedCount}/{m.totalCount}]
                        </span>
                      </div>
                      <div className="hidden md:block md:col-span-2 text-right">
                        <span className="font-label text-label-sm text-on-surface uppercase tabular-nums">
                          [{list.settledDateLabel ?? list.dueLabel}]
                        </span>
                      </div>
                      <div className="md:col-span-2 flex items-center justify-between md:justify-end">
                        <span className="md:hidden font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
                          [{list.settledDateLabel ?? list.dueLabel}]
                        </span>
                        <span className="font-headline text-headline-md text-on-surface-variant tabular-nums">
                          {formatMoney(0, settings.currency)}
                        </span>
                      </div>
                    </header>
                  </article>
                );
              }

              const balanceDisplay =
                isOwed && settings.showSignPrefix
                  ? `+${formatMoney(m.remainingAmount, settings.currency)}`
                  : formatMoney(m.remainingAmount, settings.currency);

              const gridColsClass =
                previewItems.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3';

              return (
                <article
                  key={list.id}
                  className="bg-surface-card border border-outline p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-sm md:gap-gutter-md rounded-sm"
                >
                  <header className="grid grid-cols-1 md:grid-cols-12 items-start md:items-center gap-gutter-sm md:gap-gutter-md border-b border-outline-variant pb-gutter-sm">
                    <div className="md:col-span-5 flex items-center justify-between md:justify-start gap-gutter-sm min-w-0">
                      <div className="flex flex-col md:flex-row md:items-center gap-gutter-xs md:gap-gutter-sm min-w-0">
                        <span
                          className={`self-start md:self-auto font-label text-label-sm px-gutter-sm py-gutter-xs uppercase shrink-0 whitespace-nowrap ${
                            isOwed
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-warning-container text-on-warning-container'
                          }`}
                        >
                          {isOwed ? 'OWED TO ME' : 'I OWE'}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenList(list.id)}
                          className="font-title text-title-lg text-primary hover:underline text-left truncate cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {list.title}
                        </button>
                      </div>
                      <span
                        className={`md:hidden font-headline text-headline-md tabular-nums shrink-0 ${
                          isOwed ? 'text-success' : 'text-primary'
                        }`}
                      >
                        {balanceDisplay}
                      </span>
                    </div>

                    <div className="md:col-span-3 flex items-center gap-gutter-sm">
                      <div className="flex-1 h-2.5 bg-surface-container border border-outline-variant rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-surface-enter ${
                            isOwed ? 'bg-success' : 'bg-primary'
                          }`}
                          style={{ width: `${m.percentCleared}%` }}
                        />
                      </div>
                      <span className="font-label text-label-sm text-primary uppercase tabular-nums shrink-0">
                        {m.percentCleared}% [{m.tickedCount}/{m.totalCount}]
                      </span>
                    </div>

                    <div className="hidden md:block md:col-span-2 text-right">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
                        [{list.dueLabel === 'MONTHLY' ? 'MONTHLY' : `DUE ${list.dueLabel}`}]
                      </span>
                    </div>

                    <div className="hidden md:block md:col-span-2 text-right">
                      <span
                        className={`font-headline text-headline-md tabular-nums ${
                          isOwed ? 'text-success' : 'text-primary'
                        }`}
                      >
                        {balanceDisplay}
                      </span>
                    </div>
                  </header>

                  {/* Tickable Items Preview */}
                  {previewItems.length > 0 && (
                    <fieldset className={`grid grid-cols-1 ${gridColsClass} gap-gutter-sm md:gap-gutter-md`}>
                      <legend className="sr-only">{list.title} items</legend>
                      {previewItems.map((item) => {
                        const shortLabel = item.title.replace('Minimum', 'Min').replace('Tranche B', 'Tranche');
                        return (
                          <label
                            key={item.id}
                            className="inline-flex items-center justify-between gap-gutter-sm p-gutter-sm border border-outline-variant bg-surface hover:bg-surface-container-low cursor-pointer transition-colors duration-state-change min-w-0"
                          >
                            <span className="inline-flex items-center gap-gutter-sm min-w-0">
                              <input
                                type="checkbox"
                                checked={item.checked}
                                onChange={() => onToggleItem(list.id, item.id)}
                                className="ledger-checkbox"
                              />
                              <span
                                className={`font-body text-body-md truncate ${
                                  item.checked
                                    ? 'text-on-surface-variant line-through'
                                    : 'text-on-surface'
                                }`}
                              >
                                {shortLabel}
                              </span>
                            </span>
                            <span className="font-label text-label-sm text-on-surface-variant tabular-nums shrink-0">
                              {formatMoney(item.amount, settings.currency)}
                            </span>
                          </label>
                        );
                      })}
                    </fieldset>
                  )}

                  <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
                    <span className="font-body text-body-md text-on-surface-variant">
                      {getListFooterSummary(list, settings)}
                    </span>
                    <div className="flex items-center gap-gutter-md">
                      <button
                        type="button"
                        onClick={() => onOpenList(list.id)}
                        className="font-label text-label-sm text-on-surface-variant uppercase hover:text-primary hover:underline cursor-pointer whitespace-nowrap"
                      >
                        Open List →
                      </button>
                      <button
                        type="button"
                        onClick={() => onSettleList(list.id)}
                        className="font-label text-label-lg text-primary uppercase hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer whitespace-nowrap"
                      >
                        Mark Settled
                      </button>
                    </div>
                  </footer>
                </article>
              );
            })
          )}
        </div>
      </main>
    </>
  );
}
