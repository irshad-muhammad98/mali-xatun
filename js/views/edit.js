// تۆمارکردن و دەستکاریکردنی خواردن. ڕەشنووسەکە خۆکارانە هەڵدەگیرێت (بۆ نموونە کاتێک کامێرا ئەپەکە دادەخات).
import { CATEGORIES } from '../logic.js';
import { back, replaceWith } from '../nav.js';
import { putPhoto, save, state } from '../store.js';
import { btn, field, h, icon, iconBtn, numberInput, readNumber, segmented, sheet, toast, unitSelect } from '../ui.js';
import { UNITS, parseIngredient } from '../units.js';
import { fmt, ku, uid } from '../util.js';
import { readPhoto } from '../photo.js';
import { missing, pageHead, recipeById } from './common.js';

const blankRow = () => ({ id: uid(), name: '', qty: '', unit: 'g' });

const toForm = (r) => ({
  name: r?.name ?? '', category: r?.category ?? 'daily', servings: fmt(r?.servings), prepMin: fmt(r?.prepMin), cookMin: fmt(r?.cookMin), ovenTemp: fmt(r?.ovenTemp),
  ingredients: r?.ingredients.length ? r.ingredients.map((i) => ({ ...i, qty: fmt(i.qty, 3) })) : [blankRow(), blankRow(), blankRow()],
  mainId: r?.mainId ?? '', steps: r?.steps.join('\n') ?? '', notes: r?.notes ?? '', thumb: r?.thumb ?? '', photo: null,
});

