// Starter topic packs, included with the Crew + Topic Pack Bundle.
// Same shape as js/data/topics.js. Generic examples; every team should adapt them.
export const TOPIC_PACKS = [
  {
    id: 'field-site',
    name: 'Field & Site Ops',
    topics: [
      {
        id: 'pk-previsit',
        name: 'Pre-visit prep',
        keywords: ['site visit', 'walkthrough', 'walk-through', 'pre-visit', 'prep'],
        checklist: ['Confirm the address and contact on the item', 'Check tools, PPE and paperwork the night before', 'Share the arrival time with the contact'],
        standardNote: 'Visit prepped: contact confirmed, kit checked, arrival time shared.',
        watchOuts: ['A missing permit or form wastes the whole trip.', 'Confirm parking for larger vehicles.'],
      },
      {
        id: 'pk-weather',
        name: 'Weather delay',
        keywords: ['weather', 'rain', 'storm', 'snow', 'wind', 'delay'],
        checklist: ['Decide go / no-go by a set time', 'Tell the client and the crew the same message', 'Set the new date on the item'],
        standardNote: 'Weather delay: client and crew told; new date set.',
        watchOuts: ['Put the go / no-go time in writing so nobody drives out.'],
      },
      {
        id: 'pk-delivery',
        name: 'Materials delivery',
        keywords: ['delivery', 'materials', 'shipment', 'drop off', 'backorder'],
        checklist: ['Confirm the delivery window and drop spot', 'Name who signs for it', 'Check the delivery against the order'],
        standardNote: 'Delivery confirmed: window, drop spot and receiver logged; checked against the order.',
        watchOuts: ['Note damage on the delivery slip before signing.'],
      },
    ],
  },
  {
    id: 'client-quote',
    name: 'Client & Quote Follow-Ups',
    topics: [
      {
        id: 'pk-quote',
        name: 'Quote follow-up',
        keywords: ['quote', 'estimate', 'proposal', 'bid'],
        checklist: ['Follow up 2–3 business days after sending', 'Ask one clear question (go-ahead, changes, or timing)', 'Set the next follow-up date'],
        standardNote: 'Quote followed up; asked about go-ahead and timing; next follow-up set.',
        watchOuts: ['Note when the quote expires.', 'Two follow-ups with no reply: ask if it is still wanted.'],
      },
      {
        id: 'pk-change',
        name: 'Change request',
        keywords: ['change request', 'change order', 'scope', 'extra work', 'add-on'],
        checklist: ['Write the change in one sentence', 'Confirm price and time impact', 'Get a written OK before starting'],
        standardNote: 'Change written up with price and time impact; written OK received.',
        watchOuts: ['Verbal OKs are easy to forget. Get it in writing.'],
      },
      {
        id: 'pk-payment',
        name: 'Payment reminder',
        keywords: ['overdue payment', 'past due', 'unpaid', 'reminder', 'balance'],
        checklist: ['Check the invoice number and amount', 'Send a short, friendly reminder', 'Log the reply and the promised date'],
        standardNote: 'Reminder sent for the open balance; promised date logged.',
        watchOuts: ['Keep it factual and polite; you will work with them again.'],
      },
    ],
  },
  {
    id: 'service-dispatch',
    name: 'Service/Dispatch',
    topics: [
      {
        id: 'pk-dispatch',
        name: 'Dispatch handoff',
        keywords: ['dispatch', 'assign', 'route', 'tech', 'job ticket'],
        checklist: ['Assign one owner on the item', 'Send address, contact and job notes together', 'Confirm the tech has acknowledged'],
        standardNote: 'Dispatched: owner set, job details sent, acknowledgement received.',
        watchOuts: ['A job sent to "the team" is a job sent to nobody.'],
      },
      {
        id: 'pk-callback',
        name: 'Callback / warranty',
        keywords: ['callback', 'call back', 'warranty', 'came back', 'repeat visit'],
        checklist: ['Link to the original job', 'Ask what changed since the first visit', 'Book the return visit and log the cause'],
        standardNote: 'Callback logged against the original job; return visit booked; cause noted.',
        watchOuts: ['Track repeat causes; they show what to fix first.'],
      },
      {
        id: 'pk-parts',
        name: 'Parts on order',
        keywords: ['parts', 'part', 'on order', 'ordered', 'eta'],
        checklist: ['Log the part, supplier and order number', 'Note the ETA and set a check-in date', 'Tell the client the expected date'],
        standardNote: 'Part ordered; supplier, order number and ETA logged; client told.',
        watchOuts: ['Re-check the ETA a day before it is due.'],
      },
    ],
  },
];

export const packTopics = () => TOPIC_PACKS.flatMap((p) => p.topics.map((t) => ({ ...t, pack: p.name })));
