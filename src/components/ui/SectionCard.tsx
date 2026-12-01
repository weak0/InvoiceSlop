import React from 'react';

interface SectionCardProps {
  title: React.ReactNode;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  borderClassName?: string;
  children: React.ReactNode;
}

export const SectionCard: React.FC<SectionCardProps> = ({
  title,
  icon,
  headerRight,
  borderClassName = 'border border-slate-200',
  children,
}) => {
  return (
    <section className={`bg-white rounded-xl shadow-sm ${borderClassName} p-5`}>
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
          {icon}
          <span>{title}</span>
        </div>
        {headerRight}
      </div>
      {children}
    </section>
  );
};
