interface PageHeaderProps {
  title: string
  description?: string
  action?: React.ReactNode
  breadcrumb?: string
}

export function PageHeader({ title, description, action, breadcrumb }: PageHeaderProps) {
  return (
    <div className="flex flex-row flex-wrap justify-between items-start gap-3 sm:flex-nowrap sm:items-center">
      <div className="flex flex-col items-start gap-0.5">
        {breadcrumb ? (
          <p className="text-[12px] leading-[18px] text-[#6A7282]">{breadcrumb}</p>
        ) : null}
        <h1 className="text-[22px] sm:text-[28px] leading-[42px] font-normal text-[#000000]">{title}</h1>
        {description && (
          <p className="text-[12px] leading-[18px] text-[#6A7282]">{description}</p>
        )}
      </div>
      {action && <div className="flex items-center gap-2 shrink-0">{action}</div>}
    </div>
  )
}
