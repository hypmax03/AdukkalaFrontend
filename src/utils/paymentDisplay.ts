import type { PaymentMethod, PaymentStatus } from '../types';

export function isPaymentPaid(status?: PaymentStatus | string | null): boolean {
  return status === 'PAID' || status === 'paid';
}

export function isPaymentFailed(status?: PaymentStatus | string | null): boolean {
  return status === 'FAILED' || status === 'failed';
}

export function isPaymentRefunded(status?: PaymentStatus | string | null): boolean {
  return status === 'REFUNDED' || status === 'refunded';
}

export function isPaymentPending(status?: PaymentStatus | string | null): boolean {
  return !isPaymentPaid(status) && !isPaymentFailed(status) && !isPaymentRefunded(status);
}

export function isOnlinePaymentMethod(method?: PaymentMethod | string | null): boolean {
  return method === 'RAZORPAY' || method === 'upi' || method === 'card';
}

export function formatPaymentMethodLabel(method?: PaymentMethod | string | null): string {
  switch (method) {
    case 'RAZORPAY':
      return 'Pay Online (Razorpay)';
    case 'PAY_AT_COUNTER':
    case 'counter':
      return 'Pay at Counter';
    case 'upi':
      return 'UPI';
    case 'card':
      return 'Card';
    case 'cash':
      return 'Cash';
    default:
      return 'Pay at Counter';
  }
}

export function formatPaymentStatusLabel(status?: PaymentStatus | string | null): string {
  if (isPaymentPaid(status)) return 'Paid';
  if (isPaymentFailed(status)) return 'Failed';
  if (isPaymentRefunded(status)) return 'Refunded';
  return 'Pending';
}

export function getPaymentStatusToneClass(status?: PaymentStatus | string | null): string {
  if (isPaymentPaid(status)) {
    return 'bg-[#596B45]/15 text-[#596B45] border-[#596B45]/30';
  }
  if (isPaymentFailed(status)) {
    return 'bg-rose-100 text-rose-800 border-rose-200';
  }
  if (isPaymentRefunded(status)) {
    return 'bg-purple-100 text-purple-800 border-purple-200';
  }
  return 'bg-amber-100 text-amber-800 border-amber-200';
}
