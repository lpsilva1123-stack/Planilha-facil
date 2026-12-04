import { useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { SALES_NOTIFICATIONS } from '../data/salesData';

interface SalesNotificationToastProps {
  disabled?: boolean;
  onJumpToPricing: () => void;
}

export function SalesNotificationToast({
  disabled = false,
  onJumpToPricing,
}: SalesNotificationToastProps) {
  const [visible, setVisible] = useState(false);
  const [dismissedForever, setDismissedForever] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (dismissedForever || disabled) {
      setVisible(false);
      return;
    }

    // First appearance after 5s so arrival is calm and never jarring
    const initialTimer = window.setTimeout(() => {
      setVisible(true);
    }, 5000);

    return () => window.clearTimeout(initialTimer);
  }, [dismissedForever, disabled]);

  useEffect(() => {
    if (dismissedForever || disabled || paused) return;

    if (visible) {
      const hideTimer = window.setTimeout(() => {
        setVisible(false);
      }, 5500);
      return () => window.clearTimeout(hideTimer);
    }

    const nextTimer = window.setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % SALES_NOTIFICATIONS.length);
      setVisible(true);
    }, 9500);

    return () => window.clearTimeout(nextTimer);
  }, [visible, paused, dismissedForever, disabled]);

  if (dismissedForever || disabled || !visible) return null;

  const event = SALES_NOTIFICATIONS[currentIndex];

  return (
    <aside
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="fixed bottom-4 left-4 z-40 w-[min(336px,calc(100vw-2rem))] rounded-xl border border-[#D4E2DA] bg-white p-3.5 shadow-[0_14px_38px_rgba(15,36,29,0.16)] transition-all duration-200"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#E6F5EE] text-[#087653]">
          <CheckCircle2 className="h-5 w-5" />
        </div>

        <button
          type="button"
          onClick={onJumpToPricing}
          className="min-w-0 flex-1 cursor-pointer text-left"
        >
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#087653]">
            <span>Nova assinatura confirmada</span>
            <span aria-hidden="true">·</span>
            <span className="font-normal text-[#5C7067]">{event.timeAgo}</span>
          </div>

          <p className="mt-0.5 truncate text-xs font-bold text-[#0F241D]">
            {event.buyer}{' '}
            <span className="font-normal text-[#586D64]">({event.city})</span>
          </p>

          <p className="mt-0.5 text-xs text-[#42584F]">
            Garantiu o{' '}
            <strong className={event.isAnnual ? 'font-bold text-[#065E43]' : 'font-semibold text-[#0F241D]'}>
              {event.planLabel}
            </strong>
          </p>
        </button>

        <button
          type="button"
          onClick={() => setDismissedForever(true)}
          aria-label="Fechar notificações de compra"
          className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#6C7F76] hover:bg-[#F1F6F3] hover:text-[#0F241D]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </aside>
  );
}
