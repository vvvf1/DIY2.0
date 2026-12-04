const KEY = 'maker-project-pro-v2', OLD = 'maker-project-pro';
const CATS = ['木材', '金属', '電子部品', 'プラスチック', 'その他'];
const COLOR = { '木材': '#9a5a29', '金属': '#5d6d7e', '電子部品': '#1f7a63', 'プラスチック': '#3b6fb6', 'その他': '#7a5c8e' };
const PCOL = ['#2f7078', '#9a5a29', '#3b6fb6', '#7a5c8e', '#b2553b', '#5a7a2f'];
const path = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const CATICON = {
  '木材': path('M3 8l12-4 6 3-12 5zM3 8v7l6 4v-7M9 19l12-6V7'),
  '金属': path('M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 9a3 3 0 100 6 3 3 0 000-6'),
  '電子部品': path('M7 7h10v10H7zM10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4'),
  'プラスチック': path('M9 3h6v3l2 3v11H7V9l2-3zM7 13h10'),
  'その他': path('M5 12h.01M12 12h.01M19 12h.01')
};
const TABS = [['home', 'ホーム', 'M3 11l9-8 9 8M5 10v10h14V10'], ['projects', '案件', 'M3 6h6l2 3h10v10H3z'],
  ['plan', '計画', 'M4 5h16v15H4zM4 10h16M8 3v4M16 3v4'], ['stock', '在庫', 'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10'],
  ['budget', '予算', 'M6 4l6 8 6-8M12 12v9M8 13h8M8 17h8'], ['memo', 'メモ', 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4']];
const NAMES = ['projects', 'steps', 'items', 'stock', 'memo'];

/* ---------- データ ---------- */
const str = v => v == null ? '' : String(v);
const num = v => Math.max(0, Number(v) || 0);
const date = v => /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
const clock = v => /^\d{2}:\d{2}$/.test(v) ? v : '';
const catOf = v => CATS.includes(v) ? v : 'その他';
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const blank = () => ({ v: 2, projects: [], steps: [], items: [], stock: [], memo: [] });
const okList = a => Array.isArray(a) && a.every(x => x && typeof x.id === 'string');

function clean(d) {
  if (!d || d.v !== 2 || !NAMES.every(k => okList(d[k]))) throw new Error('format');
  return {
    v: 2,
    projects: d.projects.map(p => ({ id: p.id, name: str(p.name), note: str(p.note), budget: num(p.budget) })),
    steps: d.steps.map(s => ({ id: s.id, pid: str(s.pid), title: str(s.title), start: date(s.start), end: date(s.end) || date(s.start), time: clock(s.time), etime: clock(s.etime), done: !!s.done,
      subs: okList(s.subs) ? s.subs.map(x => ({ id: x.id, title: str(x.title), done: !!x.done })) : [] })),
    items: d.items.map(i => ({ id: i.id, pid: str(i.pid), name: str(i.name), cat: catOf(i.cat), qty: num(i.qty), unit: str(i.unit), price: num(i.price), bought: !!i.bought })),
    stock: d.stock.map(s => ({ id: s.id, name: str(s.name), cat: catOf(s.cat), qty: num(s.qty), unit: str(s.unit), min: num(s.min), place: str(s.place), price: num(s.price) })),
    memo: d.memo.map(m => ({ id: m.id, pid: str(m.pid), title: str(m.title), body: str(m.body) }))
  };
}
// 前の版(stock / plan / memo)の形式を変換する
function upgrade(o) {
  if (o && o.v === 2) return clean(o);
  if (!o || !['stock', 'plan', 'memo'].every(k => okList(o[k]))) throw new Error('format');
  const d = blank();
  if (o.plan.length) {
    d.projects.push({ id: 'old-plan', name: '以前の予定' });
    d.steps = o.plan.map(p => ({ id: p.id, pid: 'old-plan', title: p.title, start: p.date, time: p.time, done: p.done }));
  }
  d.stock = o.stock; d.memo = o.memo;
  return clean(d);
}

let data = blank(), broken = false;
try {
  const now = localStorage.getItem(KEY), old = localStorage.getItem(OLD);
  if (now) data = clean(JSON.parse(now));
  else if (old) { data = upgrade(JSON.parse(old)); localStorage.setItem(KEY, JSON.stringify(data)); }
} catch (e) { broken = true; }

function commit(change) {
  if (broken) { alert('保存データを読み込めないため、保存を停止しています。ホームからバックアップを読み込んでください。'); return false; }
  const next = JSON.parse(JSON.stringify(data));
  change(next);
  try { localStorage.setItem(KEY, JSON.stringify(next)); }
  catch (e) { alert('保存できませんでした。空き容量やプライベートブラウズを確認してください。'); return false; }
  data = next; render(); return true;
}

/* ---------- 便利関数 ---------- */
const $ = s => document.querySelector(s);
const esc = v => str(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const yen = n => Math.round(n).toLocaleString('ja-JP') + '円';
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const today = () => iso(new Date());
const byId = (list, id) => list.find(x => x.id === id);
const pname = id => byId(data.projects, id)?.name || '未分類';
const pcolor = id => PCOL[Math.max(0, data.projects.findIndex(p => p.id === id)) % PCOL.length];
const ratio = s => s.done ? 1 : s.subs.length ? s.subs.filter(x => x.done).length / s.subs.length : 0;
const progress = list => list.length ? Math.round(list.reduce((a, s) => a + ratio(s), 0) / list.length * 100) : 0;
const late = s => !s.done && s.end && s.end < today();
const low = s => s.qty <= s.min;
const total = list => list.reduce((a, i) => a + i.qty * i.price, 0);
const order = (a, b) => a.done - b.done || (a.start || '9999').localeCompare(b.start || '9999') || a.time.localeCompare(b.time);
const bar = (pct, over) => `<div class="bar${over ? ' over' : ''}"><i style="width:${Math.min(100, pct)}%"></i></div>`;
const btn = (label, act, id = '', cls = '', extra = '') => `<button type="button" class="${cls}" data-act="${act}" data-id="${esc(id)}" ${extra}>${label}</button>`;
const hero = (img, title, sub = '') => `<div class="hero"><img src="${img}" alt=""><div><h1>${esc(title)}</h1>${sub ? `<span>${esc(sub)}</span>` : ''}</div></div>`;
const card = (title, body, tools = '') => `<section class="card"><div class="head"><h2>${title}</h2>${tools}</div>${body}</section>`;
const empty = t => `<p class="empty">${t}</p>`;
const stat = (v, l, warn) => `<div class="stat"><b class="${warn ? 'warn' : ''}">${v}</b>${l}</div>`;
const caticon = c => `<span class="cat" style="background:${COLOR[c]}" title="${c}">${CATICON[c]}</span>`;
const chips = (list, current, act) => `<div class="chips">${list.map(([v, l]) => btn((CATICON[v] || '') + l, act, v, '', `aria-pressed="${v === current}"`)).join('')}</div>`;

/* ---------- 画面 ---------- */
const ui = { tab: 'home', project: '', scale: 'week', cursor: today(), filter: '', cat: '', q: '', bp: '' };

function stepRow(s, detail) {
  const when = s.start ? `${s.start} ${s.time}${s.end !== s.start || s.etime ? ' 〜 ' + (s.end !== s.start ? s.end : '') + ' ' + s.etime : ''}` : '日付未定';
  const count = s.subs.length ? `・細かい作業 ${s.subs.filter(x => x.done).length}/${s.subs.length}` : '';
  let h = `<div class="row ${s.done ? 'done' : ''}">${btn(s.done ? '✓' : '', 'toggleStep', s.id, 'check', `aria-pressed="${s.done}" aria-label="完了"`)}
    <div class="main">${esc(s.title)}<div class="small ${late(s) ? 'warn' : ''}">${detail ? '' : esc(pname(s.pid)) + '・'}${when}${late(s) ? '（期限切れ）' : ''}${count}</div></div>`;
  if (!detail) return h + btn('開く', 'open', s.pid) + '</div>';
  h += btn('＋細分化', 'newSub', s.id) + btn('編集', 'editStep', s.id) + btn('削除', 'delStep', s.id, 'danger') + '</div>';
  if (s.subs.length) h += `<div class="subs">${s.subs.map(x => `<div class="row ${x.done ? 'done' : ''}">${btn(x.done ? '✓' : '', 'toggleSub', s.id, 'check', `data-sub="${esc(x.id)}" aria-pressed="${x.done}" aria-label="完了"`)}
    <div class="main">${esc(x.title)}</div>${btn('×', 'delSub', s.id, 'danger', `data-sub="${esc(x.id)}" aria-label="削除"`)}</div>`).join('')}</div>`;
  return h;
}

function projectCards() {
  return `<div class="grid">${data.projects.map(p => {
    const steps = data.steps.filter(s => s.pid === p.id), cost = total(data.items.filter(i => i.pid === p.id));
    return `<section class="card" style="border-top:6px solid ${pcolor(p.id)}"><h2>${esc(p.name)}</h2>
      <div class="small">工程 ${steps.length}件・進み具合 ${progress(steps)}%</div>${bar(progress(steps))}
      <div class="small ${p.budget && cost > p.budget ? 'warn' : ''}">見積 ${yen(cost)}${p.budget ? ' / 予算 ' + yen(p.budget) : ''}</div>
      <p>${btn('開く', 'open', p.id, 'primary')}</p></section>`;
  }).join('')}</div>`;
}

function itemRow(i) {
  return `<div class="row">${caticon(i.cat)}<div class="main">${esc(i.name)}<div class="small">${i.cat}・${i.qty}${esc(i.unit)} × ${yen(i.price)} ＝ ${yen(i.qty * i.price)}</div></div>
    ${btn(i.bought ? '購入済み ✓' : '未購入', 'toggleItem', i.id, i.bought ? 'primary' : '')}${btn('編集', 'editItem', i.id)}${btn('削除', 'delItem', i.id, 'danger')}</div>`;
}
const memoRow = m => `<div class="row"><div class="main"><b>${esc(m.title)}</b><div class="small">${esc(pname(m.pid))}</div>${esc(m.body)}</div>${btn('編集', 'editMemo', m.id)}${btn('削除', 'delMemo', m.id, 'danger')}</div>`;

const views = {
  home() {
    const t = today(), open = data.steps.filter(s => !s.done);
    const now = open.filter(s => s.start && s.start <= t).sort(order), lows = data.stock.filter(low);
    return hero('workshop.jpg', 'Maker Project Pro', t) +
      (broken ? `<section class="card warn">保存データを読み込めません。上書きを防ぐため保存を停止しています。</section>` : '') +
      `<div class="stats">${stat(data.projects.length, 'プロジェクト')}${stat(now.length, '今日まで')}${stat(open.filter(late).length, '期限切れ', open.some(late))}${stat(lows.length, '残りわずか', lows.length)}</div>` +
      card('今日やること', now.map(s => stepRow(s)).join('') || empty('今日の作業はありません。')) +
      (data.projects.length ? projectCards() : card('はじめに', empty('プロジェクトを作って、工程を追加しましょう。'), btn('＋プロジェクト', 'newProject', '', 'primary'))) +
      card('在庫が少ないもの', lows.map(s => `<div class="row">${caticon(s.cat)}<div class="main">${esc(s.name)}</div><span class="warn">${s.qty}${esc(s.unit)}</span></div>`).join('') || empty('ありません。')) +
      card('バックアップ', `<p class="small">データはこの端末の中だけに保存されます。ときどき書き出して保管してください。</p>${btn('書き出す', 'export')} ${btn('読み込む', 'import')}`);
  },
  projects() {
    const p = byId(data.projects, ui.project);
    if (!p) return hero('projects.jpg', 'プロジェクト') + `<div class="chips">${btn('＋プロジェクトを作る', 'newProject', '', 'primary')}</div>` +
      (data.projects.length ? projectCards() : card('一覧', empty('まだありません。')));
    const steps = data.steps.filter(s => s.pid === p.id).sort(order), items = data.items.filter(i => i.pid === p.id), memos = data.memo.filter(m => m.pid === p.id);
    return hero('projects.jpg', p.name, p.note) +
      `<div class="chips">${btn('← 一覧', 'open')}${btn('編集', 'editProject', p.id)}${btn('削除', 'delProject', p.id, 'danger')}${btn('グラフで見る', 'chart', p.id)}</div>` +
      `<div class="stats">${stat(progress(steps) + '%', '進み具合')}${stat(yen(total(items)), '見積合計', p.budget && total(items) > p.budget)}${stat(p.budget ? yen(p.budget) : '未設定', '予算')}</div>` +
      card('工程', steps.map(s => stepRow(s, true)).join('') || empty('「下書き → 材料カット → 組み立て」のように追加します。'), btn('＋工程', 'newStep', p.id, 'primary')) +
      card('使う材料', items.map(itemRow).join('') || empty('材料を追加すると予算を計算します。'), btn('＋材料', 'newItem', p.id, 'primary')) +
      card('メモ', memos.map(memoRow).join('') || empty('ありません。'), btn('＋メモ', 'newMemo', p.id));
  },
  plan() {
    const c = parse(ui.cursor);
    let cols, first, last, label;
    if (ui.scale === 'day') { first = last = c; cols = Array.from({ length: 24 }, (_, h) => [h, new Date().getHours() === h && ui.cursor === today()]); label = ui.cursor; }
    else {
      if (ui.scale === 'week') { first = add(c, -((c.getDay() + 6) % 7)); last = add(first, 6); label = `${iso(first)} の週`; }
      else { first = new Date(c.getFullYear(), c.getMonth(), 1); last = new Date(c.getFullYear(), c.getMonth() + 1, 0); label = `${c.getFullYear()}年${c.getMonth() + 1}月`; }
      cols = [];
      for (let d = first; d <= last; d = add(d, 1)) cols.push([ui.scale === 'week' ? `${d.getMonth() + 1}/${d.getDate()}(${'日月火水木金土'[d.getDay()]})` : d.getDate(), iso(d) === today()]);
    }
    const a = iso(first), b = iso(last), n = cols.length;
    const list = data.steps.filter(s => s.start && s.start <= b && s.end >= a && (!ui.filter || s.pid === ui.filter)).sort((x, y) => x.start.localeCompare(y.start) || x.time.localeCompare(y.time));
    const days = s => Math.round((parse(s) - first) / 864e5);
    const hours = t => Number(t.slice(0, 2)) + Number(t.slice(3)) / 60;
    const rows = list.map(s => {
      let from, to;
      if (ui.scale === 'day') {
        from = s.start === a && s.time ? hours(s.time) : 0;
        to = s.end === a && s.etime ? hours(s.etime) : s.start === a && s.end === a && s.time ? from + 1 : 24;
        to = Math.min(24, Math.max(to, from + .5));
      } else { from = Math.max(0, days(s.start)); to = Math.min(n, Math.max(days(s.end) + 1, from + 1)); }
      const col = late(s) ? '#b23223' : pcolor(s.pid);
      return `<div class="gr"><div class="gl" title="${esc(s.title)}">${esc(s.title)}<div class="small">${esc(pname(s.pid))}</div></div><div class="gt">
        ${btn(`<i style="width:${ratio(s) * 100}%;background:${col}"></i>`, 'open', s.pid, 'gb', `style="left:${from / n * 100}%;width:${(to - from) / n * 100}%;background:${col}55" aria-label="${esc(s.title)} ${Math.round(ratio(s) * 100)}%"`)}</div></div>`;
    }).join('');
    const width = { day: 840, week: 540, month: 960 }[ui.scale];
    const options = `<select data-change="filter" aria-label="プロジェクトで絞り込む"><option value="">すべてのプロジェクト</option>${data.projects.map(p => `<option value="${esc(p.id)}" ${p.id === ui.filter ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>`;
    return hero('process.jpg', '計画グラフ') + chips([['day', '日'], ['week', '週'], ['month', '月']], ui.scale, 'scale') +
      `<div class="stats">${stat(list.length, 'この期間の工程')}${stat(list.filter(s => s.done).length, '完了')}${stat(progress(list) + '%', '進み具合')}</div>` +
      card(label, options + (rows ? `<div class="scroll"><div class="gantt" style="--n:${n};--w:${width}px"><div class="gr"><div class="gl"></div><div class="gh">${cols.map(([t, on]) => `<span class="${on ? 'now' : ''}">${t}</span>`).join('')}</div></div>${rows}</div></div>
        <p class="small">濃い部分が進んだ割合、赤は期限切れです。</p>` : empty('この期間の工程はありません。日付を入れた工程がここに表示されます。')),
        `<div>${btn('‹', 'move', '-1', '', 'aria-label="前へ"')} ${btn('今日', 'move', '0')} ${btn('›', 'move', '1', '', 'aria-label="次へ"')}</div>`);
  },
  stock() {
    return hero('wood.jpg', '在庫管理') + chips([['', 'すべて'], ...CATS.map(c => [c, c])], ui.cat, 'cat') +
      card('材料・部品', `<input type="search" data-search placeholder="品名・場所で検索" aria-label="検索" value="${esc(ui.q)}"><div id="stockList">${stockRows()}</div>`, btn('＋追加', 'newStock', '', 'primary'));
  },
  budget() {
    const items = data.items.filter(i => !ui.bp || i.pid === ui.bp), est = total(items), spent = total(items.filter(i => i.bought));
    const limit = ui.bp ? byId(data.projects, ui.bp)?.budget || 0 : data.projects.reduce((a, p) => a + p.budget, 0);
    const max = Math.max(1, ...CATS.map(c => total(items.filter(i => i.cat === c))));
    return hero('budget.jpg', '予算計算') + chips([['', 'すべて'], ...data.projects.map(p => [p.id, esc(p.name)])], ui.bp, 'bp') +
      `<div class="stats">${stat(yen(limit), '予算')}${stat(yen(est), '見積合計')}${stat(yen(spent), '購入済み')}${stat(yen(est - spent), 'これから買う')}${limit ? stat(yen(Math.abs(limit - est)), est > limit ? '予算オーバー' : '予算の残り', est > limit) : ''}</div>` +
      (limit ? card('予算の使用率 ' + Math.round(est / limit * 100) + '%', bar(est / limit * 100, est > limit)) : '') +
      card('種類ごとの金額', CATS.map(c => { const v = total(items.filter(i => i.cat === c)); return `<div class="row">${caticon(c)}<div class="main">${c}　${yen(v)}<div class="bar"><i style="width:${v / max * 100}%;background:${COLOR[c]}"></i></div></div></div>`; }).join('')) +
      card('材料の明細', items.map(itemRow).join('') || empty('材料はまだありません。'), ui.bp ? btn('＋材料', 'newItem', ui.bp, 'primary') : '<span class="small">プロジェクトを選ぶと追加できます</span>') +
      `<p class="small">金額は「数量 × 単価」の合計です（税や送料は単価に含めてください）。</p>`;
  },
  memo() {
    return hero('board.jpg', 'メモ') + card('すべてのメモ', [...data.memo].reverse().map(memoRow).join('') || empty('まだありません。'), btn('＋メモ', 'newMemo', '', 'primary'));
  }
};
function stockRows() {
  const q = ui.q.trim().toLowerCase();
  return data.stock.filter(s => (!ui.cat || s.cat === ui.cat) && `${s.name} ${s.place}`.toLowerCase().includes(q)).map(s =>
    `<div class="row">${caticon(s.cat)}<div class="main">${esc(s.name)}<div class="small ${low(s) ? 'warn' : ''}">${s.cat}・${s.qty}${esc(s.unit)}${s.place ? '・' + esc(s.place) : ''}${s.price ? '・単価 ' + yen(s.price) : ''}${low(s) ? '・残りわずか' : ''}</div></div>
    ${btn('−', 'minus', s.id, '', 'aria-label="1減らす"')}${btn('＋', 'plus', s.id, '', 'aria-label="1増やす"')}${btn('編集', 'editStock', s.id)}${btn('削除', 'delStock', s.id, 'danger')}</div>`).join('') || empty('該当する材料はありません。');
}

function render() {
  $('#nav').innerHTML = TABS.map(([id, l, d]) => btn(path(d) + l, 'tab', id, '', id === ui.tab ? 'aria-current="page"' : '')).join('');
  const x = $('.scroll')?.scrollLeft;
  $('#view').innerHTML = views[ui.tab]();
  if (x && $('.scroll')) $('.scroll').scrollLeft = x;
}

/* ---------- 入力フォーム ---------- */
// fields: [名前, 見出し, 種類, {required, wide, options}]
function form(title, fields, values, onSave) {
  const d = $('#dlg');
  d.innerHTML = `<h2>${title}</h2><form>${fields.map(([n, l, type, o = {}]) => {
    const v = values[n] ?? '', req = o.required ? 'required' : '';
    const input = type === 'select' ? `<select name="${n}">${o.options.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`
      : type === 'textarea' ? `<textarea name="${n}">${esc(v)}</textarea>`
      : `<input name="${n}" type="${type}" value="${esc(v)}" ${req} ${type === 'number' ? 'min="0" step="any" inputmode="decimal"' : ''}>`;
    return `<label class="${o.wide ? 'wide' : ''}">${l}${input}</label>`;
  }).join('')}<div class="actions"><button type="button" value="cancel">キャンセル</button><button class="primary">保存する</button></div></form>`;
  d.querySelector('[value=cancel]').onclick = () => d.close();
  d.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target));
    if (v.start !== undefined) {
      if (!v.start && v.end) v.start = v.end;
      if (!v.end) v.end = v.start;
      if (v.end < v.start || (v.end === v.start && v.time && v.etime && v.etime < v.time)) { alert('終了が開始より前になっています。'); return; }
    }
    if (onSave(v)) d.close();
  };
  d.showModal();
}
// 追加と編集の共通処理
function editor(list, title, fields, id, defaults) {
  const old = byId(data[list], id);
  form(title, fields, old || defaults, v => commit(n => {
    const i = n[list].findIndex(x => x.id === id);
    const item = clean({ ...blank(), [list]: [{ ...(i < 0 ? defaults : n[list][i]), ...v, id: i < 0 ? uid() : id }] })[list][0];
    if (i < 0) n[list].push(item); else n[list][i] = item;
  }));
}
const projectOptions = () => [['', '未分類'], ...data.projects.map(p => [p.id, p.name])];
const catField = ['cat', '種類', 'select', { options: CATS.map(c => [c, c]) }];
const F = {
  projects: [['name', 'プロジェクト名', 'text', { required: true, wide: true }], ['budget', '予算（円）', 'number', { wide: true }], ['note', '説明', 'textarea', { wide: true }]],
  steps: [['title', '工程名', 'text', { required: true, wide: true }], ['start', '開始日', 'date'], ['time', '開始時刻', 'time'], ['end', '終了日', 'date'], ['etime', '終了時刻', 'time']],
  items: [['name', '材料名', 'text', { required: true, wide: true }], catField, ['unit', '単位', 'text'], ['qty', '数量', 'number', { required: true }], ['price', '単価（円）', 'number', { required: true }]],
  stock: [['name', '品名', 'text', { required: true, wide: true }], catField, ['place', '保管場所', 'text'], ['qty', '数量', 'number', { required: true }], ['unit', '単位', 'text'], ['min', 'この数以下で知らせる', 'number'], ['price', '単価（円）', 'number']],
  memo: () => [['title', 'タイトル', 'text', { required: true, wide: true }], ['pid', 'プロジェクト', 'select', { wide: true, options: projectOptions() }], ['body', '本文', 'textarea', { wide: true }]]
};
const remove = (msg, change) => { if (confirm(msg)) commit(change); };
const drop = (list, id) => remove('削除しますか？', n => n[list] = n[list].filter(x => x.id !== id));

/* ---------- 操作 ---------- */
const act = {
  tab: id => { ui.tab = id; ui.project = ''; render(); scrollTo(0, 0); },
  open: id => { ui.tab = 'projects'; ui.project = id; render(); scrollTo(0, 0); },
  chart: id => { ui.tab = 'plan'; ui.filter = id; render(); scrollTo(0, 0); },
  scale: v => { ui.scale = v; render(); },
  cat: v => { ui.cat = v; render(); },
  bp: v => { ui.bp = v; render(); },
  move: v => {
    const n = Number(v), c = parse(ui.cursor);
    ui.cursor = !n ? today() : iso(ui.scale === 'month' ? new Date(c.getFullYear(), c.getMonth() + n, 1) : add(c, n * (ui.scale === 'week' ? 7 : 1)));
    render();
  },
  newProject: () => editor('projects', 'プロジェクトを追加', F.projects, '', { budget: '' }),
  editProject: id => editor('projects', 'プロジェクトを編集', F.projects, id),
  delProject: id => remove('このプロジェクトの工程と材料も削除します（メモは残ります）。よろしいですか？', n => {
    n.projects = n.projects.filter(p => p.id !== id); n.steps = n.steps.filter(s => s.pid !== id); n.items = n.items.filter(i => i.pid !== id);
    n.memo.forEach(m => { if (m.pid === id) m.pid = ''; }); ui.project = ''; ui.filter = ''; ui.bp = '';
  }),
  newStep: pid => editor('steps', '工程を追加', F.steps, '', { pid, start: today(), end: '' }),
  editStep: id => editor('steps', '工程を編集', F.steps, id),
  delStep: id => drop('steps', id),
  toggleStep: id => commit(n => { const s = byId(n.steps, id); s.done = !s.done; s.subs.forEach(x => x.done = s.done); }),
  newSub: id => form('細かい作業を追加（1行に1つ）', [['lines', '作業内容', 'textarea', { wide: true }]], {}, v => commit(n => {
    const s = byId(n.steps, id), added = v.lines.split('\n').map(t => t.trim()).filter(Boolean);
    added.forEach(title => s.subs.push({ id: uid(), title, done: false }));
    if (added.length) s.done = false;
  })),
  toggleSub: (id, el) => commit(n => { const s = byId(n.steps, id), x = byId(s.subs, el.dataset.sub); x.done = !x.done; s.done = s.subs.every(y => y.done); }),
  delSub: (id, el) => remove('削除しますか？', n => { const s = byId(n.steps, id); s.subs = s.subs.filter(x => x.id !== el.dataset.sub); }),
  newItem: pid => editor('items', '材料を追加', F.items, '', { pid, cat: '木材', qty: 1, unit: '', price: '' }),
  editItem: id => editor('items', '材料を編集', F.items, id),
  delItem: id => drop('items', id),
  toggleItem: id => commit(n => { const i = byId(n.items, id); i.bought = !i.bought; }),
  newStock: () => editor('stock', '在庫を追加', F.stock, '', { cat: ui.cat || '木材', qty: 1, min: 0 }),
  editStock: id => editor('stock', '在庫を編集', F.stock, id),
  delStock: id => drop('stock', id),
  plus: id => commit(n => { const s = byId(n.stock, id); s.qty = +(s.qty + 1).toFixed(3); }),
  minus: id => commit(n => { const s = byId(n.stock, id); s.qty = Math.max(0, +(s.qty - 1).toFixed(3)); }),
  newMemo: pid => editor('memo', 'メモを追加', F.memo(), '', { pid }),
  editMemo: id => editor('memo', 'メモを編集', F.memo(), id),
  delMemo: id => drop('memo', id),
  export: () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `maker-backup-${today()}.json`;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  },
  import: () => $('#import').click()
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) act[b.dataset.act](b.dataset.id, b); });
document.addEventListener('change', e => { if (e.target.dataset.change === 'filter') { ui.filter = e.target.value; render(); } });
document.addEventListener('input', e => { if (e.target.matches('[data-search]')) { ui.q = e.target.value; $('#stockList').innerHTML = stockRows(); } });
$('#import').onchange = async e => {
  const file = e.target.files[0]; if (!file) return;
  try {
    const next = upgrade(JSON.parse(await file.text()));
    if (confirm('今のデータをバックアップの内容に置き換えますか？')) {
      localStorage.setItem(KEY, JSON.stringify(next)); data = next; broken = false; render();
    }
  } catch (err) { alert('このファイルは読み込めません。'); }
  e.target.value = '';
};
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' });
