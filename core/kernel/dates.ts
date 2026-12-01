export function getTodayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function getDueDateIso(daysToAdd = 14, now: Date = new Date()): string {
  const d = new Date(now.getTime());
  d.setDate(d.getDate() + daysToAdd);
  return d.toISOString().slice(0, 10);
}

export function getFirstDayOfCurrentMonth(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
}

export function getMonthYearFromIssueDate(
  issueDateIso: string,
  now: Date = new Date()
): { month: string; year: string } {
  const match = (issueDateIso || '').match(/^(\d{4})-(\d{2})/);
  if (match) {
    return { year: match[1], month: match[2] };
  }
  return {
    month: String(now.getMonth() + 1).padStart(2, '0'),
    year: String(now.getFullYear()),
  };
}
