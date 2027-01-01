export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  address: string;
  orders: number;
  spent: number;
  first_order: string;
  last_order: string | null;
  subscribed: boolean;
}
export interface CustomerPage {
  summary: { total: number; new: number; returning: number; revenue: number };
  matching: number;
  rows: Customer[];
}

export const customerStatus = (orders: number) => (orders > 1 ? "Returning" : "New");

/** One CSV cell. Values typed by shoppers must never run as spreadsheet formulas. */
const cell = (v: string | number) => {
  const s = String(v);
  return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`;
};
export const toCsv = (rows: (string | number)[][]) => rows.map((r) => r.map(cell).join(",")).join("\r\n");

export function downloadCsv(name: string, rows: (string | number)[][]) {
  // The leading mark makes Excel read Bangla text correctly.
  const url = URL.createObjectURL(new Blob(["\uFEFF" + toCsv(rows)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
