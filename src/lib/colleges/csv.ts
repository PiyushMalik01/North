/**
 * RFC 4180 CSV. A cell that starts with =, +, - or @ is prefixed with a quote
 * so a spreadsheet never runs it as a formula (CSV injection).
 */
export function toCsv(rows: Record<string, string | number | null>[], columns: string[]): string {
  const cell = (v: string | number | null | undefined) => {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [columns.join(','), ...rows.map((r) => columns.map((c) => cell(r[c])).join(','))].join('\r\n') + '\r\n';
}
