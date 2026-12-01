import React from 'react';
import type { InvoiceWorkflowStatus } from '../../../../shared/types';

interface WorkflowStatusBadgeProps {
  status?: InvoiceWorkflowStatus;
  ksefNumber?: string;
}

export const WorkflowStatusBadge: React.FC<WorkflowStatusBadgeProps> = ({
  status = 'draft',
  ksefNumber,
}) => {
  if (status === 'sent_to_ksef') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800">
        Wysłano do KSeF ({ksefNumber || 'OK'})
      </span>
    );
  }
  if (status === 'approved_for_ksef') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">
        Zaakceptowana (gotowa do KSeF)
      </span>
    );
  }
  if (status === 'in_accounting_review') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
        W księgowości
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
      Szkic
    </span>
  );
};
