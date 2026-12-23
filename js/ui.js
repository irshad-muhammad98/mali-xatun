// پارچە بچووکەکانی ڕووکار: دروستکردنی توخم، پەڕەی خوارەوە (sheet)، ئاگاداری، ناردن.
import { icon } from './icons.js';
import { latin, parseNumber, ku } from './util.js';
import { UNITS, UNIT_IDS } from './units.js';
import { telegramLink, whatsappLink } from './logic.js';

export { icon };

/** ئەپەکە لەناو لاپەڕەیەکی تردا کراوەتەوە (بۆ تاقیکردنەوە)؛ لەوێدا دابەزاندنی فایل ڕێگەپێنەدراوە. */
export const embedded = (() => {
  try {
    return window.top !== window;
  } catch {
    return true;
  }
})();

/** h('button.primary', { onclick }, 'دەق') ـ دەقی بەکارهێنەر هەمیشە وەک دەق دادەنرێت، نەک HTML. */
export function h(tag, props, ...children) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value == null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = `${el.className} ${value}`.trim();
    else if (key === 'value' || key === 'checked' || key === 'disabled' || key === 'selected') el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c != null && c !== false && c !== ''));
  return el;
}

/** دوگمە بە ئایکۆن و دەق. */
export const btn = (cls, iconName, label, onclick, props) =>
  h(`button.btn${cls ? `.${cls}` : ''}`, { type: 'button', onclick, ...props }, iconName && icon(iconName, 20), label && h('span', null, label));

/** دوگمەی تەنها ئایکۆن؛ label بۆ خوێنەری شاشەیە. */
export const iconBtn = (iconName, label, onclick, props) =>
  h('button.icon-btn', { type: 'button', 'aria-label': label, title: label, onclick, ...props }, icon(iconName));

export const linkBtn = (cls, iconName, label, href) =>
  h(`a.btn.${cls}`, { href, target: '_blank', rel: 'noopener noreferrer' }, icon(iconName, 20), h('span', null, label));

export const field = (label, control, hint) =>
  h('label.field', null, h('span.field-label', null, label), control, hint && h('span.hint', null, hint));

export const emptyState = (art, title, text, ...actions) =>
  h('div.empty', null, art, h('h2', null, title), text && h('p', null, text), actions.length ? h('div.row-actions', null, actions) : null);

/** هەڵبژاردنی یەکێک لە چەند دانەیەک. onpick(id) */
export function segmented(label, options, current, onpick, cls = '') {
  const box = h(`div.segmented${cls}`, { role: 'radiogroup', 'aria-label': label });
  for (const o of options) {
    box.append(h('button', {
      type: 'button', role: 'radio', 'aria-checked': String(o.id === current),
      onclick: (e) => {
        for (const b of box.children) b.setAttribute('aria-checked', String(b === e.currentTarget));
        onpick(o.id);
      },
    }, o.icon && icon(o.icon, 18), o.label));
  }
  return box;
}

export const unitSelect = (value, props, ids = UNIT_IDS) =>
  h('select', { 'aria-label': 'یەکە', ...props }, ids.map((id) => h('option', { value: id, selected: id === value }, UNITS[id].label)));

/** خانەی ژمارە: ژمارەی کوردی و لاتینی و «نیو» و «1/2» هەموویان وەردەگرێت. */
export const numberInput = (props) => h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', enterkeyhint: 'done', ...props });

/** ژمارەی خانەیەک دەخوێنێتەوە و ئەگەر هەڵە بوو نیشانەی دەکات. بەتاڵ = null */
export function readNumber(input) {
  const text = input.value.trim();
  const value = text ? parseNumber(text) : null;
  const bad = Boolean(text) && !(value > 0);
  input.toggleAttribute('data-bad', bad);
  input.setAttribute('aria-invalid', String(bad));
  return { value: bad ? null : value, bad };
}

/** − ١٠ + */
export function stepper(label, value, onchange, { min = 1, max = 500, unit = '' } = {}) {
  const input = numberInput({ 'aria-label': label, value: ku(value) });
  const set = (n) => {
    value = Math.min(max, Math.max(min, Math.round(n)));
    input.value = ku(value);
    input.removeAttribute('data-bad');
    onchange(value);
  };
  input.addEventListener('focus', () => input.select());
  input.addEventListener('input', () => {
    const n = Number(latin(input.value));
    if (input.value.trim() && Number.isFinite(n) && n >= min && n <= max) onchange((value = Math.round(n)));
  });
  input.addEventListener('change', () => set(Number(latin(input.value)) || value));
  return h('div.stepper', null, iconBtn('minus', 'کەمکردنەوە', () => set(value - 1)), h('div.stepper-value', null, input, unit && h('span', null, unit)), iconBtn('plus', 'زیادکردن', () => set(value + 1)));
}

