// ڕێکخستنی ماڵ: ڕۆتینی پاککردنەوە، و چێکلیستی میوانی و بۆنەکان.
import { art } from '../art.js';
import { PERIODS, isChoreDone, periodKey, recipeNeeds } from '../logic.js';
import { back, go, refresh } from '../nav.js';
import { EVENT_TEMPLATES } from '../seed.js';
import { save, state } from '../store.js';
import { btn, checkRow, emptyState, field, h, icon, iconBtn, menuSheet, sheet, stepper, toast } from '../ui.js';
import { dateText, daysBetween, ku, relativeDay, todayKey, uid, dayName } from '../util.js';
import { missing, needsSheet, pageHead, pickRecipe, recipeById, recipePicture, subTabs, tabHead } from './common.js';
import { setFactor } from './recipe.js';

const tabs = (current) => subTabs([{ id: 'home', label: 'پاککردنەوە' }, { id: 'events', label: 'میوانی و بۆنە' }], current);

/** هێڵی خێرا بۆ زیادکردنی دێڕێک لە کۆتایی لیستێک. */
const lineAdder = (id, placeholder, onadd) => {
  const input = h('input', { type: 'text', id, placeholder, 'aria-label': placeholder, enterkeyhint: 'done', autocomplete: 'off' });
  return h('form.quick-add.inline', { onsubmit: (e) => {
    e.preventDefault();
    if (!input.value.trim()) return;
    onadd(input.value.trim());
    refresh();
    document.getElementById(id)?.focus();
  } }, input, h('button.icon-btn.solid', { type: 'submit', 'aria-label': 'زیادکردن' }, icon('plus')));
};

const ring = (done, total) => {
  const el = h('span.ring', { style: `--p:${total ? (done / total) * 100 : 0}`, role: 'img', 'aria-label': `${ku(done)} لە ${ku(total)}` }, h('span', null, `${ku(done)}/${ku(total)}`));
  if (total && done === total) el.classList.add('full');
  return el;
};

/* ================= پاککردنەوە ================= */

let editing = '';
const RESETS = { day: 'هەموو بەیانییەک نوێ دەبێتەوە', week: 'هەموو شەممەیەک نوێ دەبێتەوە', month: 'سەرەتای هەموو مانگێک نوێ دەبێتەوە' };

export function choresView() {
  const today = todayKey();
  return [
    tabHead('ڕێکخستنی ماڵ', { below: tabs('home') }),
    PERIODS.map(({ id, label }) => {
      const list = state.chores.filter((c) => c.period === id);
      const done = list.filter((c) => isChoreDone(c, today)).length;
      const edit = editing === id;
      return h('section.block', null,
        h('div.block-head', null, ring(done, list.length), h('div.grow', null, h('h2', null, label), h('small', null, RESETS[id])),
          h('button.chip', { type: 'button', 'aria-pressed': String(edit), onclick: () => { editing = edit ? '' : id; refresh(); } }, edit ? 'تەواو' : 'دەستکاری')),
        h('ul.plain-list', null, list.map((chore) => edit
          ? h('li.edit-line', null, h('input', { type: 'text', value: chore.text, 'aria-label': 'ناوی کار', onchange: (e) => { if (e.target.value.trim()) { chore.text = e.target.value.trim(); save('chores'); } } }),
            iconBtn('trash', `سڕینەوەی ${chore.text}`, () => {
              const before = state.chores;
              state.chores = before.filter((c) => c !== chore);
              save('chores');
              refresh();
              toast('سڕایەوە', { label: 'گەڕاندنەوە', run: () => { state.chores = before; save('chores'); refresh(); } });
            }))
          : h('li', null, checkRow(isChoreDone(chore, today), (on) => { chore.doneIn = on ? periodKey(id, todayKey()) : ''; save('chores'); refresh(); }, chore.text)))),
        !list.length && h('p.hint', null, 'هیچ کارێک نییە. لە دەستکاری زیادی بکە.'),
        edit && lineAdder(`add-${id}`, 'کارێکی نوێ', (text) => { state.chores.push({ id: uid(), text, period: id, doneIn: '' }); save('chores'); }));
    }),
  ];
}

/* ================= میوانی و بۆنە ================= */

function eventForm(event) {
  let template = event ? null : EVENT_TEMPLATES[0];
  sheet(event ? 'دەستکاری بۆنە' : 'بۆنەی نوێ', (close) => {
    const name = h('input', { type: 'text', value: event?.name ?? template.name });
    const date = h('input', { type: 'date', value: event?.date ?? '' });
    let guests = event?.guests ?? 10;
    return [
      !event && h('div.chips', null, EVENT_TEMPLATES.map((t) => h('button.chip', { type: 'button', 'aria-pressed': String(t === template), onclick: (e) => {
        if (!name.value.trim() || EVENT_TEMPLATES.some((x) => x.name === name.value)) name.value = t.items.length ? t.name : '';
        template = t;
        for (const b of e.currentTarget.parentElement.children) b.setAttribute('aria-pressed', String(b === e.currentTarget));
      } }, t.name))),
      field('ناوی بۆنە', name), field('بەروار', date),
      h('div.field', null, h('span.field-label', null, 'ژمارەی میوان'), stepper('ژمارەی میوان', guests, (n) => (guests = n), { unit: 'کەس' })),
      btn('primary.wide', 'check', 'هەڵگرتن', () => {
        if (!name.value.trim()) return name.focus();
        const values = { name: name.value.trim(), date: date.value, guests };
        close();
        if (event) {
          Object.assign(event, values);
          save('events');
          return refresh();
        }
        const made = { id: uid(), ...values, menu: [], items: template.items.map((text) => ({ id: uid(), text, done: false })) };
        state.events.push(made);
        save('events');
        go('event', made.id);
      }),
    ];
  });
}

