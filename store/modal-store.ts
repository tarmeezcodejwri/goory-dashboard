import { create } from 'zustand'

type ModalType =
  | 'product'
  | 'productDetails'
  | 'customer'
  | 'customerDetails'
  | 'order'
  | 'orderDetails'
  | 'coupon'
  | 'review'
  | 'reviewReply'
  | 'category'
  | 'paymentMethod'
  | 'shippingZone'
  | 'invoice'
  | 'deleteConfirm'
  | 'term'
  | 'banner'
  | 'pageContent'
  | 'exportReport'

interface ModalState {
  activeModal: ModalType | null
  modalData: Record<string, unknown> | null
  openModal: (modal: ModalType, data?: Record<string, unknown>) => void
  closeModal: () => void
}

export const useModalStore = create<ModalState>((set) => ({
  activeModal: null,
  modalData: null,
  openModal: (modal, data) => set({ activeModal: modal, modalData: data ?? null }),
  closeModal: () => set({ activeModal: null, modalData: null }),
}))
