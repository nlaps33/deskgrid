// Checkout + license unlock, through Gumroad (live since Dec 2026).
//
// Checkout: each plan has a Gumroad product link (CONFIG.checkout). The button opens it in a new
// tab; Gumroad takes the payment and shows/emails the buyer a license key.
// License: the key is checked in the browser with Gumroad's public license API
// (POST api.gumroad.com/v2/licenses/verify, CORS-enabled, no secret needed), against the
// Operator product first, then the Bundle. Refunded or charged-back keys are refused.
// No card data ever touches DeskGrid. No secret keys live here.
import { CONFIG } from '../config.js';

const linkFor = (plan, cfg = CONFIG) => cfg.checkout?.[plan]?.url || '';

/** True when no checkout link is configured (used by tests and forks without a store). */
export const checkoutIsStub = (cfg = CONFIG) => !linkFor('operator', cfg);
export const licenseIsStub = (cfg = CONFIG) => !cfg.licenseVerifyUrl || !cfg.checkout?.operator?.productId;

/** Returns { ok, url?, stub?, message }. Charges nothing itself: Gumroad takes the payment. */
export async function startCheckout({ plan = 'operator' } = {}, cfg = CONFIG) {
  const url = linkFor(plan, cfg);
  if (!url) return { ok: false, stub: true, message: 'Checkout is not set up in this copy of DeskGrid.' };
  return { ok: true, url };
}

/** Plans tried in this order; a key belongs to one product only. */
const VERIFY_ORDER = ['operator', 'bundle'];

/** Returns { valid, plan?, message }. fetchImpl is for tests. */
export async function verifyLicense(key, cfg = CONFIG, fetchImpl = globalThis.fetch) {
  const k = (key || '').trim();
  if (!k) return { valid: false, message: 'Enter a license key.' };
  if (licenseIsStub(cfg)) return { valid: false, message: 'License check is not set up in this copy of DeskGrid.' };
  let reached = false;
  for (const plan of VERIFY_ORDER) {
    const productId = cfg.checkout?.[plan]?.productId;
    if (!productId) continue;
    try {
      const body = new URLSearchParams({ product_id: productId, license_key: k, increment_uses_count: 'false' });
      const res = await fetchImpl(cfg.licenseVerifyUrl, { method: 'POST', body });
      reached = true;
      const data = await res.json().catch(() => ({}));
      if (!data.success) continue; // 404 = not a key for this product
      const p = data.purchase || {};
      if (p.refunded || p.chargebacked || p.disputed) {
        return { valid: false, message: 'That key belongs to a refunded purchase.' };
      }
      return { valid: true, plan, message: 'Unlocked.' };
    } catch {
      /* network error: try the next product, report below if none answered */
    }
  }
  return reached
    ? { valid: false, message: "That key wasn't recognised. Copy it from your Gumroad receipt and try again." }
    : { valid: false, message: 'Could not reach Gumroad to check the key. Check your connection and try again.' };
}
