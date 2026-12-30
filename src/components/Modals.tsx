import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { CurrencyCode, ListDirection } from '../types';
import { getCurrencySymbol } from '../utils/ledger';

interface NewListModalProps {
  open: boolean;
  currency: CurrencyCode;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    direction: ListDirection;
    amount: number;
    firstItemTitle: string;
    dueLabel: string;
  }) => void;
}

export function NewListModal({ open, currency, onClose, onCreate }: NewListModalProps) {
  const [title, setTitle] = useState('');
  const [direction, setDirection] = useState<ListDirection>('owe');
  const [amount, setAmount] = useState('');
  const [firstItemTitle, setFirstItemTitle] = useState('');
  const [dueLabel, setDueLabel] = useState('MAY 01, 2026');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const symbol = getCurrencySymbol(currency);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    const numericAmount = parseFloat(amount);
    if (!trimmed || Number.isNaN(numericAmount) || numericAmount <= 0) return;

    onCreate({
      title: trimmed,
      direction,
      amount: Math.round(numericAmount * 100) / 100,
      firstItemTitle: firstItemTitle.trim() || `${trimmed} — Initial Entry`,
      dueLabel: dueLabel.trim().toUpperCase() || 'MAY 01, 2026',
    });

    setTitle('');
    setDirection('owe');
    setAmount('');
    setFirstItemTitle('');
    setDueLabel('MAY 01, 2026');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-md sm:p-gutter-lg"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-list-modal-title"
        className="bg-surface-card border-2 border-outline w-full max-w-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
          <h2 id="new-list-modal-title" className="font-headline text-headline-md text-primary">
            New Debt List
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-8 h-8 text-primary hover:bg-surface-container-low border border-outline-variant cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              List Title
            </span>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Spring Roadtrip Split"
              className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <div className="grid grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Direction
              </span>
              <select
                value={direction}
                onChange={(e) => setDirection(e.target.value as ListDirection)}
                className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="owe">I Owe</option>
                <option value="owed">Owed to Me</option>
              </select>
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Initial Amount ({symbol})
              </span>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="120.00"
                className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                First Item (Optional)
              </span>
              <input
                type="text"
                value={firstItemTitle}
                onChange={(e) => setFirstItemTitle(e.target.value)}
                placeholder="e.g. Fuel share"
                className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Target Due Date
              </span>
              <input
                type="text"
                value={dueLabel}
                onChange={(e) => setDueLabel(e.target.value)}
                placeholder="MAY 01, 2026"
                className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface uppercase focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-lg py-gutter-sm bg-surface-card text-primary border border-outline font-label text-label-lg uppercase hover:bg-surface-container-low cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-lg py-gutter-sm bg-primary text-on-primary border border-primary font-label text-label-lg uppercase hover:bg-primary-container hover:text-on-primary-container transition-colors duration-state-change cursor-pointer"
            >
              Create List
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface AddItemModalProps {
  open: boolean;
  listTitle: string;
  currency: CurrencyCode;
  onClose: () => void;
  onAdd: (payload: {
    title: string;
    note: string;
    amount: number;
    dateLabel: string;
    dueSoon: boolean;
  }) => void;
}

export function AddItemModal({ open, listTitle, currency, onClose, onAdd }: AddItemModalProps) {
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [amount, setAmount] = useState('');
  const [dateLabel, setDateLabel] = useState('MAY 01, 2026');
  const [dueSoon, setDueSoon] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const symbol = getCurrencySymbol(currency);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    const numericAmount = parseFloat(amount);
    if (!trimmed || Number.isNaN(numericAmount) || numericAmount <= 0) return;

    onAdd({
      title: trimmed,
      note: note.trim() || 'Added to ledger',
      amount: Math.round(numericAmount * 100) / 100,
      dateLabel: dateLabel.trim().toUpperCase() || 'MAY 01, 2026',
      dueSoon,
    });

    setTitle('');
    setNote('');
    setAmount('');
    setDateLabel('MAY 01, 2026');
    setDueSoon(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-md sm:p-gutter-lg"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-item-modal-title"
        className="bg-surface-card border-2 border-outline w-full max-w-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
          <div className="flex flex-col">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              [{listTitle}]
            </span>
            <h2 id="add-item-modal-title" className="font-headline text-headline-md text-primary">
              Add Debt Item
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-8 h-8 text-primary hover:bg-surface-container-low border border-outline-variant cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              Item Name
            </span>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. April Car Payment"
              className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant uppercase">
              Note (Optional)
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Auto-pay off · Confirmation pending"
              className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </label>

          <div className="grid grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Amount ({symbol})
              </span>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="250.00"
                className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface tabular-nums focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Due Date
              </span>
              <input
                type="text"
                required
                value={dateLabel}
                onChange={(e) => setDateLabel(e.target.value)}
                placeholder="MAY 01, 2026"
                className="bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-md text-on-surface uppercase focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </label>
          </div>

          <label className="flex items-center gap-gutter-sm cursor-pointer">
            <input
              type="checkbox"
              checked={dueSoon}
              onChange={(e) => setDueSoon(e.target.checked)}
              className="ledger-checkbox"
            />
            <span className="font-body text-body-md text-on-surface">Mark as due soon</span>
          </label>

          <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <button
              type="button"
              onClick={onClose}
              className="px-gutter-lg py-gutter-sm bg-surface-card text-primary border border-outline font-label text-label-lg uppercase hover:bg-surface-container-low cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-gutter-lg py-gutter-sm bg-primary text-on-primary border border-primary font-label text-label-lg uppercase hover:bg-primary-container hover:text-on-primary-container transition-colors duration-state-change cursor-pointer"
            >
              Add to List
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  tone?: 'danger' | 'primary';
  onClose: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  confirmLabel,
  tone = 'danger',
  onClose,
  onConfirm,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-gutter-md sm:p-gutter-lg"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        className="bg-surface-card border-2 border-outline w-full max-w-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg"
      >
        <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
          <h2 id="confirm-modal-title" className="font-headline text-headline-md text-primary">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-8 h-8 text-primary hover:bg-surface-container-low border border-outline-variant cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="font-body text-body-md text-on-surface-variant">{description}</p>

        <div className="flex items-center justify-end gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-lg py-gutter-sm bg-surface-card text-primary border border-outline font-label text-label-lg uppercase hover:bg-surface-container-low cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`px-gutter-lg py-gutter-sm border font-label text-label-lg uppercase transition-colors duration-state-change cursor-pointer ${
              tone === 'danger'
                ? 'bg-error text-on-error border-error hover:bg-error-container hover:text-on-error-container'
                : 'bg-primary text-on-primary border-primary hover:bg-primary-container hover:text-on-primary-container'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
