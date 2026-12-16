import { api } from "./api";

export const MIDTRANS_CLIENT_KEY =
  process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "Mid-client-zl4NzNDbY417dkML";

export const MIDTRANS_IS_PRODUCTION =
  process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";

export const MIDTRANS_SNAP_SCRIPT_URL = MIDTRANS_IS_PRODUCTION
  ? "https://app.midtrans.com/snap/snap.js"
  : "https://app.sandbox.midtrans.com/snap/snap.js";

export async function triggerCreatorMidtransCheckout(callbacks: {
  onSuccess: () => void;
  onPending: () => void;
  onError: () => void;
}) {
  const res = await api.post("/payment/creator-checkout");
  const { token, order_id, redirect_url } = res.data;

  if (typeof window !== "undefined" && (window as any).snap && token) {
    (window as any).snap.pay(token, {
      onSuccess: async () => {
        try {
          if (order_id) {
            await api.post("/payment/verify-creator-payment", { orderId: order_id });
          }
        } catch {
          // webhook fallback
        }
        callbacks.onSuccess();
      },
      onPending: () => {
        callbacks.onPending();
      },
      onError: () => {
        callbacks.onError();
      },
      onClose: async () => {
        if (!order_id) return;
        try {
          const verifyRes = await api.post("/payment/verify-creator-payment", {
            orderId: order_id,
          });
          if (verifyRes.data?.paid) {
            callbacks.onSuccess();
          }
        } catch {
          // ignore
        }
      },
    });
    return true;
  }

  if (redirect_url && typeof window !== "undefined") {
    window.location.href = redirect_url;
    return true;
  }

  return false;
}

