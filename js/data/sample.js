// 100% fictional sample data. Every person, company and place here is made up.
// Dates are offsets from "today" so the sample always looks current.
import { addDays, isoDate } from '../core/dates.js';

export const SAMPLE_TEAM = 'Harbor Lane Field Crew (fictional)';
export const OWNERS = ['Maya Ortiz', 'Devon Price', 'Priya Nair', 'Sam Kowalski', 'Jordan Bell'];
export const STATUSES = ['New', 'In progress', 'Waiting on reply', 'Needs follow-up', 'Scheduled', 'Closed'];
export const PRIORITIES = ['High', 'Medium', 'Low'];
export const CATEGORIES = ['Site visit', 'Equipment', 'Vendor', 'Client request', 'Inspection', 'Paperwork'];

// [title, category, status, owner idx, priority, lastTouch offset, nextStep, nextDue offset|null, notes[[offset, text]], closed offset]
const ROWS = [
  ['Gate code for Elm Row storage yard', 'Site visit', 'Waiting on reply', 0, 'High', -6, 'Call yard office for the new gate code', -2, [[-6, 'Left voicemail asking for the new gate code.']]],
  ['Generator rental return — Unit 7', 'Equipment', 'Needs follow-up', 1, 'High', -3, 'Confirm pickup time with rental desk', -1, [[-3, 'Rental desk said pickup Thursday, not confirmed.']]],
  ['Invoice #4471 overcharge on fuel line', 'Vendor', 'Waiting on reply', 2, 'Medium', -8, 'Chase corrected invoice', 1, [[-8, 'Sent the two questioned lines to Bluecrest Supply (fictional).']]],
  ['Reschedule walk-through at Pine Terrace', 'Client request', 'Needs follow-up', 3, 'Medium', -2, 'Offer two new time windows', 0, [[-2, 'Client asked to move the visit because of weather.']]],
  ['Trailer hitch inspection', 'Inspection', 'Scheduled', 4, 'Low', -1, 'Inspection booked', 3, [[-1, 'Booked with the shop for Friday morning.']]],
  ['Handoff: Cedar Point punch list', 'Client request', 'In progress', 0, 'High', -4, 'Write handoff note before leave', 0, [[-4, 'Covering for Devon next week — needs a handoff.']]],
  ['Safety: loose railing on loading dock', 'Inspection', 'In progress', 1, 'High', -1, 'Confirm repair crew arrival', 1, [[-1, 'Area taped off. Lead told same day.']]],
  ['Collect signed work order — Lot 12', 'Paperwork', 'Waiting on reply', 2, 'Medium', -5, 'Resend work order PDF', -1, [[-5, 'Sent work order for signature.']]],
  ['Order replacement PPE kits', 'Equipment', 'New', 3, 'Medium', 0, 'Get two quotes', 2, []],
  ['Key pickup for Maple Court units', 'Site visit', 'Scheduled', 4, 'Medium', -1, 'Pick up keys from front desk', 1, [[-1, 'Front desk holds keys until 5 pm.']]],
  ['Vendor insurance certificate expired', 'Paperwork', 'Needs follow-up', 0, 'High', -9, 'Request current certificate', -4, [[-9, 'Certificate on file expired last month.']]],
  ['Monthly visit — North Yard', 'Site visit', 'Scheduled', 1, 'Low', -7, 'Visit on calendar', 5, [[-7, 'Calendar invite sent.']]],
  ['Client asked for photo update', 'Client request', 'New', 2, 'Low', 0, 'Take progress photos on next visit', 3, []],
  ['Billing credit for cancelled visit', 'Vendor', 'Waiting on reply', 3, 'Low', -4, 'Check credit appears on statement', 4, [[-4, 'Vendor agreed to a credit by phone.']]],
  ['Pressure washer pickup', 'Equipment', 'Needs follow-up', 4, 'Medium', -6, 'Call rental shop about pickup window', -3, [[-6, 'Pickup missed; shop to call back.']]],
  ['Lockbox swap at Willow St', 'Site visit', 'In progress', 0, 'Medium', -2, 'Install new lockbox', 2, [[-2, 'New lockbox delivered to the office.']]],
  ['Quarterly inspection prep', 'Inspection', 'In progress', 1, 'Medium', -3, 'Finish checklist', 6, [[-3, 'Half the checklist done.']]],
  ['Out of office coverage — Priya', 'Paperwork', 'Scheduled', 2, 'Low', -2, 'Reassign open items before Friday', 4, [[-2, 'Covering list drafted.']]],
  ['Fence repair quote', 'Vendor', 'New', 3, 'Low', -1, 'Request quote from two vendors', 5, []],
  ['Near miss report — ladder', 'Inspection', 'Needs follow-up', 4, 'High', -2, 'File near miss form', -1, [[-2, 'Ladder slipped; no injury. Lead told.']]],
  ['Client portal login trouble', 'Client request', 'In progress', 0, 'Low', -1, 'Walk client through reset', 1, [[-1, 'Client could not reset the password.']]],
  ['Snow removal schedule', 'Vendor', 'Scheduled', 1, 'Medium', -5, 'Confirm schedule window with plow vendor', 7, [[-5, 'Draft schedule shared.']]],
  ['Returned keys — Birch Hall', 'Site visit', 'Closed', 2, 'Low', -1, 'Done', null, [[-1, 'Keys returned to front desk.']], -1],
  ['Invoice #4402 paid', 'Vendor', 'Closed', 3, 'Low', -2, 'Done', null, [[-2, 'Payment confirmed.']], -2],
  ['Ladder rack install', 'Equipment', 'Closed', 4, 'Medium', -3, 'Done', null, [[-3, 'Installed on truck 3.']], -3],
  ['Signed work order — Lot 9', 'Paperwork', 'Closed', 0, 'Medium', -1, 'Done', null, [[-1, 'Signed copy filed.']], 0],
  ['Monthly visit — South Yard', 'Site visit', 'Closed', 1, 'Low', -9, 'Done', null, [[-9, 'Visit complete, photos filed.']], -9],
  ['Vendor onboarding packet', 'Paperwork', 'New', 2, 'Medium', 0, 'Send packet to new vendor', 2, []],
];

