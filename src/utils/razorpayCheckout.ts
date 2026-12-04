export interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (response: { error?: { description?: string; reason?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let scriptLoadPromise: Promise<void> | null = null;

export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Razorpay Checkout requires a browser environment.'));
  }
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          scriptLoadPromise = null;
          reject(new Error('Unable to load Razorpay Checkout.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Unable to load Razorpay Checkout. Check your internet connection.'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export async function openRazorpayModal(options: {
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  orderNumber: string;
  tableNumber: string;
  customerName?: string;
  onSuccess: (payload: RazorpaySuccessPayload) => Promise<void> | void;
  onFailure: (reason: string) => Promise<void> | void;
  onDismiss: () => Promise<void> | void;
}): Promise<void> {
  await loadRazorpayCheckoutScript();
  if (!window.Razorpay) {
    throw new Error('Razorpay Checkout failed to initialize.');
  }

  let settled = false;
  const rzp = new window.Razorpay({
    key: options.keyId,
    amount: options.amount,
    currency: options.currency,
    name: 'ADUKKALA | അടുക്കള',
    description: `Order #${options.orderNumber} · Table ${options.tableNumber}`,
    order_id: options.razorpayOrderId,
    prefill: options.customerName ? { name: options.customerName } : undefined,
    notes: {
      orderNumber: options.orderNumber,
      tableNumber: options.tableNumber
    },
    theme: {
      color: '#596B45'
    },
    handler: async (response: RazorpaySuccessPayload) => {
      if (settled) return;
      settled = true;
      await options.onSuccess(response);
    },
    modal: {
      ondismiss: async () => {
        if (settled) return;
        settled = true;
        await options.onDismiss();
      }
    }
  });

  rzp.on('payment.failed', async (errPayload) => {
    if (settled) return;
    settled = true;
    const reason =
      errPayload?.error?.description ||
      errPayload?.error?.reason ||
      "Payment wasn't completed.";
    await options.onFailure(reason);
  });

  rzp.open();
}
