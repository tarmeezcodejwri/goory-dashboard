interface DataTableRowActionsProps {
  onView?: () => void
  onEdit?: () => void
  onDelete?: () => void
  viewLabel?: string
  editLabel?: string
  deleteLabel?: string
}

export function DataTableRowActions({
  onView,
  onEdit,
  onDelete,
  viewLabel = 'عرض',
  editLabel = 'تعديل',
  deleteLabel = 'حذف',
}: DataTableRowActionsProps) {
  const baseClass =
    'px-2 py-[3px] bg-white rounded-lg text-[11px] leading-[16px] cursor-pointer transition-colors'

  return (
    <div className="flex flex-row items-center gap-2">
      {onView && (
        <button
          onClick={onView}
          className={`${baseClass} border border-[#1B2A8C] text-[#1B2A8C] hover:bg-[#1B2A8C] hover:text-white`}
        >
          {viewLabel}
        </button>
      )}
      {onEdit && (
        <button
          onClick={onEdit}
          className={`${baseClass} border border-[#1B2A8C] text-[#1B2A8C] hover:bg-[#1B2A8C] hover:text-white`}
        >
          {editLabel}
        </button>
      )}
      {onDelete && (
        <button
          onClick={onDelete}
          className={`${baseClass} border border-[#DC2626] text-[#DC2626] hover:bg-[#DC2626] hover:text-white`}
        >
          {deleteLabel}
        </button>
      )}
    </div>
  )
}
