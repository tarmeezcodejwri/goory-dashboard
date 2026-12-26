import type { DeliveryGroup, Order } from '@/types'

/**
 * The parcel's own progress, when the SIM is handed over apart from it (eSIM or
 * branch pickup). Staff move the parcel; the SIM is completed in the SIM queue.
 * The order's status follows whichever of the two is behind.
 */
export function separateParcel(order: Order): { parcel: DeliveryGroup; sim: DeliveryGroup } | null {
  const sim = order.deliveryGroups?.find((group) => group.code === 'sim')
  const parcel = order.deliveryGroups?.find((group) => group.code === 'shipping')
  return sim && parcel && (sim.method === 'esim' || sim.method === 'branch_pickup') ? { parcel, sim } : null
}