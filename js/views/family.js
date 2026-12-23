// خێزان: یادخەرەوەکان، تێبینی، ئامانجەکان.
import { art } from '../art.js';
import { REMINDER_TYPES, REPEATS, dueDate, dueNow, googleCalendarLink, reminderToICS, sortedReminders } from '../logic.js';
import { back, go, refresh } from '../nav.js';
import { save, state } from '../store.js';
import { btn, checkRow, copyText, embedded, emptyState, field, h, icon, iconBtn, linkBtn, menuSheet, segmented, sheet, shareSheet, toast } from '../ui.js';
import { dateText, dayName, ku, matches, relativeDay, timeText, todayKey, toKey, uid } from '../util.js';
import { missing, pageHead, subTabs, tabHead } from './common.js';

const tabs = (current) => subTabs([
  { id: 'family', label: 'یادخەرەوە', count: dueNow(state.reminders, todayKey()).length }, { id: 'notes', label: 'تێبینی' }, { id: 'goals', label: 'ئامانج' },
], current);

/* ================= یادخەرەوە ================= */

const EXAMPLES = { vaccine: 'بۆ نموونە: کوتانی ٦ مانگی', doctor: 'بۆ نموونە: دکتۆری ددان', medicine: 'بۆ نموونە: شەربەتی ڤیتامین', family: 'بۆ نموونە: ساڵیادی هاوسەرگیری', other: 'بۆ نموونە: پارەی کارەبا' };

function reminderForm(reminder) {
  const r = reminder ? { ...reminder } : { id: uid(), title: '', type: 'vaccine', person: '', date: todayKey(), time: '', repeat: '', note: '', doneOn: '' };
  sheet(reminder ? 'دەستکاری یادخەرەوە' : 'یادخەرەوەی نوێ', (close) => {
    const bind = (key, el) => { el.addEventListener('input', () => (r[key] = el.value)); return el; };
    const title = bind('title', h('input', { type: 'text', value: r.title, placeholder: EXAMPLES[r.type] }));
    const repeat = h('select', { onchange: () => (r.repeat = repeat.value) }, REPEATS.map((x) => h('option', { value: x.id, selected: x.id === r.repeat }, x.label)));
    return [
      segmented('جۆر', REMINDER_TYPES, r.type, (id) => { r.type = id; title.placeholder = EXAMPLES[id]; if (!reminder && id === 'medicine') repeat.value = r.repeat = 'day'; }, '.wrap'),
      field('ناونیشان', title), field('بۆ کێ؟', bind('person', h('input', { type: 'text', value: r.person, placeholder: 'ناوی منداڵ یان کەسەکە (ئارەزوومەندانە)' }))),
      h('div.field-grid', null, field('بەروار', bind('date', h('input', { type: 'date', value: r.date, required: true }))), field('کات', bind('time', h('input', { type: 'time', value: r.time })))),
      field('دووبارەبوونەوە', repeat), field('تێبینی', bind('note', h('textarea', { rows: 2, value: r.note }))),
      btn('primary.wide', 'check', 'هەڵگرتن', () => {
        if (!r.title.trim()) return title.focus();
        if (!r.date) return toast('بەروارەکە دیاری بکە');
        r.title = r.title.trim();
        if (reminder) {
          if (reminder.date !== r.date || reminder.repeat !== r.repeat) r.doneOn = '';
          Object.assign(reminder, r);
        } else state.reminders.push(r);
        save('reminders');
        close();
        refresh();
        if (!reminder) calendarSheet(r, 'هەڵگیرا. دەتەوێت مۆبایلەکە خۆی ئاگادارت بکاتەوە؟');
      }),
    ];
  });
}

function calendarSheet(r, title = 'زیادکردن بۆ ڕۆژژمێری مۆبایل') {
  const date = dueDate(r, todayKey()) ?? r.date;
  const file = new File([reminderToICS(r, date)], 'yadxerewe.ics', { type: 'text/calendar' });
  const url = URL.createObjectURL(file);
  sheet(title, (close) => [
    h('p', null, 'بیخە ناو ڕۆژژمێری مۆبایلەکەت تا لە کاتی خۆیدا زەنگ لێ بدات، تەنانەت ئەگەر ئەم ئەپە داخراویش بێت.'),
    h('div.stack', null,
      linkBtn('primary', 'calplus', 'ڕۆژژمێری گووگڵ (ئەندرۆید)', googleCalendarLink(r, date)),
      !embedded && h('a.btn', { href: url, download: file.name }, icon('plan', 20), h('span', null, 'ڕۆژژمێری ئایفۆن یان هیتر')),
      btn('', null, 'پێویست ناکات', close)),
  ], { onclose: () => setTimeout(() => URL.revokeObjectURL(url), 60e3) });
}

