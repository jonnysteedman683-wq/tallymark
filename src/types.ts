export type ListDirection = 'owe' | 'owed';

export type ItemStatus = 'due_soon' | 'scheduled' | 'ticked';

export type ViewId = 'lists' | 'detail' | 'balance' | 'settings';

export type FilterTab = 'all' | 'owe' | 'owed' | 'settled';

export type DetailFilterTab = 'all' | 'remaining' | 'ticked';

export type SortOption = 'due' | 'balance' | 'progress';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD';

export interface DebtItem {
  id: string;
  title: string;
  note: string;
  amount: number;
  dateLabel: string; // e.g., "APR 15, 2026"
  checked: boolean;
  dueSoon?: boolean;
  paidMonth?: 'JAN' | 'FEB' | 'MAR' | 'APR';
  showInOverview?: boolean;
}

export interface DebtList {
  id: string;
  listNumber: string; // e.g., "01"
  title: string;
  direction: ListDirection;
  dueLabel: string; // e.g., "APR 15" or "MONTHLY" or "MAR 28"
  dueFullLabel: string; // e.g., "APR 15, 2026"
  dueOrder: number; // lower = sooner
  footerNote: string;
  settledDateLabel?: string;
  items: DebtItem[];
}

export interface LedgerSettings {
  currency: CurrencyCode;
  defaultSort: SortOption;
  showSignPrefix: boolean;
  reminderLeadDays: '3' | '1' | '0';
  weeklyDigest: boolean;
  autoArchiveSettled: boolean;
}

export interface MonthlyDatum {
  month: 'JAN' | 'FEB' | 'MAR' | 'APR';
  amount: number;
  itemsTicked: number;
  note: string;
}

export interface ListMetrics {
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  totalCount: number;
  tickedCount: number;
  remainingCount: number;
  percentCleared: number;
  isSettled: boolean;
  nextItem: DebtItem | null;
}

export interface AggregateStats {
  totalOwe: number;
  totalOwed: number;
  netRemainingAbs: number;
  netPosition: number; // owed - owe
  oweRatioPct: number;
  owedRatioPct: number;
  activeListCount: number;
  activeOweCount: number;
  activeOwedCount: number;
  settledListCount: number;
  activeItemsTotal: number;
  activeItemsTicked: number;
  overallPercentCleared: number;
  lifetimeCleared: number;
  nextSettlementLabel: string;
}
