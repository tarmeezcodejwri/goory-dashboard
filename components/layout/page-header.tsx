interface PageHeaderProps {
  title: string
  description?: string
  action?: React.ReactNode
  breadcrumb?: string
}

export function PageHeader({ title, description, action, breadcrumb }: PageHeaderProps) {
  return (
    <div className="flex min-w-0 flex-wrap items-start justify-between gap-3 sm:flex-nowrap sm:items-center">
      <div className="min-w-0 space-y-1">
        <h1 className="text-[24px] leading-[1.4] font-medium text-black sm:text-[28px] sm:font-normal">{title}</h1>
        {breadcrumb && <p className="text-xs leading-[18px] text-goory-muted">{breadcrumb}</p>}
        {description && (
          <p className="text-xs leading-[18px] text-goory-muted">{description}</p>
        )}
      </div>
      {action && <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">{action}</div>}
    </div>
  )
}
