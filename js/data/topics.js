// Topic packs for the Topic / Keyword Trigger helper. Plain data: a team pack is a file, not code.
// keywords are matched as whole words/phrases, case-insensitive (see js/core/triggers.js).
export const TOPICS = [
  {
    id: 'site-access',
    name: 'Site access',
    keywords: ['site access', 'gate', 'gate code', 'key', 'keys', 'lockbox', 'access'],
    checklist: [
      'Confirm who holds the key or code',
      'Confirm the arrival window with the contact',
      'Note parking / entry instructions on the item',
    ],
    standardNote: 'Access confirmed: contact, arrival window and entry instructions logged.',
    watchOuts: ['Codes change — re-confirm the day before.', 'Never store a code in a shared note.'],
  },
  {
    id: 'equipment-return',
    name: 'Equipment return',
    keywords: ['equipment', 'return', 'rental', 'pickup', 'pick up', 'trailer', 'generator'],
    checklist: [
      'Confirm the return date with the vendor',
      'Photo the equipment before pickup',
      'Get a return receipt or reference number',
    ],
    standardNote: 'Return scheduled; photos taken; receipt/reference logged.',
    watchOuts: ['Late returns often bill a full extra day.', 'Check for attachments left on site.'],
  },
  {
    id: 'invoice',
    name: 'Invoice question',
    keywords: ['invoice', 'billing', 'payment', 'paid', 'overcharge', 'credit'],
    checklist: [
      'Match the invoice to the work order',
      'List the exact lines in question',
      'Agree a date for the corrected invoice',
    ],
    standardNote: 'Invoice reviewed against the work order; questioned lines sent; correction date agreed.',
    watchOuts: ['Keep the original invoice; log the corrected one separately.'],
  },
  {
    id: 'scheduling',
    name: 'Scheduling',
    keywords: ['schedule', 'reschedule', 'calendar', 'appointment', 'visit', 'window'],
    checklist: [
      'Offer two time options',
      'Confirm in writing',
      'Set the next check-in date on the item',
    ],
    standardNote: 'Visit confirmed in writing; next check-in set.',
    watchOuts: ['Weather-dependent work: set a backup day up front.'],
  },
  {
    id: 'safety',
    name: 'Safety',
    keywords: ['safety', 'hazard', 'ppe', 'incident', 'near miss', 'unsafe'],
    checklist: [
      'Stop and make the area safe',
      'Tell the item owner and the team lead the same day',
      'Log what happened, when and who was told',
    ],
    standardNote: 'Safety item logged; area made safe; lead informed same day.',
    watchOuts: ['Follow your own company safety policy first; this checklist does not replace it.'],
  },
  {
    id: 'handoff',
    name: 'Handoff',
    keywords: ['handoff', 'hand off', 'handover', 'reassign', 'covering', 'out of office'],
    checklist: [
      'Write the current state in one note',
      'Set the next step and due date',
      'Change the owner and tell them',
    ],
    standardNote: 'Handed off: current state, next step and due date written; new owner told.',
    watchOuts: ['An item with no next step is an item nobody owns.'],
  },
];