function reminderRow({ r, due }, today) {
  const type = REMINDER_TYPES.find((t) => t.id === r.type);
  const late = due && due < today;
  const complete = (on) => {
    const before = r.doneOn;
    r.doneOn = on ? (due > today ? due : today) : '';
    save('reminders');
    setTimeout(refresh, 220);
    if (on) toast(r.repeat ? 'ئەنجام درا، بۆ جاری داهاتوو یادت دەخەمەوە' : 'ئەنجام درا', { label: 'گەڕاندنەوە', run: () => { r.doneOn = before; save('reminders'); refresh(); } });
  };
  return h('li.reminder', { class: late ? 'late' : due === today ? 'now' : '' },
    checkRow(!due, complete,
      h('span.type-icon', { 'data-type': r.type }, icon(type.icon, 20)),
      h('span.grow', null, h('strong', null, r.title), r.person && ` (${r.person})`,
        h('small', null, due ? [`${relativeDay(due, today)}، ${dayName(due)} ${dateText(due)}`, timeText(r.time), r.repeat && REPEATS.find((x) => x.id === r.repeat).label].filter(Boolean).join('، ') : 'تەواو بووە'), r.note && h('small.soft', null, r.note))),
    iconBtn('more', 'زیاتر', () => menuSheet(r.title, [
      { icon: 'edit', label: 'دەستکاری', run: () => reminderForm(r) },
      { icon: 'calplus', label: 'زیادکردن بۆ ڕۆژژمێری مۆبایل', run: () => calendarSheet(r) },
      { icon: 'trash', label: 'سڕینەوە', danger: true, run: () => {
        const before = state.reminders;
        state.reminders = before.filter((x) => x !== r);
        save('reminders');
        refresh();
        toast('سڕایەوە', { label: 'گەڕاندنەوە', run: () => { state.reminders = before; save('reminders'); refresh(); } });
      } },
    ])));
}

export function remindersView() {
  const today = todayKey();
  const list = sortedReminders(state.reminders, today);
  const groups = [
    ['ئەمڕۆ و دواکەوتوو', list.filter((x) => x.due && x.due <= today)],
    ['داهاتوو', list.filter((x) => x.due && x.due > today)],
    ['تەواوبوو', list.filter((x) => !x.due)],
  ];
  const canAsk = 'Notification' in window && Notification.permission === 'default' && list.length > 0;
  return [
    tabHead('خێزان', { below: tabs('family') }),
    canAsk && h('div.pad', null, btn('wide', 'bellring', 'ڕێگە بە ئاگادارکردنەوە بدە', async () => { await Notification.requestPermission(); refresh(); })),
    list.length
      ? groups.map(([title, items]) => items.length > 0 && h('section.block', null, h('h2', null, title), h('ul.plain-list', null, items.map((x) => reminderRow(x, today)))))
      : emptyState(art('bell'), 'هیچ شتێک لەبیر ناچێت', 'کاتی کوتان و دکتۆری منداڵان، دەرمان، ساڵیاد و بۆنە خێزانییەکان لێرە بنووسە.', btn('primary', 'plus', 'یادخەرەوەی نوێ', () => reminderForm())),
    list.length > 0 && h('button.fab', { type: 'button', onclick: () => reminderForm() }, icon('plus'), 'یادخەرەوە'),
  ];
}

/* ================= تێبینی ================= */

let noteQuery = '';
export function notesView() {
  const box = h('div.note-grid');
  const draw = () => {
    const list = state.notes.filter((n) => matches(noteQuery, n.title, n.body)).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.updatedAt - a.updatedAt);
    box.replaceChildren(...list.map((n) => h('a.note-card', { href: `#note-${n.id}` }, n.pinned && icon('pin', 16), h('h3', null, n.title || n.body.split('\n')[0].slice(0, 60) || 'بێ ناونیشان'), n.title && h('p', null, n.body.slice(0, 160)), h('small', null, dateText(toKey(new Date(n.updatedAt)))))));
    if (!list.length && state.notes.length) box.append(h('p.hint', null, 'هیچ نەدۆزرایەوە'));
  };
  draw();
  const create = () => go('note', 'new');
  return [
    tabHead('خێزان', { below: tabs('notes') }),
    state.notes.length > 5 && h('div.pad', null, h('div.search', null, icon('search', 20), h('input', { type: 'search', value: noteQuery, placeholder: 'گەڕان لە تێبینییەکان', 'aria-label': 'گەڕان لە تێبینییەکان', oninput: (e) => { noteQuery = e.target.value; draw(); } }))),
    state.notes.length ? box : emptyState(art('letter'), 'دەفتەری خۆت', 'بیرۆکە، پێوانەی جلی منداڵان، ژمارەی گرنگ، یان هەر شتێک کە بۆ خۆت دەیپارێزیت.', btn('primary', 'plus', 'تێبینی نوێ', create)),
    state.notes.length > 0 && h('button.fab', { type: 'button', onclick: create }, icon('plus'), 'تێبینی'),
  ];
}

