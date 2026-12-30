import type {
  AggregateStats,
  CurrencyCode,
  DebtList,
  LedgerSettings,
  ListMetrics,
  MonthlyDatum,
  SortOption,
} from '../types';
import { HISTORICAL_MONTHS } from '../data/seed';

const CURRENCY_CONFIG: Record<CurrencyCode, { symbol: string; locale: string; label: string }> = {
  USD: { symbol: '$', locale: 'en-US', label: 'USD ($)' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
  CAD: { symbol: 'CA$', locale: 'en-CA', label: 'CAD ($)' },
};

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_CONFIG[currency].symbol;
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const symbol = getCurrencySymbol(currency);
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${symbol}${formatted}`;
}

export function formatSignedMoney(
  amount: number,
  currency: CurrencyCode,
  showSignPrefix: boolean,
  direction?: 'positive' | 'negative',
): string {
  const base = formatMoney(amount, currency);
  if (!showSignPrefix) {
    return base;
  }
  const effectiveDir = direction ?? (amount < 0 ? 'negative' : 'positive');
  if (amount === 0) return base;
  return effectiveDir === 'positive' ? `+${base}` : `-${base}`;
}

export function computeListMetrics(list: DebtList): ListMetrics {
  let totalAmount = 0;
  let paidAmount = 0;
  let tickedCount = 0;
  let nextItem = null;

  for (const item of list.items) {
    totalAmount += item.amount;
    if (item.checked) {
      paidAmount += item.amount;
      tickedCount += 1;
    } else if (!nextItem) {
      nextItem = item;
    }
  }

  const remainingAmount = Math.max(0, Math.round((totalAmount - paidAmount) * 100) / 100);
  const totalCount = list.items.length;
  const remainingCount = totalCount - tickedCount;
  const isSettled = totalCount === 0 ? true : remainingCount === 0;
  const percentCleared = totalCount === 0 ? 100 : Math.round((tickedCount / totalCount) * 100);

  return {
    totalAmount: Math.round(totalAmount * 100) / 100,
    paidAmount: Math.round(paidAmount * 100) / 100,
    remainingAmount,
    totalCount,
    tickedCount,
    remainingCount,
    percentCleared,
    isSettled,
    nextItem,
  };
}

export function computeAggregateStats(lists: DebtList[]): AggregateStats {
  let totalOwe = 0;
  let totalOwed = 0;
  let activeListCount = 0;
  let activeOweCount = 0;
  let activeOwedCount = 0;
  let settledListCount = 0;
  let activeItemsTotal = 0;
  let activeItemsTicked = 0;
  let lifetimeCleared = 0;
  let soonestDueOrder = Number.POSITIVE_INFINITY;
  let nextSettlementLabel = 'None';

  for (const list of lists) {
    const m = computeListMetrics(list);
    lifetimeCleared += m.paidAmount;

    if (m.isSettled) {
      settledListCount += 1;
    } else {
      activeListCount += 1;
      activeItemsTotal += m.totalCount;
      activeItemsTicked += m.tickedCount;

      if (list.direction === 'owe') {
        activeOweCount += 1;
        totalOwe += m.remainingAmount;
      } else {
        activeOwedCount += 1;
        totalOwed += m.remainingAmount;
      }

      if (list.dueOrder < soonestDueOrder && list.dueLabel !== 'MONTHLY') {
        soonestDueOrder = list.dueOrder;
        nextSettlementLabel = formatShortTitleCaseDate(list.dueLabel);
      }
    }
  }

  totalOwe = Math.round(totalOwe * 100) / 100;
  totalOwed = Math.round(totalOwed * 100) / 100;
  const netPosition = Math.round((totalOwed - totalOwe) * 100) / 100;
  const netRemainingAbs = Math.abs(netPosition);
  const grossRemaining = totalOwe + totalOwed;
  const oweRatioPct = grossRemaining > 0 ? Math.round((totalOwe / grossRemaining) * 100) : 0;
  const owedRatioPct = grossRemaining > 0 ? 100 - oweRatioPct : 0;
  const overallPercentCleared =
    activeItemsTotal > 0 ? Math.round((activeItemsTicked / activeItemsTotal) * 100) : 100;

  return {
    totalOwe,
    totalOwed,
    netRemainingAbs,
    netPosition,
    oweRatioPct,
    owedRatioPct,
    activeListCount,
    activeOweCount,
    activeOwedCount,
    settledListCount,
    activeItemsTotal,
    activeItemsTicked,
    overallPercentCleared,
    lifetimeCleared: Math.round(lifetimeCleared * 100) / 100,
    nextSettlementLabel,
  };
}

export function formatShortTitleCaseDate(label: string): string {
  return label
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/,\s*\d{4}$/, '');
}

export function computeMonthlyMomentum(lists: DebtList[]): MonthlyDatum[] {
  let aprTickedAmount = 0;
  let aprTickedCount = 0;

  for (const list of lists) {
    for (const item of list.items) {
      if (item.checked && item.paidMonth === 'APR') {
        aprTickedAmount += item.amount;
        aprTickedCount += 1;
      }
    }
  }

  return HISTORICAL_MONTHS.map((entry) => {
    if (entry.month === 'APR') {
      const amount = Math.round((entry.baseAmount + aprTickedAmount) * 100) / 100;
      return {
        month: 'APR',
        amount,
        itemsTicked: aprTickedCount,
        note: `${aprTickedCount} item${aprTickedCount === 1 ? '' : 's'} ticked`,
      };
    }
    return {
      month: entry.month,
      amount: entry.baseAmount,
      itemsTicked: entry.baseItems,
      note: entry.note,
    };
  });
}

export function sortLists(lists: DebtList[], sortBy: SortOption): DebtList[] {
  return [...lists].sort((a, b) => {
    const ma = computeListMetrics(a);
    const mb = computeListMetrics(b);

    // Push settled lists after active lists when viewing All
    if (ma.isSettled !== mb.isSettled) {
      return ma.isSettled ? 1 : -1;
    }

    if (sortBy === 'due') {
      return a.dueOrder - b.dueOrder;
    }
    if (sortBy === 'balance') {
      return mb.remainingAmount - ma.remainingAmount;
    }
    return mb.percentCleared - ma.percentCleared;
  });
}

export function getNextDueDisplay(list: DebtList): string {
  const m = computeListMetrics(list);
  if (m.isSettled) return 'Cleared';
  if (m.nextItem) {
    return formatShortTitleCaseDate(m.nextItem.dateLabel);
  }
  return formatShortTitleCaseDate(list.dueLabel);
}

export function getListFooterSummary(list: DebtList, settings: LedgerSettings): string {
  const m = computeListMetrics(list);
  if (m.isSettled) {
    return `All ${m.totalCount} item${m.totalCount === 1 ? '' : 's'} cleared — settled ${list.settledDateLabel ?? 'today'}`;
  }
  if (list.id === 'credit-loans' && m.nextItem) {
    return `Next payment prioritized: ${m.nextItem.title} (${formatMoney(m.nextItem.amount, settings.currency)})`;
  }
  if (list.id === 'friday-dinner') {
    const names = list.items
      .filter((i) => !i.checked)
      .map((i) => i.title.split('—')[0].trim());
    return `${m.tickedCount} of ${m.totalCount} friends settled — awaiting ${names.join(', ')}`;
  }
  if (list.id === 'owed-to-me') {
    const names = list.items
      .filter((i) => !i.checked)
      .map((i) => i.title.split('—')[0].trim());
    return `${m.remainingCount} reimbursement${m.remainingCount === 1 ? '' : 's'} pending from ${names.join(' and ')}`;
  }
  if (list.id === 'shared-subs') {
    return 'Recurring household splits due end of month';
  }
  return `${m.remainingCount} unpaid item${m.remainingCount === 1 ? '' : 's'} remaining · ${m.nextItem ? `next: ${m.nextItem.title}` : ''}`;
}

export function buildLedgerCsv(lists: DebtList[], currency: CurrencyCode): string {
  const escape = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows: string[] = [
    ['List Number', 'List Title', 'Direction', 'Item Title', 'Note', 'Status', 'Date', `Amount (${currency})`].join(','),
  ];

  for (const list of lists) {
    const m = computeListMetrics(list);
    const dirLabel = m.isSettled ? 'SETTLED' : list.direction === 'owe' ? 'I OWE' : 'OWED TO ME';
    for (const item of list.items) {
      rows.push(
        [
          escape(list.listNumber),
          escape(list.title),
          escape(dirLabel),
          escape(item.title),
          escape(item.note),
          escape(item.checked ? 'TICKED' : item.dueSoon ? 'DUE SOON' : 'SCHEDULED'),
          escape(item.dateLabel),
          escape(item.amount.toFixed(2)),
        ].join(','),
      );
    }
  }

  return rows.join('\n');
}
