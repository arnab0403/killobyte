import type { ReactNode } from "react";

export type TableColumn<Row> = { label: string; isNumeric?: boolean; render: (row: Row) => ReactNode };
type DataTableProps<Row> = {
  caption: string;
  columns: TableColumn<Row>[];
  rows: Row[];
  readKey: (row: Row) => string;
  emptyMessage: string;
};

// Lists report rows; wide tables scroll sideways inside their own frame.
export function DataTable<Row>({ caption, columns, rows, readKey, emptyMessage }: DataTableProps<Row>) {
  if (rows.length === 0) return <p className="rounded-2xl border p-8 text-center text-sm">{emptyMessage}</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border bg-background shadow-sm" tabIndex={0} role="region" aria-label={caption}>
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-surface text-left text-xs text-secondary">
          <tr>
            {columns.map(({ label, isNumeric }) => (
              <th key={label} scope="col" className={`whitespace-nowrap px-4 py-3 font-semibold ${isNumeric ? "text-right" : ""}`}>{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={readKey(row)} className="border-t">
              {columns.map(({ label, isNumeric, render }) => (
                <td key={label} className={`whitespace-nowrap px-4 py-3 ${isNumeric ? "text-right tabular-nums" : ""}`}>{render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
