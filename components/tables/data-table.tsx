'use client'

import { useState, useMemo } from 'react'
import {
  useReactTable,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  flexRender,
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
  type OnChangeFn,
  type RowSelectionState,
} from '@tanstack/react-table'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { ChevronLeft, ChevronRight, Inbox } from 'lucide-react'
import { cn } from '@/lib/utils'

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
  searchColumn?: string
  searchPlaceholder?: string
  enableSelection?: boolean
  /** Optional tab bar label shown above the table header, e.g. "جميع العملاء (120)" */
  tabLabel?: string
  serverPagination?: {
    currentPage: number
    lastPage: number
    onPageChange: (page: number) => void
  }
  serverSorting?: {
    state: SortingState
    onChange: OnChangeFn<SortingState>
  }
}

export function DataTable<TData, TValue>({
  columns,
  data,
  searchColumn,
  searchPlaceholder = 'بحث...',
  enableSelection = false,
  tabLabel,
  serverPagination,
  serverSorting,
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({})

  // Build columns with checkbox if selection enabled
  const allColumns = useMemo(() => {
    if (!enableSelection) return columns
    const selectionCol: ColumnDef<TData, TValue> = {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(checked) => table.toggleAllPageRowsSelected(!!checked)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(checked) => row.toggleSelected(!!checked)}
        />
      ),
      size: 40,
      enableSorting: false,
      enableHiding: false,
    }
    return [selectionCol, ...columns]
  }, [columns, enableSelection])

  const table = useReactTable({
    data,
    columns: allColumns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onSortingChange: serverSorting?.onChange ?? setSorting,
    onColumnFiltersChange: setColumnFilters,
    onRowSelectionChange: setRowSelection,
    manualPagination: !!serverPagination,
    manualSorting: !!serverSorting,
    enableSorting: !serverPagination || !!serverSorting,
    state: { sorting: serverSorting?.state ?? sorting, columnFilters, rowSelection },
    initialState: {
      pagination: { pageSize: 10 },
    },
  })

  const currentPage = serverPagination?.currentPage ?? table.getState().pagination.pageIndex + 1
  const totalPages = serverPagination?.lastPage ?? table.getPageCount()
  const changePage = (page: number) => {
    if (serverPagination) serverPagination.onPageChange(page)
    else table.setPageIndex(page - 1)
  }

  // Generate visible page numbers (up to 5 pages)
  const pageNumbers = useMemo(() => {
    const pages: number[] = []
    const maxVisible = 5
    let start = Math.max(1, currentPage - Math.floor(maxVisible / 2))
    const end = Math.min(totalPages, start + maxVisible - 1)
    start = Math.max(1, end - maxVisible + 1)
    for (let i = start; i <= end; i++) pages.push(i)
    return pages
  }, [currentPage, totalPages])

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-goory-border bg-white">
      {/* Tab bar */}
      {tabLabel && (
        <div className="flex min-h-11 items-center border-b border-goory-border px-4">
          <span className="text-[13px] leading-[20px] text-[#000000]">{tabLabel}</span>
        </div>
      )}
      <Table className="min-w-full">
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="border-b border-goory-border bg-white hover:bg-white">
              {headerGroup.headers.map((header) => (
                <TableHead
                  key={header.id}
                  className={cn(
                    "h-10 px-3 py-2 text-start text-xs leading-4 font-normal text-goory-muted sm:px-4",
                    header.column.id === 'select' && "w-10 text-center"
                  )}
                  onClick={header.column.getCanSort() ? header.column.getToggleSortingHandler() : undefined}
                  style={header.column.getCanSort() ? { cursor: 'pointer' } : undefined}
                >
                  <div className={cn("flex items-center gap-1", header.column.id === 'select' && "justify-center")}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </div>
                </TableHead>
              ))}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={allColumns.length} className="py-16 text-center">
                <div className="flex flex-col items-center gap-2">
                  <Inbox className="h-10 w-10 text-slate-200" />
                  <p className="text-sm text-slate-400">لا توجد بيانات للعرض</p>
                </div>
              </TableCell>
            </TableRow>
          ) : (
            table.getRowModel().rows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(
                  "border-b border-goory-border hover:bg-goory-canvas/60 last:border-b-0",
                  row.getIsSelected() && "bg-sky-50/40"
                )}
              >
                {row.getVisibleCells().map((cell) => (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      "h-11 px-3 py-1 text-xs leading-[18px] text-goory-ink sm:px-4",
                      cell.column.id === 'select' && "w-10 text-center"
                    )}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                ))}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>

      {/* Pagination - Built into table card */}
      {totalPages > 1 && (
        <div aria-label="صفحات الجدول" role="navigation" className="flex flex-wrap items-center justify-start gap-1.5 border-t border-goory-border px-3 py-2.5 sm:px-4" dir="rtl">
          {/* Prev arrow */}
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-7 w-7 rounded-[6px] p-0 border-[#E2E4E9] text-slate-500 hover:bg-slate-50",
              currentPage <= 1 && "opacity-40 cursor-not-allowed"
            )}
            onClick={() => changePage(currentPage - 1)}
            disabled={currentPage <= 1}
            aria-label="الصفحة السابقة"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>

          {/* Page numbers */}
          {pageNumbers.map((page) => (
            <Button
              key={page}
              variant="outline"
              size="sm"
              className={cn(
                "h-7 min-w-7 rounded-[6px] px-2 text-[12px] font-medium border transition-colors",
                page === currentPage
                  ? "bg-[#1B2A8C] text-white border-[#1B2A8C] hover:bg-[#1B2A8C]"
                  : "bg-white text-slate-600 border-[#E2E4E9] hover:bg-slate-50"
              )}
              onClick={() => changePage(page)}
              aria-current={page === currentPage ? 'page' : undefined}
            >
              {page}
            </Button>
          ))}

          {/* Next arrow */}
          <Button
            variant="outline"
            size="sm"
            className={cn(
              "h-7 w-7 rounded-[6px] p-0 border-[#E2E4E9] text-slate-500 hover:bg-slate-50",
              currentPage >= totalPages && "opacity-40 cursor-not-allowed"
            )}
            onClick={() => changePage(currentPage + 1)}
            disabled={currentPage >= totalPages}
            aria-label="الصفحة التالية"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  )
}
