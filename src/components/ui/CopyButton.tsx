import React, { useState } from 'react';
import { Copy } from 'lucide-react';

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
  iconClassName?: string;
}

export const CopyButton: React.FC<CopyButtonProps> = ({
  text,
  label = 'Kopiuj',
  copiedLabel = 'Skopiowano!',
  className = 'px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs rounded-lg transition flex items-center gap-1',
  iconClassName = 'w-3.5 h-3.5',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <button type="button" onClick={handleCopy} className={className}>
      <Copy className={iconClassName} />
      {copied ? copiedLabel : label}
    </button>
  );
};
