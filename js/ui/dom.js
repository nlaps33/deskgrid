// Tiny DOM helper. All text goes in through textContent, never innerHTML, so user notes are safe.
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'dataset') Object.assign(el.dataset, v);
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = !!v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export function mount(root, ...nodes) {
  root.replaceChildren(...nodes.flat().filter(Boolean));
}

export function select(name, options, value, onChange, { label, all } = {}) {
  return h(
    'select',
    { name, 'aria-label': label || name, onChange: (e) => onChange(e.target.value) },
    all ? h('option', { value: '' }, all) : null,
    options.map((o) => {
      const [val, text] = Array.isArray(o) ? o : [o, o];
      const opt = h('option', { value: val }, text);
      if (val === value) opt.selected = true;
      return opt;
    }),
  );
}

export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');
