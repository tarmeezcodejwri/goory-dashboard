import type { mapCategory } from './api-mappers'

type Category = ReturnType<typeof mapCategory>
export type CategoryRow = Category & {
  path: string
  ancestors: string[]
  height: number
  visible: boolean
}

/** The admin list includes hidden branches. Keep their own switch independent of inherited visibility. */
export function categoryRows(categories: Category[]): CategoryRow[] {
  const children = new Map<string, Category[]>()
  for (const item of categories) {
    const key = item.parentId ?? ''
    const group = children.get(key) ?? []
    group.push(item)
    children.set(key, group)
  }

  const rows: CategoryRow[] = []
  const visited = new Set<string>()
  function visit(item: Category, parent?: CategoryRow): number {
    if (visited.has(item.id)) return 0
    visited.add(item.id)
    const row: CategoryRow = {
      ...item,
      path: parent ? parent.path + ' / ' + item.name : item.name,
      ancestors: parent ? [...parent.ancestors, parent.id] : [],
      height: 1,
      visible: item.isActive && (parent?.visible ?? !item.parentId),
    }
    rows.push(row)
    for (const child of children.get(item.id) ?? []) {
      row.height = Math.max(row.height, 1 + visit(child, row))
    }
    return row.height
  }
  for (const root of children.get('') ?? []) visit(root)
  // Leave malformed imported rows accessible so an admin can move them back to the root.
  for (const item of categories) if (!visited.has(item.id)) visit(item)
  return rows
}

export function parentOptions(rows: CategoryRow[], id?: string) {
  const height = rows.find(row => row.id === id)?.height ?? 1
  return rows.filter(row => row.id !== id && (!id || !row.ancestors.includes(id))
    && row.ancestors.length + 1 + height <= 3)
}

export function productCategories(rows: CategoryRow[]) {
  return rows.map(row => ({ id: row.id, name: row.path + (row.visible ? '' : ' (مخفي)') }))
}
