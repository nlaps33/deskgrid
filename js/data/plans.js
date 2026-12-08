// Pricing: two one-time unlocks. Each feature listed here is built and gated in the app;
// nothing planned-but-unbuilt is sold here.
export const PLANS = [
  {
    id: 'operator',
    name: 'Operator Unlock',
    price: 24,
    priceLabel: '$24 one-time',
    blurb: 'For one person running the list.',
    grants: ['unlimited', 'customTopics'],
    features: ['Unlimited active items', 'Custom topics: your own checklists, notes and watch-outs'],
  },
  {
    id: 'bundle',
    name: 'Crew + Topic Pack Bundle',
    price: 44,
    priceLabel: '$44 one-time',
    blurb: 'For a crew that wants the playbooks ready on day one.',
    grants: ['unlimited', 'customTopics', 'packs'],
    features: [
      'Unlimited active items',
      'Custom topics',
      'Starter topic packs: Field & Site Ops, Client & Quote Follow-Ups, Service/Dispatch',
    ],
  },
];

export const planById = (id) => PLANS.find((p) => p.id === id) || null;

/** Does a license (or none) grant a feature? feature: 'unlimited' | 'customTopics' | 'packs'. */
export function licenseAllows(license, feature) {
  if (!license?.unlocked) return false;
  const plan = planById(license.plan) || planById('operator'); // older unlocks had no plan
  return plan.grants.includes(feature);
}
