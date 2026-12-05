'use client';

interface RazorpayCheckoutOptions {
  keyId: string;
  orderId: string;
  amountMinor: number;
  currency?: string;
  name?: string;
  description?: string;
  prefillName?: string;
  prefillEmail?: string;
  onSuccess?: (response: {
    razorpay_payment_id: string;
    razorpay_order_id: string;
    razorpay_signature: string;
  }) => void;
  onDismiss?: () => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

let razorpayScriptPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayScriptPromise) return razorpayScriptPromise;

  razorpayScriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  return razorpayScriptPromise;
}

export async function openRazorpayCheckout(
  opts: RazorpayCheckoutOptions,
): Promise<boolean> {
  const loaded = await loadRazorpayCheckoutScript();
  if (!loaded || !window.Razorpay) return false;

  const instance = new window.Razorpay({
    key: opts.keyId,
    amount: opts.amountMinor,
    currency: opts.currency || 'INR',
    name: opts.name || 'Northstar Workspace',
    description: opts.description || 'Verified Payment',
    order_id: opts.orderId,
    prefill: {
      name: opts.prefillName || undefined,
      email: opts.prefillEmail || undefined,
    },
    theme: { color: '#008069' },
    handler: (resp: {
      razorpay_payment_id: string;
      razorpay_order_id: string;
      razorpay_signature: string;
    }) => {
      opts.onSuccess?.(resp);
    },
    modal: {
      ondismiss: () => {
        opts.onDismiss?.();
      },
    },
  });

  instance.open();
  return true;
}