export function editView(id) {
  const recipe = id === 'new' ? null : recipeById(id);
  if (id !== 'new' && !recipe) return missing('ئەم خواردنە نەدۆزرایەوە');

  const restored = state.draft?.id === id;
  const form = restored ? state.draft.form : toForm(recipe);
  let saveTimer;
  const changed = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (!main.isConnected) return;
      state.draft = { id, form };
      save('draft');
    }, 400);
  };
  const dropDraft = () => {
    clearTimeout(saveTimer);
    state.draft = null;
    save('draft');
  };
  const text = (key, props) => h('input', { type: 'text', value: form[key], oninput: (e) => { form[key] = e.target.value; changed(); }, ...props });
  const area = (key, props) => h('textarea', { value: form[key], oninput: (e) => { form[key] = e.target.value; changed(); }, ...props });
  const number = (key, props) => numberInput({ value: form[key], oninput: (e) => { form[key] = e.target.value; changed(); }, ...props });

  /* ---------- وێنە ---------- */
  const photoBox = h('div.photo-box');
  const drawPhoto = () => {
    const file = h('input.hidden-input', { type: 'file', accept: 'image/*', id: 'photo-file', onchange: async () => {
      if (!file.files[0]) return;
      try {
        const { full, thumb } = await readPhoto(file.files[0]);
        Object.assign(form, { photo: full, thumb });
        changed();
        drawPhoto();
      } catch {
        toast('ئەم وێنەیە نەکرایەوە. وێنەیەکی تر تاقی بکەرەوە.');
      }
    } });
    photoBox.replaceChildren(file,
      h('label.photo-pick', { for: 'photo-file' }, form.thumb ? h('img', { src: form.photo || form.thumb, alt: 'وێنەی خواردن' }) : [icon('camera', 30), h('span', null, 'وێنەی خواردنەکە')]),
      form.thumb ? btn('small', 'trash', 'لابردنی وێنە', () => { Object.assign(form, { photo: '', thumb: '' }); changed(); drawPhoto(); }) : '');
  };

  /* ---------- پێکهاتەکان ---------- */
  const rows = h('div.ing-rows');
  const mainPick = h('select', { onchange: () => { form.mainId = mainPick.value; changed(); } });
  const drawMain = () => {
    const usable = form.ingredients.filter((i) => i.name.trim() && UNITS[i.unit].kind !== 'none');
    mainPick.replaceChildren(h('option', { value: '' }, 'یەکەم پێکهاتە'), ...usable.map((i) => h('option', { value: i.id, selected: i.id === form.mainId }, i.name)));
  };
  const row = (ing) => {
    const qty = numberInput({ 'aria-label': 'بڕ', placeholder: 'بڕ', value: ing.qty, oninput: () => { ing.qty = qty.value; readNumber(qty); changed(); } });
    const sync = () => (qty.disabled = ing.unit === 'need');
    const unit = unitSelect(ing.unit, { onchange: () => { ing.unit = unit.value; sync(); drawMain(); changed(); } });
    const el = h('div.ing-row', null,
      h('input', { type: 'text', 'aria-label': 'ناوی پێکهاتە', placeholder: 'ناوی پێکهاتە', value: ing.name, enterkeyhint: 'next', oninput: (e) => { ing.name = e.target.value; drawMain(); changed(); } }),
      iconBtn('x', 'لابردنی پێکهاتە', () => { form.ingredients = form.ingredients.filter((x) => x !== ing); el.remove(); drawMain(); changed(); }),
      qty, unit);
    sync();
    return el;
  };
  const drawRows = () => { rows.replaceChildren(...form.ingredients.map(row)); drawMain(); };
  const addRow = () => {
    const ing = blankRow();
    form.ingredients.push(ing);
    const el = row(ing);
    rows.append(el);
    el.querySelector('input').focus();
    changed();
  };
  const quickEntry = () => sheet('نووسینی خێرا', (close) => {
    const box = h('textarea', { rows: 9, placeholder: '١ کیلۆ ئارد\n٤ هێلکە\nنیو کوپ شەکر\n٢ کەوچکی چا بیکینگ پاودەر\nکەمێک خوێ', 'aria-label': 'پێکهاتەکان' });
    return [
      h('p.hint', null, 'لە هەر دێڕێکدا پێکهاتەیەک بنووسە، یان لیستێک لە شوێنێکی ترەوە کۆپی بکە و لێرە دایبنێ. ئەپەکە خۆی بڕ و یەکە و ناوەکە جیا دەکاتەوە.'),
      box,
      btn('primary.wide', 'check', 'زیادکردن', () => {
        const found = box.value.split('\n').map(parseIngredient).filter(Boolean).map((i) => ({ id: uid(), ...i, qty: fmt(i.qty, 3) }));
        if (!found.length) return box.focus();
        form.ingredients = [...form.ingredients.filter((i) => i.name.trim() || i.qty), ...found];
        drawRows();
        changed();
        close();
        toast(`${ku(found.length)} پێکهاتە زیاد کرا`);
      }),
    ];
  });

  /* ---------- هەڵگرتن ---------- */
  const name = text('name', { required: true, placeholder: 'بۆ نموونە: کلێچەی دایکم', enterkeyhint: 'next' });
  const numbers = {
    servings: number('servings', { placeholder: '٤' }), prepMin: number('prepMin', { placeholder: '٢٠' }),
    cookMin: number('cookMin', { placeholder: '٤٥' }), ovenTemp: number('ovenTemp', { placeholder: '١٨٠' }),
  };
  const submit = async () => {
    const fail = (input, message) => {
      input.setAttribute('data-bad', '');
      input.focus();
      input.scrollIntoView({ block: 'center' });
      toast(message);
    };
    if (!form.name.trim()) return fail(name, 'ناوی خواردنەکە بنووسە');
    const values = {};
    for (const [key, input] of Object.entries(numbers)) {
      const { value, bad } = readNumber(input);
      if (bad) return fail(input, 'ئەم ژمارەیە ڕوون نییە');
      values[key] = value;
    }
    const ingredients = [];
    for (const [i, ing] of form.ingredients.entries()) {
      if (!ing.name.trim() && !String(ing.qty).trim()) continue;
      const [nameInput, , qtyInput] = rows.children[i].children;
      if (!ing.name.trim()) return fail(nameInput, 'ناوی پێکهاتەکە بنووسە');
      const { value, bad } = ing.unit === 'need' ? { value: null } : readNumber(qtyInput);
      if (bad) return fail(qtyInput, `بڕی «${ing.name}» ڕوون نییە`);
      ingredients.push({ id: ing.id, name: ing.name.trim(), qty: value, unit: value == null ? 'need' : ing.unit });
    }
    const target = recipe ?? { id: uid(), fav: false, photo: false };
    Object.assign(target, values, {
      name: form.name.trim(), category: form.category, ingredients, mainId: form.mainId, notes: form.notes.trim(), sample: false, updatedAt: Date.now(),
      steps: form.steps.split('\n').map((s) => s.replace(/^\s*(?:[\d٠-٩۰-۹]+\s*[.\-)ـ]\s*|[•*-]\s*)/, '').trim()).filter(Boolean),
      thumb: form.thumb,
    });
    if (form.photo !== null) {
      try {
        await putPhoto(target.id, form.photo);
        target.photo = Boolean(form.photo);
      } catch {
        target.photo = false;
        toast('وێنە گەورەکە جێی نەبووەوە، بەڵام خواردنەکە هەڵگیرا');
      }
    }
    if (!recipe) state.recipes.push(target);
    dropDraft();
    await save('recipes');
    if (recipe) back();
    else replaceWith('recipe', target.id);
    toast('هەڵگیرا');
  };

  drawPhoto();
  drawRows();
  const main = h('form.edit-form', { onsubmit: (e) => { e.preventDefault(); submit(); }, novalidate: true, autocomplete: 'off' },
    restored && h('p.banner', null, 'ڕەشنووسی پێشووت گەڕایەوە.', h('button', { type: 'button', onclick: () => { dropDraft(); replaceWith('edit', id); } }, 'لایببە')),
    h('section.block', null, field('ناوی خواردن یان شیرینی', name),
      h('div.field', null, h('span.field-label', null, 'پۆل'), segmented('پۆل', CATEGORIES, form.category, (c) => { form.category = c; changed(); }, '.wrap')),
      photoBox),
    h('section.block', null,
      h('div.block-head', null, h('h2', null, 'پێکهاتەکان'), h('button.chip', { type: 'button', onclick: quickEntry }, icon('flash', 17), 'نووسینی خێرا')),
      rows, btn('wide', 'plus', 'پێکهاتەی تر', addRow),
      field('پێکهاتەی سەرەکی', mainPick, 'کە بڕی ئەمە دەگۆڕیت، هەموو بڕەکانی تر بە هەمان ڕێژە دەگۆڕێن.')),
    h('section.block', null, h('div.field-grid', null,
      field('بۆ چەند کەس', numbers.servings), field('ئامادەکردن (خولەک)', numbers.prepMin), field('لێنان / فڕن (خولەک)', numbers.cookMin), field('پلەی فڕن (°)', numbers.ovenTemp))),
    h('section.block', null,
      field('شێوازی ئامادەکردن', area('steps', { rows: 6, placeholder: 'هەر هەنگاوێک لە دێڕێکدا' })),
      field('تێبینی تایبەت', area('notes', { rows: 3, placeholder: 'بۆ نموونە: دوای ٢٠ خولەک سینییەکە بسوڕێنەرەوە' }))),
    h('div.action-bar', null, h('button.btn.primary', { type: 'submit' }, icon('check', 20), h('span', null, 'هەڵگرتن'))));

  return [pageHead(recipe ? 'دەستکاری' : 'خواردنی نوێ', { onback: () => { dropIfSame(); back(); } }), main];

  function dropIfSame() {
    // ئەگەر هیچ نەنووسرابوو ڕەشنووس مەهێڵەرەوە.
    if (id === 'new' && !form.name.trim() && !form.steps.trim() && !form.ingredients.some((i) => i.name.trim())) dropDraft();
    else if (state.draft?.id === id) toast('هێشتا هەڵنەگیراوە. ڕەشنووسەکە پارێزراوە و کە گەڕایتەوە دەیبینیتەوە.');
  }
}

