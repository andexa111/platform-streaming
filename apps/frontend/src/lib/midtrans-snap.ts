import { api } from "./api";

/**
 * Daftar akun khusus pengujian integrasi Midtrans Sandbox (kontributor1-3 & peserta1-3).
 * User di luar daftar ini tetap menggunakan alur pembayaran transfer bank manual.
 */
export const MIDTRANS_TEST_EMAILS: ReadonlySet<string> = new Set([
  "midtrans.kontributor1@sinea.id",
  "midtrans.kontributor2@sinea.id",
  "midtrans.kontributor3@sinea.id",
  "midtrans.peserta1@sinea.id",
  "midtrans.peserta2@sinea.id",
  "midtrans.peserta3@sinea.id",
]);

export function isMidtransTestAccount(email?: string | null): boolean {
  if (!email) return false;
  return MIDTRANS_TEST_EMAILS.has(email.trim().toLowerCase());
}

export const MIDTRANS_CLIENT_KEY =
  process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "Mid-client-zl4NzNDbY417dkML";

export const MIDTRANS_IS_PRODUCTION =
  process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";

export const MIDTRANS_SNAP_SCRIPT_URL = MIDTRANS_IS_PRODUCTION
  ? "https://app.midtrans.com/snap/snap.js"
  : "https://app.sandbox.midtrans.com/snap/snap.js";

export interface CreatorMidtransCallbacks {
  onCreated?: (meta: { orderId: string; amount: number; slots?: number; snapToken?: string }) => void;
  onSuccess: (verifyData?: { slotsAdded?: number; amount?: number; orderId?: string }) => void | Promise<void>;
  onPending: () => void;
  onError: () => void;
}

let snapLoadPromise: Promise<boolean> | null = null;

export function ensureMidtransSnapLoaded(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if ((window as any).snap) return Promise.resolve(true);
  if (snapLoadPromise) return snapLoadPromise;

  snapLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${MIDTRANS_SNAP_SCRIPT_URL}"]`
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean((window as any).snap)));
      existing.addEventListener("error", () => resolve(false));
      setTimeout(() => resolve(Boolean((window as any).snap)), 3000);
      return;
    }

    const script = document.createElement("script");
    script.src = MIDTRANS_SNAP_SCRIPT_URL;
    script.setAttribute("data-client-key", MIDTRANS_CLIENT_KEY);
    script.async = true;
    script.onload = () => resolve(Boolean((window as any).snap));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

  return snapLoadPromise;
}

export async function resumeCreatorMidtransPayment(
  token: string,
  orderId: string,
  callbacks: CreatorMidtransCallbacks,
  redirectUrl?: string
): Promise<boolean> {
  await ensureMidtransSnapLoaded();

  if (typeof window !== "undefined" && (window as any).snap && token) {
    (window as any).snap.pay(token, {
      onSuccess: async () => {
        let verifyData: { slotsAdded?: number; amount?: number } = {};
        try {
          if (orderId) {
            const vRes = await api.post("/payment/verify-creator-payment", { orderId });
            verifyData = vRes.data || {};
          }
        } catch {
          // webhook fallback
        }
        await callbacks.onSuccess({ ...verifyData, orderId });
      },
      onPending: () => {
        callbacks.onPending();
      },
      onError: () => {
        callbacks.onError();
      },
      onClose: async () => {
        if (!orderId) return;
        try {
          const verifyRes = await api.post("/payment/verify-creator-payment", {
            orderId,
          });
          if (verifyRes.data?.paid) {
            await callbacks.onSuccess({ ...verifyRes.data, orderId });
          }
        } catch {
          // ignore
        }
      },
    });
    return true;
  }

  if (redirectUrl && typeof window !== "undefined") {
    window.location.href = redirectUrl;
    return true;
  }

  return false;
}

export async function triggerCreatorMidtransCheckout(
  callbacks: CreatorMidtransCallbacks
): Promise<boolean> {
  const res = await api.post("/payment/creator-checkout");
  const { token, order_id, redirect_url, amount } = res.data;
  if (order_id) {
    callbacks.onCreated?.({ orderId: order_id, amount, snapToken: token });
  }
  return resumeCreatorMidtransPayment(token, order_id, callbacks, redirect_url);
}

export async function triggerCreatorExtraSlotCheckout(
  packages: number,
  callbacks: CreatorMidtransCallbacks
): Promise<boolean> {
  const res = await api.post("/payment/creator-extra-slot", { packages });
  const { token, order_id, redirect_url, amount, slots } = res.data;
  if (order_id) {
    callbacks.onCreated?.({ orderId: order_id, amount, slots, snapToken: token });
  }
  return resumeCreatorMidtransPayment(token, order_id, callbacks, redirect_url);
}
