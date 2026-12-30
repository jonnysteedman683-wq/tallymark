import type { ReactNode } from 'react';

interface TicketBadgeProps {
  topLabel: string;
  mainLabel: string;
  icon: ReactNode;
  ariaLabel?: string;
  compact?: boolean;
}

export function TicketBadge({ topLabel, mainLabel, icon, ariaLabel, compact = false }: TicketBadgeProps) {
  if (compact) {
    return (
      <div
        className="bg-primary text-on-primary border border-primary px-gutter-sm py-gutter-xs -rotate-2 flex items-center gap-gutter-xs shrink-0 select-none"
        aria-label={ariaLabel ?? mainLabel}
      >
        <span className="font-label text-label-sm uppercase tabular-nums whitespace-nowrap">
          {mainLabel}
        </span>
        <span className="text-primary-container inline-flex items-center shrink-0" aria-hidden="true">
          {icon}
        </span>
      </div>
    );
  }

  return (
    <div
      className="relative bg-primary text-on-primary border border-primary px-gutter-md py-gutter-sm -rotate-3 flex items-center gap-gutter-sm shrink-0 select-none"
      aria-label={ariaLabel ?? `${topLabel} ${mainLabel}`}
    >
      <span
        className="w-2.5 h-2.5 rounded-full bg-surface-card border-r border-primary -ml-4 shrink-0"
        aria-hidden="true"
      />
      <div className="flex flex-col pr-gutter-sm border-r border-dashed border-primary-container">
        <span className="font-label text-label-sm uppercase text-primary-container tabular-nums whitespace-nowrap">
          {topLabel}
        </span>
        <span className="font-label text-label-lg uppercase tabular-nums whitespace-nowrap">
          {mainLabel}
        </span>
      </div>
      <span className="text-primary-container inline-flex items-center shrink-0" aria-hidden="true">
        {icon}
      </span>
      <span
        className="w-2.5 h-2.5 rounded-full bg-surface-card border-l border-primary -mr-4 shrink-0"
        aria-hidden="true"
      />
    </div>
  );
}