/** چێکبۆکسی گەورە کە هەموو دێڕەکە دەگرێتەوە. */
export function checkRow(checked, onchange, ...content) {
  const input = h('input', { type: 'checkbox', checked, onchange: (e) => onchange(e.target.checked, e) });
  return h('label.check', null, input, h('span.box', null, icon('check', 18)), h('span.check-text', null, content));
}

/* ---------- پەڕەی خوارەوە ---------- */

/** پەڕەیەک لە خوارەوە دەکاتەوە. build(close) ناوەڕۆکەکە دەگەڕێنێتەوە. */
export function sheet(title, build, { onclose } = {}) {
  const dialog = h('dialog.sheet', { 'aria-label': title });
  const close = () => dialog.open && dialog.close();
  dialog.append(h('header.sheet-head', null, h('h2', null, title), iconBtn('x', 'داخستن', close)), h('div.sheet-body', null, build(close)));
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => (pressedOutside = e.target === dialog));
  dialog.addEventListener('click', (e) => e.target === dialog && pressedOutside && close());
  dialog.addEventListener('close', () => {
    dialog.remove();
    onclose?.();
  });
  document.body.append(dialog);
  dialog.showModal();
  return close;
}
export const closeSheets = () => document.querySelectorAll('dialog.sheet[open]').forEach((d) => d.close());

/** لیستێک لە کردار. */
export const menuSheet = (title, items) =>
  sheet(title, (close) =>
    h('div.menu', null, items.filter(Boolean).map(({ icon: i, label, run, danger }) =>
      h('button', { type: 'button', class: danger ? 'danger' : '', onclick: () => { close(); run(); } }, icon(i), label))));

export const confirmSheet = (title, text, yes, { danger = true } = {}) =>
  new Promise((resolve) => {
    let answer = false;
    sheet(title, (close) => [
      h('p', null, text),
      h('div.row-actions', null, btn(danger ? 'danger' : 'primary', null, yes, () => { answer = true; close(); }), btn('', null, 'نەخێر', close)),
    ], { onclose: () => resolve(answer) });
  });

/* ---------- ئاگاداری کورت ---------- */

let toastTimer;
/** toast('سڕایەوە', { label: 'گەڕاندنەوە', run }) */
export function toast(text, action) {
  document.querySelector('.toast')?.remove();
  const box = h('div.toast', { role: 'status', popover: 'manual' }, h('span', null, text),
    action && h('button', { type: 'button', onclick: () => { box.remove(); action.run(); } }, action.label));
  document.body.append(box);
  box.showPopover?.();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => box.remove(), action ? 7000 : 3200);
}

/* ---------- ناردن ---------- */

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = h('textarea', { value: text, style: 'position:fixed;opacity:0' });
    (document.querySelector('dialog[open]') ?? document.body).append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    if (!ok) return toast('کۆپی نەکرا. تکایە بە دەست کۆپی بکە.');
  }
  toast('کۆپی کرا');
}

/** make({bold}) دەقەکە دەگەڕێنێتەوە؛ واتسئاپ *ئەستوور* دەناسێت، تێلیگرام نا. */
export const shareLinks = (make) => [
  linkBtn('whatsapp', 'whatsapp', 'واتسئاپ', whatsappLink(make({ bold: true }))),
  linkBtn('telegram', 'telegram', 'تێلیگرام', telegramLink(make({ bold: false }))),
];

export const shareSheet = (title, make) =>
  sheet(title, () => {
    const text = make({ bold: false });
    return [
      h('pre.preview', null, text),
      h('div.share-grid', null, shareLinks(make), btn('', 'copy', 'کۆپی', () => copyText(text)),
        navigator.share && btn('', 'share', 'هیتر…', () => navigator.share({ text }).catch(() => {}))),
    ];
  });

/** لیستی دەستکاریکراو لە شوێنی خۆی: گۆڕین، هەڵگرتن، و توانای گەڕاندنەوە. */
export const without = (list, item) => list.filter((x) => x !== item);

export { ku };
