import { SlidersHorizontal } from 'lucide-react';
import type { CurrencyCode, LedgerSettings, SortOption } from '../types';
import { TicketBadge } from './TicketBadge';

interface SettingsViewProps {
  draft: LedgerSettings;
  savedFlag: boolean;
  settledCount: number;
  onChangeDraft: (next: LedgerSettings) => void;
  onExportCsv: () => void;
  onRequestClearSettled: () => void;
}

const REMINDER_SUMMARY: Record<LedgerSettings['reminderLeadDays'], string> = {
  '3': '3 Days',
  '1': '1 Day',
  '0': 'Same Day',
};

export function SettingsView({
  draft,
  savedFlag,
  settledCount,
  onChangeDraft,
  onExportCsv,
  onRequestClearSettled,
}: SettingsViewProps) {
  return (
    <>
      {/* Upper Band: Rule-Bounded Settings Lockup */}
      <section className="bg-surface px-gutter-md md:px-gutter-xl pt-gutter-md md:pt-gutter-xl pb-gutter-md md:pb-gutter-lg border-b border-outline">
        <div className="border-t-2 border-b-2 border-outline py-gutter-md md:py-gutter-lg px-gutter-md md:px-gutter-lg bg-surface-card flex flex-col lg:flex-row lg:items-center lg:justify-between gap-gutter-md md:gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs max-w-xl">
            <div className="flex items-start justify-between gap-gutter-sm lg:block">
              <span className="font-label text-label-sm md:text-label-md text-on-surface-variant uppercase">
                <span className="hidden sm:inline">[LEDGER PREFERENCES — ACCOUNT &amp; RULES]</span>
                <span className="sm:hidden">[PREFERENCES]</span>
              </span>
              <div className="lg:hidden">
                <TicketBadge
                  compact
                  topLabel="VOL. 04"
                  mainLabel="AUTO-SYNC"
                  icon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                />
              </div>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-primary text-balance">
              Ledger Settings
            </h1>

            <p className="font-body text-body-md text-on-surface-variant text-pretty">
              <span className="hidden sm:inline">
                Configure currency formatting, due-date reminders, default list sorting, and
                settled archive rules for your personal ledger.
              </span>
              <span className="sm:hidden">
                Currency, due-date reminders, and archive rules.
              </span>
            </p>

            {savedFlag && (
              <span className="sm:hidden self-start font-label text-label-sm px-gutter-sm py-gutter-xs bg-primary-container text-on-primary-container uppercase mt-gutter-xs">
                [PREFERENCES SAVED]
              </span>
            )}
          </div>

          <div className="hidden lg:flex items-center gap-gutter-xl">
            <div className="grid grid-cols-2 gap-gutter-lg border-l border-outline-variant pl-gutter-lg">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [CURRENCY]
                </span>
                <span className="font-headline text-headline-lg text-primary tabular-nums">
                  {draft.currency}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  [REMINDERS]
                </span>
                <span className="font-headline text-headline-lg text-primary tabular-nums">
                  {REMINDER_SUMMARY[draft.reminderLeadDays]}
                </span>
              </div>
            </div>

            <TicketBadge
              topLabel="VOL. 04"
              mainLabel="AUTO-SYNC"
              icon={<SlidersHorizontal className="w-4 h-4" />}
              ariaLabel="Ledger volume 04 auto-sync"
            />
          </div>
        </div>
      </section>

      {/* Lower Band: Settings Form Cards */}
      <main className="flex-1 bg-surface-band px-gutter-md md:px-gutter-xl py-gutter-md md:py-gutter-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md md:gap-gutter-lg">
          {/* Left Column: Currency, Formatting & Sorting */}
          <section className="lg:col-span-6 bg-surface-card border border-outline p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md rounded-sm">
            <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="hidden sm:inline-block font-label text-label-sm px-gutter-sm py-gutter-xs bg-primary-container text-on-primary-container uppercase">
                  01
                </span>
                <h2 className="font-title text-title-lg text-primary">Currency &amp; Display</h2>
              </div>
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                <span className="hidden sm:inline">[FORMAT]</span>
                <span className="sm:hidden">[01]</span>
              </span>
            </header>

            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Primary Ledger Currency
                </span>
                <select
                  value={draft.currency}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, currency: e.target.value as CurrencyCode })
                  }
                  className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="USD">USD ($) — US Dollar</option>
                  <option value="EUR">EUR (€) — Euro</option>
                  <option value="GBP">GBP (£) — British Pound</option>
                  <option value="CAD">CAD ($) — Canadian Dollar</option>
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Default List Sort Order
                </span>
                <select
                  value={draft.defaultSort}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, defaultSort: e.target.value as SortOption })
                  }
                  className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="due">Due Date (Soonest First)</option>
                  <option value="balance">Remaining Balance (High to Low)</option>
                  <option value="progress">Payoff Progress (%)</option>
                </select>
              </label>

              <label className="flex items-center justify-between gap-gutter-md p-gutter-sm md:p-gutter-md border border-outline-variant bg-surface cursor-pointer hover:bg-surface-container-low transition-colors duration-state-change">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-body-md font-semibold text-on-surface">
                    Show +/- sign on net balances
                  </span>
                  <span className="hidden sm:block font-body text-body-md text-on-surface-variant">
                    Explicitly prefix owed amounts with + and outgoing debts with -
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={draft.showSignPrefix}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, showSignPrefix: e.target.checked })
                  }
                  className="ledger-checkbox"
                />
              </label>
            </div>
          </section>

          {/* Right Column: Reminders & Settlement Rules */}
          <section className="lg:col-span-6 bg-surface-card border border-outline p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-md rounded-sm">
            <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <span className="hidden sm:inline-block font-label text-label-sm px-gutter-sm py-gutter-xs bg-primary-container text-on-primary-container uppercase">
                  02
                </span>
                <h2 className="font-title text-title-lg text-primary">Reminders &amp; Settlement</h2>
              </div>
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                <span className="hidden sm:inline">[AUTOMATION]</span>
                <span className="sm:hidden">[02]</span>
              </span>
            </header>

            <div className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Due-Date Reminder Lead Time
                </span>
                <select
                  value={draft.reminderLeadDays}
                  onChange={(e) =>
                    onChangeDraft({
                      ...draft,
                      reminderLeadDays: e.target.value as LedgerSettings['reminderLeadDays'],
                    })
                  }
                  className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="3">3 days before due date</option>
                  <option value="1">1 day before due date</option>
                  <option value="0">On due date morning</option>
                </select>
              </label>

              <label className="flex items-center justify-between gap-gutter-md p-gutter-sm md:p-gutter-md border border-outline-variant bg-surface cursor-pointer hover:bg-surface-container-low transition-colors duration-state-change">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-body-md font-semibold text-on-surface">
                    Weekly payoff digest
                  </span>
                  <span className="hidden sm:block font-body text-body-md text-on-surface-variant">
                    Send a Sunday 09:00 summary of upcoming bills and pending IOUs
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={draft.weeklyDigest}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, weeklyDigest: e.target.checked })
                  }
                  className="ledger-checkbox"
                />
              </label>

              <label className="flex items-center justify-between gap-gutter-md p-gutter-sm md:p-gutter-md border border-outline-variant bg-surface cursor-pointer hover:bg-surface-container-low transition-colors duration-state-change">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-body text-body-md font-semibold text-on-surface">
                    Auto-archive settled lists
                  </span>
                  <span className="hidden sm:block font-body text-body-md text-on-surface-variant">
                    Move lists to the Settled tab 7 days after all items are ticked
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={draft.autoArchiveSettled}
                  onChange={(e) =>
                    onChangeDraft({ ...draft, autoArchiveSettled: e.target.checked })
                  }
                  className="ledger-checkbox"
                />
              </label>
            </div>
          </section>

          {/* Full Width Bottom Strip: Ledger Maintenance */}
          <section className="lg:col-span-12 bg-surface-card border border-outline p-gutter-md md:p-gutter-lg flex flex-col md:flex-row md:items-center md:justify-between gap-gutter-md md:gap-gutter-lg rounded-sm">
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                [03 — LEDGER MAINTENANCE]
              </span>
              <h2 className="font-title text-title-lg text-primary">Archive &amp; Reset Controls</h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Manage settled history ({settledCount} archived list{settledCount === 1 ? '' : 's'})
                or export your complete ledger to CSV.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm md:gap-gutter-md">
              <button
                type="button"
                onClick={onExportCsv}
                className="px-gutter-lg py-gutter-sm bg-surface text-primary border border-outline rounded-sm font-label text-label-md md:text-label-lg uppercase hover:bg-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change whitespace-nowrap cursor-pointer"
              >
                Export Ledger CSV
              </button>

              <button
                type="button"
                onClick={onRequestClearSettled}
                disabled={settledCount === 0}
                className="px-gutter-lg py-gutter-sm bg-surface text-error border border-error rounded-sm font-label text-label-md md:text-label-lg uppercase hover:bg-error-container hover:text-on-error-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error transition-colors duration-state-change whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Clear Settled Archive
              </button>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
