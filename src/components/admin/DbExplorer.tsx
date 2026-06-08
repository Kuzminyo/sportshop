"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Database,
  Loader2,
  Table2,
} from "lucide-react";

const PAGE_SIZE = 30;

export function DbExplorer() {
  const [tables, setTables] = useState<string[]>([]);
  const [activeTable, setActiveTable] = useState<string | null>(null);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [count, setCount] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/db", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "tables" }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.tables) setTables(d.tables);
      })
      .catch((e) => setError(e.message));
  }, []);

  // Load rows when table or page changes
  useEffect(() => {
    if (!activeTable) return;
    let alive = true;

    async function loadRows() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/admin/db", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "browse",
            table: activeTable,
            take: PAGE_SIZE,
            skip: page * PAGE_SIZE,
          }),
        });
        const data = await response.json();
        if (!alive) return;
        if (data.error) {
          setError(data.error);
        } else {
          setRows(data.rows ?? []);
          setCount(data.count ?? 0);
        }
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : "Query failed");
      } finally {
        if (alive) setLoading(false);
      }
    }

    void loadRows();
    return () => {
      alive = false;
    };
  }, [activeTable, page]);

  const totalPages = Math.max(1, Math.ceil(count / PAGE_SIZE));
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <TableSidebar
        tables={tables}
        activeTable={activeTable}
        onSelect={(t) => { setActiveTable(t); setPage(0); }}
      />
      <TableContent
        activeTable={activeTable}
        rows={rows}
        count={count}
        page={page}
        totalPages={totalPages}
        columns={columns}
        loading={loading}
        error={error}
        onPageChange={setPage}
      />
    </div>
  );
}

function TableSidebar({
  tables,
  activeTable,
  onSelect,
}: {
  tables: string[];
  activeTable: string | null;
  onSelect: (t: string) => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted">
        <Database size={14} />
        Таблиці
      </h3>
      <nav className="space-y-0.5">
        {tables.length === 0 && (
          <p className="text-xs text-muted">Завантаження…</p>
        )}
        {tables.map((t) => (
          <button
            key={t}
            onClick={() => onSelect(t)}
            className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
              activeTable === t
                ? "bg-accent/15 font-semibold text-accent"
                : "text-muted hover:bg-surface-2 hover:text-foreground"
            }`}
          >
            <Table2 size={14} className="shrink-0" />
            {t}
          </button>
        ))}
      </nav>
    </div>
  );
}

function TableContent({
  activeTable,
  rows,
  count,
  page,
  totalPages,
  columns,
  loading,
  error,
  onPageChange,
}: {
  activeTable: string | null;
  rows: Record<string, unknown>[];
  count: number;
  page: number;
  totalPages: number;
  columns: string[];
  loading: boolean;
  error: string | null;
  onPageChange: (fn: (p: number) => number) => void;
}) {
  if (!activeTable) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface p-16 text-center">
        <Database size={40} className="mb-4 text-muted/40" />
        <p className="text-muted">Оберіть таблицю зліва для перегляду даних</p>
      </div>
    );
  }

  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-2xl">{activeTable}</h2>
        <div className="flex items-center gap-2 text-sm text-muted">
          <span>{count} {count === 1 ? "запис" : "записів"}</span>
          {totalPages > 1 && (
            <div className="flex items-center gap-1">
              <button
                onClick={() => onPageChange((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="rounded-lg border border-border bg-surface p-1.5 transition-colors hover:bg-surface-2 disabled:opacity-40"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="tabular-nums">{page + 1} / {totalPages}</span>
              <button
                onClick={() => onPageChange((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="rounded-lg border border-border bg-surface p-1.5 transition-colors hover:bg-surface-2 disabled:opacity-40"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center p-16">
          <Loader2 size={24} className="animate-spin text-muted" />
        </div>
      )}

      {!loading && rows.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-border bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-border bg-surface-2 text-left text-[10px] font-bold uppercase tracking-wider text-muted">
                  {columns.map((col) => (
                    <th key={col} className="px-3 py-2.5 whitespace-nowrap">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, ri) => (
                  <tr
                    key={ri}
                    className="border-b border-border/50 last:border-b-0 transition-colors hover:bg-surface-2/50"
                  >
                    {columns.map((col) => (
                      <td
                        key={col}
                        className="max-w-[300px] truncate px-3 py-2 text-xs"
                        title={String(row[col] ?? "")}
                      >
                        {formatCell(row[col])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && rows.length === 0 && !error && (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center text-sm text-muted">
          Таблиця порожня
        </div>
      )}
    </div>
  );
}

function formatCell(val: unknown): string {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "✓" : "✗";
  if (typeof val === "object") {
    // Date-like strings or JSON
    if (val instanceof Date) return val.toLocaleString("uk-UA");
    return JSON.stringify(val).slice(0, 120);
  }
  const s = String(val);
  return s.length > 120 ? s.slice(0, 117) + "…" : s;
}
