// Runtime config. Checkout is live through Gumroad (public links only, no secret keys).
// Override any value with window.DESKGRID_CONFIG before main.js loads.
// Never put a secret key here: this file is served to the browser.
const defaults = {
  // Gumroad products (public links and product ids; nothing secret). Gumroad takes the payment
  // and issues the license key. See js/core/payments.js.
  checkout: {
    operator: { url: 'https://nlapsconsulting.gumroad.com/l/deskgrid-operator', productId: 'kd36hzCy09lk-nxkr-zHxg==' },
    bundle: { url: 'https://nlapsconsulting.gumroad.com/l/deskgrid-bundle', productId: 'TKK1rtvmGZKH0qEzVp_pIQ==' },
  },
  // Gumroad's public license check (CORS-enabled, no key needed).
  licenseVerifyUrl: 'https://api.gumroad.com/v2/licenses/verify',
  // Your own server route that suggests topics for free text (see js/core/triggers.js).
  aiEndpoint: '',
  // Anonymous visit counter (GoatCounter, no cookies). Empty = off.
  goatcounter: 'https://deskgrid.goatcounter.com/count',
  // Prices and tiers live in js/data/plans.js.
  // Active items allowed in "My Active View" before the unlock prompt.
  freeActiveLimit: 15,
};

export const CONFIG = { ...defaults, ...(globalThis.DESKGRID_CONFIG || {}) };
