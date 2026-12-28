import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { useEffect, useMemo, useState } from "react"

const A = globalThis.Atelier
function RowAction({ column, row }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  return (
    <>
      <button
        type="button"
        className="at-button"
        data-variant={column.variant ?? "secondary"}
        disabled={column.disabled?.(row.original) ?? false}
        aria-busy={busy || undefined}
        aria-disabled={busy || undefined}
        onClick={async () => {
          if (busy) return
          setBusy(true)
          setError("")
          try {
            await column.action(row.original, row.index)
          } catch (cause) {
            setError(cause.message ?? String(cause))
          } finally {
            setBusy(false)
          }
        }}
      >
        {busy ? (column.busyLabel ?? "Working…") : (column.label ?? column.title)}
      </button>
      {error && (
        <span className="at-error" role="alert">
          {error}
        </span>
      )}
    </>
  )
}
function Table({ options, state }) {
  const [rows, setRows] = useState(options.data)
  const [source, setSource] = useState(options.data)
  const [sorting, setSorting] = useState(options.sorting ?? [])
  const [filter, setFilter] = useState("")
  if (source !== options.data) {
    setSource(options.data)
    setRows(options.data)
  }
  state.rows = rows
  const columns = useMemo(
    () =>
      options.columnDefs ??
      options.columns.map((column) => ({
        accessorKey: column.key,
        meta: { numeric: column.numeric ?? column.type === "meter" },
        enableSorting: column.type !== "button" && column.type !== "image",
        id: column.key,
        header: column.title ?? column.key,
        cell: ({ getValue, row }) => {
          const value = getValue()
          if (column.type === "image")
            return (
              <img
                src={value}
                alt={column.altKey ? row.original[column.altKey] : (column.title ?? "Record image")}
              />
            )
          if (column.type === "select")
            return (
              <span className="at-select-shell">
                <select
                  aria-label={`${column.title} for row ${row.index + 1}`}
                  value={value}
                  onChange={(event) => {
                    const next = rows.map((item, index) =>
                      index === row.index ? { ...item, [column.key]: event.target.value } : item
                    )
                    setRows(next)
                    options.onChange?.(next, row.index, column.key)
                  }}
                >
                  {column.options.map((choice) => (
                    <option key={choice}>{choice}</option>
                  ))}
                </select>
              </span>
            )
          if (column.type === "button") return <RowAction column={column} row={row} />
          if (column.type === "badge")
            return (
              <span
                className="at-badge"
                data-tone={
                  typeof column.tone === "function"
                    ? column.tone(value, row.original)
                    : (column.tone ?? "info")
                }
              >
                {String(value ?? "—")}
              </span>
            )
          const text = column.format ? column.format(value, row.original) : String(value ?? "—")
          if (column.type === "meter" && Number.isFinite(value)) {
            const max = column.max ?? 1
            if (Number.isFinite(max) && max > 0 && value >= 0 && value <= max)
              return (
                <span className="at-table-meter">
                  <span aria-hidden="true">
                    <span className="at-lit" style={{ width: `${(100 * value) / max}%` }} />
                  </span>
                  {text}
                </span>
              )
          }
          return text
        },
      })),
    [options, rows]
  )
  const table = useReactTable({
    data: rows,
    columns,
    state: { sorting, globalFilter: filter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId: (row, index) => String(row[options.rowId ?? "id"] ?? index),
    autoResetPageIndex: false,
    initialState: { pagination: { pageSize: options.pageSize ?? 20 } },
    ...options.table,
  })
  state.table = table
  const pageCount = table.getPageCount()
  const pageIndex = table.getState().pagination.pageIndex
  useEffect(() => {
    if (pageCount >= 0 && pageIndex > Math.max(0, pageCount - 1)) {
      table.setPageIndex(Math.max(0, pageCount - 1))
    }
  }, [pageCount, pageIndex, table])
  return (
    <>
      {options.search !== false && (
        <div className="at-toolbar">
          <label className="at-field">
            <span>Filter records</span>
            <input
              className="at-input"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            />
          </label>
          <p className="at-count">
            {table.getFilteredRowModel().rows.length} / {rows.length} records
          </p>
        </div>
      )}
      <div className="at-table-wrap">
        <table className="at-table">
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((header) => (
                  <th
                    key={header.id}
                    data-numeric={header.column.columnDef.meta?.numeric}
                    aria-sort={
                      { asc: "ascending", desc: "descending" }[header.column.getIsSorted()]
                    }
                  >
                    {header.column.getCanSort() ? (
                      <button
                        type="button"
                        className="at-button"
                        onClick={header.column.getToggleSortingHandler()}
                      >
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <svg
                          aria-hidden="true"
                          width="14"
                          height="14"
                          viewBox="0 0 16 16"
                          className="at-sort"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M4 7L8 3L12 7M8 3V13" />
                        </svg>
                      </button>
                    ) : (
                      <span>{flexRender(header.column.columnDef.header, header.getContext())}</span>
                    )}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} data-highlight={options.highlight?.(row.original) || undefined}>
                {row.getVisibleCells().map((cell) => (
                  <td
                    key={cell.id}
                    data-numeric={cell.column.columnDef.meta?.numeric}
                    data-number={typeof cell.getValue() === "number" || undefined}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!table.getFilteredRowModel().rows.length && (
          <p>No records match this filter. Clear it to see all records.</p>
        )}
      </div>
      {(pageCount > 1 || pageCount === -1) && (
        <nav className="at-toolbar at-pagination" aria-label="Table pagination">
          <button
            type="button"
            className="at-button"
            data-variant="ghost"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
          >
            Previous
          </button>
          <span>
            Page {pageIndex + 1}
            {pageCount > 0 && ` / ${pageCount}`}
          </span>
          <button
            type="button"
            className="at-button"
            data-variant="ghost"
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
          >
            Next
          </button>
        </nav>
      )}
    </>
  )
}
A.register(
  "table",
  (host, options) => {
    const root = A.ReactClient.createRoot(host)
    const state = {}
    const render = (next) =>
      A.ReactDOM.flushSync(() => root.render(<Table options={next} state={state} />))
    render(options)
    return {
      update: render,
      theme() {},
      destroy: () => root.unmount(),
      api: {
        get table() {
          return state.table
        },
        get rows() {
          return state.rows
        },
      },
    }
  },
  { useReactTable }
)
