export function formatTableLabel(tableId?: string | null): string {
  const trimmed = String(tableId || '').trim();
  if (!trimmed) return '';
  if (/^\d+$/.test(trimmed)) {
    return `Table ${Number(trimmed)}`;
  }
  return /^table\s+/i.test(trimmed) ? trimmed : `Table ${trimmed}`;
}
