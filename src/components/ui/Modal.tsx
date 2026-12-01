import React from 'react';

interface ModalProps {
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  children,
  maxWidthClass = 'max-w-lg',
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className={`bg-white rounded-2xl shadow-2xl border border-slate-200 ${maxWidthClass} w-full overflow-hidden`}
      >
        {children}
      </div>
    </div>
  );
};