export function noteView(id) {
  let note = state.notes.find((n) => n.id === id);
  if (!note && id !== 'new') return missing('ئەم تێبینییە نەدۆزرایەوە', 'notes');
  const write = (key) => (e) => {
    if (!note) {
      if (!e.target.value.trim()) return;
      note = { id: uid(), title: '', body: '', pinned: false, updatedAt: 0 };
      state.notes.push(note);
      history.replaceState(history.state, '', `#note-${note.id}`);
    }
    note[key] = e.target.value;
    note.updatedAt = Date.now();
    save('notes');
  };
  const pin = iconBtn('pin', 'لە سەرەوە دایبنێ', () => { if (!note) return; note.pinned = !note.pinned; pin.setAttribute('aria-pressed', String(note.pinned)); save('notes'); }, { 'aria-pressed': String(Boolean(note?.pinned)), class: 'star' });
  const leave = () => {
    if (note && !note.title.trim() && !note.body.trim()) { state.notes = state.notes.filter((n) => n !== note); save('notes'); }
    back('notes');
  };
  return [
    pageHead('تێبینی', { onback: leave, actions: [pin, iconBtn('more', 'زیاتر', () => note && menuSheet('تێبینی', [
      { icon: 'share', label: 'ناردن', run: () => shareSheet('ناردنی تێبینی', () => [note.title, note.body].filter(Boolean).join('\n\n')) },
      { icon: 'copy', label: 'کۆپی', run: () => copyText([note.title, note.body].filter(Boolean).join('\n\n')) },
      { icon: 'trash', label: 'سڕینەوە', danger: true, run: () => {
        const before = state.notes;
        state.notes = before.filter((n) => n !== note);
        save('notes');
        back('notes');
        toast('سڕایەوە', { label: 'گەڕاندنەوە', run: () => { state.notes = before; save('notes'); refresh(); } });
      } },
    ]))] }),
    h('div.note-page', null,
      h('input.note-title', { type: 'text', value: note?.title ?? '', placeholder: 'ناونیشان', 'aria-label': 'ناونیشان', oninput: write('title') }),
      h('textarea.note-body', { value: note?.body ?? '', placeholder: 'لێرە بنووسە… خۆی هەڵدەگیرێت.', 'aria-label': 'دەقی تێبینی', oninput: write('body') })),
  ];
}

/* ================= ئامانج ================= */

export function goalsView() {
  const open = state.goals.filter((g) => !g.done);
  const done = state.goals.filter((g) => g.done);
  const row = (goal) => h('li.with-action', null,
    checkRow(goal.done, (on) => { goal.done = on; save('goals'); setTimeout(refresh, 220); if (on) toast('ئافەرین! ئامانجێکت بەدی هێنا'); }, goal.text),
    iconBtn('x', `سڕینەوەی ${goal.text}`, () => {
      const before = state.goals;
      state.goals = before.filter((g) => g !== goal);
      save('goals');
      refresh();
      toast('سڕایەوە', { label: 'گەڕاندنەوە', run: () => { state.goals = before; save('goals'); refresh(); } });
    }, { class: 'quiet' }));
  const input = h('input', { type: 'text', id: 'add-goal', placeholder: 'ئامانجێکی نوێ بۆ خۆم', 'aria-label': 'ئامانجێکی نوێ', enterkeyhint: 'done', autocomplete: 'off' });
  return [
    tabHead('خێزان', { below: tabs('goals') }),
    h('form.quick-add', { onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; state.goals.push({ id: uid(), text: input.value.trim(), done: false }); save('goals'); refresh(); document.getElementById('add-goal').focus(); } },
      input, h('button.icon-btn.solid', { type: 'submit', 'aria-label': 'زیادکردن' }, icon('plus'))),
    open.length > 0 && h('section.block', null, h('ul.plain-list', null, open.map(row))),
    !state.goals.length && emptyState(art('letter'), 'کاتێک بۆ خۆت', 'ئامانجێکی بچووک بنووسە: فێربوونی خواردنێکی نوێ، خوێندنەوەی کتێبێک، پیاسەی ئێواران…'),
    done.length > 0 && h('section.block.bought', null, h('h2', null, `بەدیهاتوو (${ku(done.length)})`), h('ul.plain-list', null, done.map(row))),
  ];
}