const eventWhen = (e) => (e.date ? `${dayName(e.date)} ${dateText(e.date)}، ${relativeDay(e.date)}` : 'بێ بەروار');

export function eventsView() {
  const today = todayKey();
  const past = (e) => Boolean(e.date) && daysBetween(today, e.date) < 0;
  const list = [...state.events].sort((a, b) => Number(past(a)) - Number(past(b)) || (a.date || '9').localeCompare(b.date || '9'));
  return [
    tabHead('ڕێکخستنی ماڵ', { below: tabs('events') }),
    list.length
      ? h('ul.plain-list.event-list', null, list.map((e) => h('li', null, h('a.event-card', { href: `#event-${e.id}`, class: past(e) ? 'past' : '' },
        ring(e.items.filter((i) => i.done).length, e.items.length),
        h('div', null, h('h3', null, e.name), h('p', null, eventWhen(e)), e.guests && h('p', null, `${ku(e.guests)} میوان${e.menu.length ? `، ${ku(e.menu.length)} خواردن` : ''}`))))))
      : emptyState(art('party'), 'میوانت هەیە؟', 'میوانی، جەژن، ڕۆژی لەدایکبوون یان سەیران دروست بکە؛ چێکلیستی ئامادەکارییەکەی خۆکار دروست دەبێت.', btn('primary', 'plus', 'بۆنەی نوێ', () => eventForm())),
    list.length > 0 && h('button.fab', { type: 'button', onclick: () => eventForm() }, icon('plus'), 'بۆنەی نوێ'),
  ];
}

export function eventView(id) {
  const event = state.events.find((e) => e.id === id);
  if (!event) return missing('ئەم بۆنەیە نەدۆزرایەوە', 'events');
  const menu = event.menu.map(recipeById).filter(Boolean);
  const factor = (r) => (r.servings && event.guests ? event.guests / r.servings : 1);
  const done = event.items.filter((i) => i.done).length;
  return [
    pageHead(event.name, { fallback: 'events', actions: [iconBtn('more', 'زیاتر', () => menuSheet(event.name, [
      { icon: 'edit', label: 'دەستکاری ناو، بەروار و ژمارە', run: () => eventForm(event) },
      { icon: 'undo', label: 'لابردنی هەموو نیشانەکان', run: () => { event.items.forEach((i) => (i.done = false)); save('events'); refresh(); } },
      { icon: 'trash', label: 'سڕینەوەی بۆنە', danger: true, run: () => {
        const before = state.events;
        state.events = before.filter((e) => e !== event);
        save('events');
        back('events');
        toast('سڕایەوە', { label: 'گەڕاندنەوە', run: () => { state.events = before; save('events'); refresh(); } });
      } },
    ]))] }),
    h('div.pad', null, h('p.event-when', null, eventWhen(event), event.guests ? `، ${ku(event.guests)} میوان` : '')),
    h('section.block', null, h('div.block-head', null, h('h2', null, 'خواردنەکان')),
      menu.length ? h('ul.plain-list.pick-list', null, menu.map((r) => h('li.with-action', null,
        h('button.pick', { type: 'button', onclick: () => { if (r.servings) setFactor(r, factor(r)); go('recipe', r.id); } }, recipePicture(r), h('span', null, r.name, r.servings && h('small', null, `بڕەکان بۆ ${ku(event.guests)} کەس`))),
        iconBtn('x', `لابردنی ${r.name}`, () => { event.menu = event.menu.filter((m) => m !== r.id); save('events'); refresh(); }))))
        : h('p.hint', null, 'خواردنەکان لە دەفتەرەکەتەوە هەڵبژێرە؛ بڕەکانیان خۆکار بەپێی ژمارەی میوان دەگۆڕێن.'),
      h('div.row-actions', null,
        btn('', 'plus', 'خواردن', () => pickRecipe('چی لێ دەنێیت؟', ({ recipe }) => { if (!event.menu.includes(recipe.id)) event.menu.push(recipe.id); save('events'); refresh(); })),
        menu.length > 0 && btn('primary', 'cart', 'بۆ بازاڕ', () => needsSheet(`پێداویستی «${event.name}»`, menu.flatMap((r) => recipeNeeds(r, factor(r), state.pantry)))))),
    h('section.block', null, h('div.block-head', null, h('h2.grow', null, 'چێکلیستی ئامادەکاری'), ring(done, event.items.length)),
      h('ul.plain-list', null, event.items.map((item) => h('li.with-action', null,
        checkRow(item.done, (on) => { item.done = on; save('events'); refresh(); }, item.text),
        iconBtn('x', `سڕینەوەی ${item.text}`, () => { event.items = event.items.filter((i) => i !== item); save('events'); refresh(); }, { class: 'quiet' })))),
      lineAdder('add-event-item', 'کارێکی تر', (text) => { event.items.push({ id: uid(), text, done: false }); save('events'); })),
  ];
}
