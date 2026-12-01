import React from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import type { BannerMessage } from '../../store/useAppStore';

interface StatusBannerProps {
  banner: BannerMessage;
  onClose?: () => void;
  className?: string;
}

export const StatusBanner: React.FC<StatusBannerProps> = ({
  banner,
  onClose,
  className = 'mb-5 p-3.5 rounded-xl border flex items-center justify-between text-sm shadow-sm',
}) => {
  const toneClass =
    banner.type === 'success'
      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
      : banner.type === 'error'
      ? 'bg-rose-50 border-rose-200 text-rose-900'
      : 'bg-indigo-50 border-indigo-200 text-indigo-900';

  return (
    <div className={`${className} ${toneClass}`}>
      <div className="flex items-center gap-2.5">
        {banner.type === 'success' ? (
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
        ) : (
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
        )}
        <span className="font-medium">{banner.text}</span>
      </div>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="text-xs font-semibold underline opacity-75 hover:opacity-100"
        >
          Zamknij
        </button>
      )}
    </div>
  );
};