let seq = 0;
export function makeId() {
  seq += 1;
  return `it_${Date.now().toString(36)}_${seq}`;
}

export function sampleItems(today = new Date()) {
  const day = (n) => isoDate(addDays(today, n));
  return ROWS.map(([title, category, status, ownerIdx, priority, touch, nextStep, due, notes, closed], i) => ({
    id: `s${i + 1}`,
    title,
    category,
    status,
    owner: OWNERS[ownerIdx],
    priority,
    lastTouch: day(touch),
    nextStep,
    nextDue: due === null ? null : day(due),
    waitingSince: status === 'Waiting on reply' ? day(touch) : null,
    closedAt: closed === undefined ? null : day(closed),
    createdAt: day(Math.min(touch, -1) - 3),
    notes: notes.map(([o, text]) => ({ at: day(o), by: OWNERS[ownerIdx], text })),
    checks: {},
  }));
}

export const SAMPLE_TARGET = 10; // closures per week

/** Practice rows: made up, marked by this title prefix. Renaming a row drops the mark and keeps it. */
export const PRACTICE_PREFIX = 'Practice · ';
export const isPractice = (it) => typeof it?.title === 'string' && it.title.startsWith(PRACTICE_PREFIX);

// [title, category, status, priority, days since last touch (negative), next step, due (days from today or null)]
const PRACTICE = [
  ['Call back about the driveway quote', 'Client request', 'Waiting on reply', 'High', -4, 'Call to see if they want to go ahead', null],
  ['Confirm the skid steer return with the rental yard', 'Equipment', 'Scheduled', 'High', -2, 'Confirm the pickup time', 0],
  ['Get the gate code for the Elm St job', 'Site visit', 'Needs follow-up', 'Medium', -3, 'Ask the owner who holds the code', -1],
  ['Question two lines on the lumber invoice', 'Vendor', 'Waiting on reply', 'Medium', -3, 'Ask for a corrected invoice', null],
  ['Book the final inspection', 'Inspection', 'New', 'Low', -1, 'Call the inspector office', 5],
];

/** Five made-up rows for My Active View, dated so Today's Five fills at once (four of five are due). */
export function practiceItems(today = new Date(), owner = 'Me') {
  const day = (n) => isoDate(addDays(today, n));
  return PRACTICE.map(([title, category, status, priority, touch, nextStep, due]) => ({
    id: makeId(),
    title: PRACTICE_PREFIX + title,
    category,
    status,
    owner,
    priority,
    lastTouch: day(touch),
    nextStep,
    nextDue: due === null ? null : day(due),
    waitingSince: status === 'Waiting on reply' ? day(touch) : null,
    closedAt: null,
    createdAt: day(touch - 1),
    notes: [{ at: day(touch), by: owner, text: 'Practice row, made up. Rename it to keep it, or remove all practice rows from the banner.' }],
    checks: {},
  }));
}
