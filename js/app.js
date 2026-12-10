/* Bikkriya v2 — app.js (data.js আগে load হতে হবে) */
(function () {
  'use strict';

  // ভবিষ্যতে free chat API বসালে শুধু এই URL দিলেই "প্রশ্ন করো" চালু হবে।
  // API এখানে POST {question: "..."} নেবে এবং {answer: "..."} ফেরত দেবে।
  const CHAT_API_URL = '';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"]/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  const bnum = (n) => String(n).replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const uniq = (a) => [...new Set(a)];

  const COMP = {};
  COMPOUNDS.forEach((c) => (COMP[c.id] = c));
  const lab = (id) => (COMP[id].bn ? COMP[id].f + ' — ' + COMP[id].bn : COMP[id].f);
  const rgText = (e) => e.reagent + (e.condition ? ' (' + e.condition + ')' : '');

  /* ───────── navigation ───────── */
  const screens = Array.prototype.slice.call(document.querySelectorAll('.screen'));
  let current = 's-home';

  function show(id) {
    current = id;
    screens.forEach((s) => s.classList.toggle('active', s.id === id));
    closeMod();
    window.scrollTo(0, 0);
  }
  function goTo(id) {
    if (id === current) return;
    history.pushState({ s: id }, '');
    show(id);
  }
  function goBack() {
    if (history.length > 1 && current !== 's-home') history.back();
    else show('s-home');
  }
  history.replaceState({ s: 's-home' }, '');
  window.addEventListener('popstate', (e) => show((e.state && e.state.s) || 's-home'));

  // প্রতিটি screen-এর নিচে footer
  screens.forEach((s) => {
    const f = document.createElement('footer');
    f.className = 'foot';
    f.innerHTML = '<hr><div>Made by H.M.Mostakim</div><div>ABA &copy;2026</div>';
    s.appendChild(f);
  });

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-go],[data-back],[data-search],[data-cmp],[data-pf],[data-sug]');
    if (!t) return;
    if (t.hasAttribute('data-back')) return goBack();
    if (t.hasAttribute('data-search')) return openSearch('');
    if (t.dataset.go) {
      if (t.dataset.go === 's-quiz') renderQuizSetup();
      return goTo(t.dataset.go);
    }
    if (t.dataset.cmp) return openCompound(t.dataset.cmp);
    if (t.dataset.pf) return openPath(t.dataset.pf, '');
    if (t.dataset.sug) {
      $('q').value = t.dataset.sug;
      runSearch();
    }
  });

  /* ───────── home: স্কুল / কলেজ ───────── */
  $('btn-school').addEventListener('click', () => {
    $('college-note').classList.remove('show');
    $('btn-college').classList.remove('sel');
    goTo('s-hub');
  });
  $('btn-college').addEventListener('click', () => {
    $('btn-college').classList.add('sel');
    $('college-note').classList.add('show');
  });

  /* ───────── chapters ───────── */
  const chList = $('ch-list');
  CHAPTERS.forEach((ch, ci) => {
    const b = document.createElement('button');
    b.className = 'row';
    b.innerHTML =
      '<div class="badge">' + bnum(ch.id) + '</div><div class="txt"><div class="t">অধ্যায় ' + bnum(ch.id) + ': ' + esc(ch.name) +
      '</div><div class="s">' + bnum(ch.rxns.length) + 'টি বিক্রিয়া</div></div><span class="chev">›</span>';
    b.addEventListener('click', () => openChapter(ci, -1));
    chList.appendChild(b);
  });

  function openChapter(ci, hi) {
    const ch = CHAPTERS[ci];
    $('rxn-title').textContent = 'অধ্যায় ' + bnum(ch.id) + ': ' + ch.name;
    const box = $('rxn-list');
    box.innerHTML = '';
    let target = null;
    ch.rxns.forEach((r, i) => {
      const d = document.createElement('div');
      d.className = 'rcard' + (i === hi ? ' hl' : '');
      let tags = '';
      if (r.reagent) tags += '<span class="tg">বিকারক: ' + esc(r.reagent) + '</span>';
      if (r.condition) tags += '<span class="tg c">শর্ত: ' + esc(r.condition) + '</span>';
      d.innerHTML = '<div class="eq"><span class="rnum">' + bnum(i + 1) + '</span><span>' + esc(r.eq) + '</span></div>' + (tags ? '<div class="tags">' + tags + '</div>' : '');
      box.appendChild(d);
      if (i === hi) target = d;
    });
    goTo('s-reactions');
    if (target) setTimeout(() => target.scrollIntoView({ block: 'center' }), 60);
  }

  /* ───────── pathfinder ───────── */
  const graph = {};
  const rgraph = {};
  PF_RXNS.forEach((e) => {
    (graph[e.from] = graph[e.from] || []).push(e);
    (rgraph[e.to] = rgraph[e.to] || []).push(e);
  });
  const byLabel = (a, b) => lab(a).localeCompare(lab(b), 'bn');
  const startSel = $('startSel');
  const endSel = $('endSel');
  Object.keys(graph).sort(byLabel).forEach((id) => {
    const o = document.createElement('option');
    o.value = id;
    o.textContent = lab(id);
    startSel.appendChild(o);
  });

  function reachable(start) {
    const seen = new Set([start]);
    const q = [start];
    while (q.length) {
      const n = q.shift();
      (graph[n] || []).forEach((e) => {
        if (!seen.has(e.to)) {
          seen.add(e.to);
          q.push(e.to);
        }
      });
    }
    seen.delete(start);
    return seen;
  }

  startSel.addEventListener('change', () => {
    const s = startSel.value;
    $('pf-result').innerHTML = '';
    endSel.innerHTML = '';
    if (!s) {
      endSel.innerHTML = '<option value="">— আগে শুরুর যৌগ বেছে নাও —</option>';
      endSel.disabled = true;
      return;
    }
    const r = reachable(s);
    endSel.innerHTML = '<option value="">— ' + bnum(r.size) + 'টি যৌগ পাওয়া যাবে —</option>';
    [...r].sort(byLabel).forEach((id) => {
      const o = document.createElement('option');
      o.value = id;
      o.textContent = lab(id);
      endSel.appendChild(o);
    });
    endSel.disabled = false;
  });

  // সব ছোট পথ (shortest) — BFS দূরত্ব + পেছন থেকে DFS
  function shortestPaths(start, end, cap) {
    const dist = { [start]: 0 };
    const q = [start];
    while (q.length) {
      const n = q.shift();
      (graph[n] || []).forEach((e) => {
        if (dist[e.to] === undefined) {
          dist[e.to] = dist[n] + 1;
          q.push(e.to);
        }
      });
    }
    if (dist[end] === undefined) return [];
    const out = [];
    (function back(node, acc) {
      if (out.length >= cap) return;
      if (node === start) {
        out.push(acc.slice().reverse());
        return;
      }
      (rgraph[node] || []).forEach((e) => {
        if (dist[e.from] !== undefined && dist[e.from] + 1 === dist[node]) {
          acc.push(e);
          back(e.from, acc);
          acc.pop();
        }
      });
    })(end, []);
    return out;
  }

  function nodeHtml(id, cls) {
    const c = COMP[id];
    return '<div class="node ' + cls + '"><div class="f">' + esc(c.f) + '</div>' + (c.bn ? '<div class="n">' + esc(c.bn) + '</div>' : '') + '</div>';
  }

  function findPath() {
    const s = startSel.value, t = endSel.value, rd = $('pf-result');
    if (!s || !t) {
      rd.innerHTML = '<div class="empty">দুটো যৌগই বেছে নাও।</div>';
      return;
    }
    const paths = shortestPaths(s, t, 8);
    if (!paths.length) {
      rd.innerHTML = '<div class="empty">এই দুই যৌগের মধ্যে কোনো পথ নেই।</div>';
      return;
    }
    const best = paths[0];
    let h = '<div class="stats"><span class="chip">ধাপ: <b>' + bnum(best.length) + '</b></span><span class="chip">বিকল্প পথ: <b>' + bnum(paths.length - 1) + '</b></span></div><div class="path">';
    h += nodeHtml(s, 'start');
    best.forEach((e, i) => {
      h += '<div class="step"><div class="vline"></div><div class="rbox"><span class="rg">বিকারক: ' + esc(e.reagent) + '</span>' +
        (e.condition ? '<br>শর্ত: ' + esc(e.condition) : '') + '<small>' + esc(e.desc) + '</small></div><div class="vline"></div></div>';
      h += nodeHtml(e.to, i === best.length - 1 ? 'end' : '');
    });
    h += '</div>';
    if (paths.length > 1) {
      h += '<div class="alts"><div class="sec">বিকল্প পথ</div>';
      paths.slice(1).forEach((p, i) => {
        h += '<div class="alt"><b>' + bnum(i + 1) + '.</b> <span class="ctag">' + esc(COMP[s].f) + '</span>';
        p.forEach((e) => {
          h += ' › <span class="ctag">' + esc(COMP[e.to].f) + '</span>';
        });
        h += '</div>';
      });
      h += '</div>';
    }
    rd.innerHTML = h;
  }
  $('btn-find').addEventListener('click', findPath);

  function openPath(from, to) {
    if (!graph[from]) return openCompound(from);
    goTo('s-pathfinder');
    startSel.value = from;
    startSel.dispatchEvent(new Event('change'));
    if (to) {
      endSel.value = to;
      findPath();
    }
  }

  /* ───────── compound page ───────── */
  function linkRow(e, otherId, dir) {
    return '<button class="link" data-cmp="' + otherId + '"><b>' + esc(COMP[otherId].f) + '</b>' + (COMP[otherId].bn ? ' · ' + esc(COMP[otherId].bn) : '') +
      '<span class="m">' + (dir === 'in' ? 'বিকারক: ' : 'বিকারক: ') + esc(e.reagent) + (e.condition ? ' · শর্ত: ' + esc(e.condition) : '') + '</span></button>';
  }
  function openCompound(id) {
    const c = COMP[id];
    const inc = rgraph[id] || [];
    const out = graph[id] || [];
    let h = '<div class="cbig"><div class="f">' + esc(c.f) + '</div>' + (c.bn ? '<div class="n">' + esc(c.bn) + '</div>' : '') + '</div>';
    h += '<div class="sec">যেভাবে তৈরি করা যায়</div>';
    h += inc.length ? inc.map((e) => linkRow(e, e.from, 'in')).join('') : '<div class="empty" style="padding:10px">এই অ্যাপে এর আগের কোনো ধাপ নেই।</div>';
    h += '<div class="sec">এ থেকে যা পাওয়া যায়</div>';
    h += out.length ? out.map((e) => linkRow(e, e.to, 'out')).join('') : '<div class="empty" style="padding:10px">এই অ্যাপে এর পরের কোনো ধাপ নেই।</div>';
    if (out.length) h += '<button class="btn" data-pf="' + id + '">পাথফাইন্ডারে শুরুর যৌগ করো</button>';
    $('cmp-body').innerHTML = h;
    goTo('s-compound');
  }

  /* ───────── periodic table ───────── */
  const textOn = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    const l = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
    return l > 150 ? '#2B1A22' : '#FFFFFF';
  };
  const pt = $('ptable');
  ELEMENTS.forEach((el) => {
    const d = document.createElement('div');
    const bg = CAT_COLOR[el.cat] || '#888888';
    d.className = 'el';
    d.style.gridColumn = el.col;
    d.style.gridRow = el.row;
    d.style.background = bg;
    d.style.color = textOn(bg);
    d.dataset.cat = el.cat;
    d.innerHTML = '<div class="en">' + el.n + '</div><div class="es">' + esc(el.sym) + '</div><div class="enm">' + esc(el.name) + '</div>';
    d.addEventListener('click', () => showEl(el));
    pt.appendChild(d);
  });
  [['57-71', 6], ['89-103', 7]].forEach((r) => {
    const d = document.createElement('div');
    d.className = 'ref';
    d.style.gridColumn = 3;
    d.style.gridRow = r[1];
    d.textContent = r[0];
    pt.appendChild(d);
  });

  const filters = $('ptfilters');
  let activeCat = '';
  function applyFilter() {
    pt.querySelectorAll('.el').forEach((d) => d.classList.toggle('dim', !!activeCat && d.dataset.cat !== activeCat));
    filters.querySelectorAll('.fchip').forEach((c) => c.classList.toggle('on', c.dataset.cat === activeCat));
  }
  [['', 'সব', '#F9C9D9']].concat(Object.keys(CAT_NAME).map((k) => [k, CAT_NAME[k], CAT_COLOR[k]])).forEach((f) => {
    const b = document.createElement('button');
    b.className = 'fchip';
    b.dataset.cat = f[0];
    b.innerHTML = '<i style="background:' + f[2] + '"></i>' + esc(f[1]);
    b.addEventListener('click', () => {
      activeCat = activeCat === f[0] ? '' : f[0];
      applyFilter();
    });
    filters.appendChild(b);
  });
  applyFilter();

  function showEl(el) {
    const bg = CAT_COLOR[el.cat] || '#888888';
    const ms = $('msym');
    ms.textContent = el.sym;
    ms.style.background = bg;
    ms.style.color = textOn(bg);
    $('mname').textContent = el.name;
    $('men').textContent = el.en + ' · পরমাণু সংখ্যা ' + bnum(el.n);
    const item = (l, v, w) => '<div class="mi' + (w ? ' w' : '') + '"><div class="ml">' + l + '</div><div class="mv">' + esc(v) + '</div></div>';
    $('mgrid').innerHTML =
      item('পারমাণবিক ভর', el.mass + ' u') + item('শ্রেণি', el.bn) + item('পর্যায়', bnum(el.period)) + item('অবস্থা', el.state) + item('ইলেকট্রন বিন্যাস', el.config, true);
    $('el-modal').classList.add('open');
  }
  function closeMod() {
    $('el-modal').classList.remove('open');
  }
  $('mclose').addEventListener('click', closeMod);
  $('el-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeMod();
  });

  /* ───────── search ───────── */
  const SUBMAP = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9', '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁺': '+', '⁻': '-', 'ₙ': 'n', '−': '-', '–': '-' };
  const norm = (s) => String(s).toLowerCase().replace(/[₀-₉⁰¹²³⁴-⁹⁺⁻ₙ−–]/g, (m) => SUBMAP[m] || m);
  const compact = (s) => s.replace(/[\s\-()\[\]·,.;:→=]/g, '');

  const INDEX = [];
  function addItem(type, title, sub, text, act) {
    const hay = norm(text);
    const t = norm(title);
    INDEX.push({ type, title, sub, hay, hayc: compact(hay), tn: t, tc: compact(t), act });
  }
  COMPOUNDS.forEach((c) => {
    addItem('compound', c.f + (c.bn ? ' — ' + c.bn : ''), 'যৌগ', [c.f, c.bn].concat(c.alias).join(' '), () => openCompound(c.id));
  });
  ELEMENTS.forEach((el) => {
    addItem('element', el.sym + ' — ' + el.name, el.en + ' · পরমাণু সংখ্যা ' + bnum(el.n), [el.sym, el.name, el.en, el.n].join(' '), () => {
      goTo('s-periodic');
      showEl(el);
    });
  });
  CHAPTERS.forEach((ch, ci) =>
    ch.rxns.forEach((r, ri) => {
      addItem('chapter', r.eq, 'অধ্যায় ' + bnum(ch.id) + ': ' + ch.name, [r.eq, r.reagent, r.condition, ch.name].join(' '), () => openChapter(ci, ri));
    })
  );
  PF_RXNS.forEach((e) => {
    const cf = COMP[e.from], ct = COMP[e.to];
    addItem('edge', e.desc, 'পাথফাইন্ডার · ' + cf.f + ' → ' + ct.f, [cf.f, cf.bn, ct.f, ct.bn, e.reagent, e.condition, e.desc].concat(cf.alias, ct.alias).join(' '), () => openPath(e.from, e.to));
  });

  const GROUPS = [['compound', 'যৌগ'], ['element', 'মৌল'], ['chapter', 'অধ্যায়ের বিক্রিয়া'], ['edge', 'পাথফাইন্ডারের বিক্রিয়া']];
  const SUGS = ['ইথানল', 'C₂H₅OH', 'H₂SO₄', 'ethene', 'Na', 'সোডিয়াম', 'পলিথিন', 'CaCO₃'];

  function openSearch(v) {
    goTo('s-search');
    $('q').value = v || '';
    runSearch();
    setTimeout(() => $('q').focus(), 80);
  }
  function runSearch() {
    const q = norm($('q').value).trim();
    const out = $('q-out');
    if (!q) {
      out.innerHTML = '<div class="sec">যা খুঁজতে পারো</div><div class="h-sub">বাংলা বা ইংরেজি নাম, সংকেত (C₂H₅OH বা c2h5oh), বিকারক বা মৌলের নাম।</div><div class="sugs">' +
        SUGS.map((s) => '<button class="sug" data-sug="' + esc(s) + '">' + esc(s) + '</button>').join('') + '</div>';
      return;
    }
    const toks = q.split(/\s+/).filter(Boolean);
    const found = {};
    GROUPS.forEach((g) => (found[g[0]] = []));
    INDEX.forEach((it) => {
      if (toks.every((t) => it.hay.indexOf(t) > -1 || it.hayc.indexOf(compact(t)) > -1)) {
        const qc = compact(q);
        const s = it.tn === q || it.tc === qc ? 3 : it.tn.indexOf(q) === 0 || it.tc.indexOf(qc) === 0 ? 2 : 1;
        found[it.type].push({ s, it });
      }
    });
    let h = '';
    let total = 0;
    GROUPS.forEach((g) => {
      const list = found[g[0]].sort((a, b) => b.s - a.s);
      if (!list.length) return;
      total += list.length;
      h += '<div class="res-h">' + g[1] + ' (' + bnum(list.length) + ')</div>';
      list.slice(0, 8).forEach((x, i) => {
        h += '<button class="res" data-r="' + g[0] + ':' + INDEX.indexOf(x.it) + '"><div class="t">' + esc(x.it.title) + '</div><div class="s">' + esc(x.it.sub) + '</div></button>';
      });
      if (list.length > 8) h += '<div class="h-sub" style="margin-bottom:6px">আরও ' + bnum(list.length - 8) + 'টি আছে, আরেকটু নির্দিষ্ট করে লেখো।</div>';
    });
    out.innerHTML = total ? h : '<div class="empty">“' + esc($('q').value) + '” নামে কিছু পাওয়া যায়নি।<br>অন্যভাবে লিখে দেখো।</div>';
  }
  $('q').addEventListener('input', runSearch);
  $('q-out').addEventListener('click', (e) => {
    const b = e.target.closest('[data-r]');
    if (!b) return;
    INDEX[parseInt(b.dataset.r.split(':')[1], 10)].act();
  });

  /* ───────── quiz ───────── */
  let quiz = { src: 'all', n: 10, qs: [], i: 0, score: 0, wrong: [] };

  const nk = (s) => compact(norm(s));
  function splitEq(eq) {
    const main = eq.split(';')[0];
    if (main.indexOf('⇌') > -1) return null;
    const p = main.split('→');
    if (p.length !== 2) return null;
    const lhs = p[0].trim(), rhs = p[1].trim();
    if (!lhs || !rhs || rhs.length > 70) return null;
    return { lhs, rhs };
  }
  function buildChapterQs(chId) {
    const pool = [];
    CHAPTERS.forEach((c) =>
      c.rxns.forEach((r) => {
        const p = splitEq(r.eq);
        if (p) pool.push({ ch: c.id, lhs: p.lhs, rhs: p.rhs, eq: r.eq });
      })
    );
    const qs = [];
    pool.forEach((x) => {
      if (chId !== 'all' && x.ch !== chId) return;
      const same = pool.filter((y) => y.ch === x.ch && nk(y.rhs) !== nk(x.rhs)).map((y) => y.rhs);
      const rest = pool.filter((y) => y.ch !== x.ch && nk(y.rhs) !== nk(x.rhs)).map((y) => y.rhs);
      let d = uniq(shuffle(same));
      if (d.length < 3) d = uniq(d.concat(shuffle(rest)));
      d = d.slice(0, 3);
      if (d.length < 3) return;
      qs.push({ q: 'বিক্রিয়াটি সম্পূর্ণ করো — ফল কী হবে?', stem: x.lhs + '  →  ?', ans: x.rhs, opts: shuffle([x.rhs].concat(d)), expl: x.eq });
    });
    return qs;
  }
  function buildOrgQs() {
    const qs = [];
    PF_RXNS.forEach((e) => {
      const type = Math.floor(Math.random() * 3);
      if (type === 0) {
        const valid = new Set((graph[e.from] || []).map((x) => x.to));
        const d = shuffle(COMPOUNDS.filter((c) => !valid.has(c.id) && c.id !== e.from)).slice(0, 3).map((c) => lab(c.id));
        qs.push({ q: 'কোন যৌগ উৎপন্ন হবে?', stem: lab(e.from) + '\n[ ' + rgText(e) + ' ]\n→  ?', ans: lab(e.to), opts: shuffle([lab(e.to)].concat(d)), expl: e.desc });
      } else if (type === 1) {
        const mine = nk(rgText(e));
        const d = uniq(shuffle(PF_RXNS.filter((x) => nk(rgText(x)) !== mine && nk(x.reagent) !== nk(e.reagent)).map(rgText))).slice(0, 3);
        if (d.length < 3) return;
        qs.push({ q: 'কোন বিকারক ও শর্তে এই বিক্রিয়া হয়?', stem: lab(e.from) + '\n→  ' + lab(e.to), ans: rgText(e), opts: shuffle([rgText(e)].concat(d)), expl: e.desc });
      } else {
        const valid = new Set((rgraph[e.to] || []).map((x) => x.from));
        const d = shuffle(COMPOUNDS.filter((c) => !valid.has(c.id) && c.id !== e.to)).slice(0, 3).map((c) => lab(c.id));
        qs.push({ q: 'কোন যৌগ থেকে এই বিক্রিয়া শুরু হয়?', stem: '?\n[ ' + rgText(e) + ' ]\n→  ' + lab(e.to), ans: lab(e.from), opts: shuffle([lab(e.from)].concat(d)), expl: e.desc });
      }
    });
    return qs;
  }

  function renderQuizSetup() {
    let h = '<div class="h-title">কুইজ / টেস্ট</div><div class="sec" style="margin-top:0">কোন অংশ থেকে?</div><div class="opts" id="qz-src">';
    h += '<button class="opt" data-v="all">সব অধ্যায়</button>';
    CHAPTERS.forEach((c) => (h += '<button class="opt" data-v="' + c.id + '">অধ্যায় ' + bnum(c.id) + '</button>'));
    h += '<button class="opt" data-v="org">জৈব বিক্রিয়া (পাথফাইন্ডার)</button></div>';
    h += '<div class="sec">কয়টি প্রশ্ন?</div><div class="opts" id="qz-n">';
    [5, 10, 20].forEach((n) => (h += '<button class="opt" data-v="' + n + '">' + bnum(n) + 'টি</button>'));
    h += '</div><button class="btn" id="qz-start">শুরু করো</button><div id="qz-msg" class="h-sub" style="margin-top:10px;text-align:center"></div>';
    $('quiz-body').innerHTML = h;
    const mark = () => {
      $('qz-src').querySelectorAll('.opt').forEach((b) => b.classList.toggle('on', b.dataset.v === String(quiz.src)));
      $('qz-n').querySelectorAll('.opt').forEach((b) => b.classList.toggle('on', b.dataset.v === String(quiz.n)));
    };
    $('qz-src').addEventListener('click', (e) => {
      const b = e.target.closest('.opt');
      if (!b) return;
      quiz.src = b.dataset.v;
      mark();
    });
    $('qz-n').addEventListener('click', (e) => {
      const b = e.target.closest('.opt');
      if (!b) return;
      quiz.n = parseInt(b.dataset.v, 10);
      mark();
    });
    $('qz-start').addEventListener('click', startQuiz);
    mark();
  }

  function startQuiz() {
    const all = quiz.src === 'org' ? buildOrgQs() : buildChapterQs(quiz.src === 'all' ? 'all' : parseInt(quiz.src, 10));
    if (!all.length) {
      $('qz-msg').textContent = 'এই অংশ থেকে প্রশ্ন বানানো গেল না। অন্য অংশ বেছে নাও।';
      return;
    }
    quiz.qs = shuffle(all).slice(0, quiz.n);
    quiz.i = 0;
    quiz.score = 0;
    quiz.wrong = [];
    renderQ();
  }

  function renderQ() {
    const q = quiz.qs[quiz.i];
    const total = quiz.qs.length;
    let h = '<div class="qmeta"><span>প্রশ্ন ' + bnum(quiz.i + 1) + ' / ' + bnum(total) + '</span><span>স্কোর: ' + bnum(quiz.score) + '</span></div>';
    h += '<div class="qprog"><div style="width:' + (quiz.i / total) * 100 + '%"></div></div>';
    h += '<div class="qq">' + esc(q.q) + '</div><div class="qstem">' + esc(q.stem).replace(/\n/g, '<br>') + '</div>';
    q.opts.forEach((o, i) => (h += '<button class="ans" data-i="' + i + '">' + esc(o) + '</button>'));
    h += '<div class="expl" id="qz-expl"></div><button class="btn" id="qz-next" style="display:none"></button>';
    $('quiz-body').innerHTML = h;
    $('quiz-body').querySelectorAll('.ans').forEach((b) => b.addEventListener('click', () => answer(parseInt(b.dataset.i, 10))));
    window.scrollTo(0, 0);
  }

  function answer(i) {
    const q = quiz.qs[quiz.i];
    const ok = q.opts[i] === q.ans;
    if (ok) quiz.score++;
    else quiz.wrong.push({ q, picked: q.opts[i] });
    $('quiz-body').querySelectorAll('.ans').forEach((b, k) => {
      b.classList.add('lock');
      if (q.opts[k] === q.ans) b.classList.add('ok');
      else if (k === i) b.classList.add('no');
    });
    const ex = $('qz-expl');
    ex.innerHTML = (ok ? '<b>সঠিক!</b> ' : '<b>ভুল।</b> সঠিক উত্তর: ' + esc(q.ans) + '<br>') + esc(q.expl);
    ex.classList.add('show');
    const nb = $('qz-next');
    nb.textContent = quiz.i + 1 < quiz.qs.length ? 'পরের প্রশ্ন' : 'ফলাফল দেখো';
    nb.style.display = 'block';
    nb.addEventListener('click', () => {
      quiz.i++;
      if (quiz.i < quiz.qs.length) renderQ();
      else finishQuiz();
    });
  }

  function finishQuiz() {
    const total = quiz.qs.length;
    const pct = Math.round((quiz.score / total) * 100);
    const msg = pct >= 80 ? 'দারুণ! চালিয়ে যাও।' : pct >= 50 ? 'ভালো হয়েছে, আরেকটু অনুশীলন করো।' : 'আবার চেষ্টা করো, ঠিক হয়ে যাবে।';
    let h = '<div class="score"><div class="big">' + bnum(quiz.score) + ' / ' + bnum(total) + '</div><div>' + bnum(pct) + '% · ' + msg + '</div></div>';
    if (quiz.wrong.length) {
      h += '<div class="sec">যেগুলো ভুল হয়েছে</div>';
      quiz.wrong.forEach((w) => {
        h += '<div class="wrong"><div>' + esc(w.q.stem).replace(/\n/g, ' ') + '</div><div class="y">তোমার উত্তর: ' + esc(w.picked) + '</div><div class="a">সঠিক: ' + esc(w.q.ans) + '</div></div>';
      });
    }
    h += '<button class="btn" id="qz-again">আবার খেলো</button><button class="btn line" id="qz-menu">অন্য অংশ বেছে নাও</button>';
    $('quiz-body').innerHTML = h;
    $('qz-again').addEventListener('click', () => {
      const keep = { src: quiz.src, n: quiz.n };
      renderQuizSetup();
      quiz.src = keep.src;
      quiz.n = keep.n;
      startQuiz();
    });
    $('qz-menu').addEventListener('click', renderQuizSetup);
    window.scrollTo(0, 0);
  }

  /* ───────── ask (future chat API) ───────── */
  if (CHAT_API_URL) {
    $('ask-note').style.display = 'none';
    $('ask-in').disabled = false;
    $('ask-send').disabled = false;
    const send = () => {
      const v = $('ask-in').value.trim();
      if (!v) return;
      const log = $('ask-log');
      log.insertAdjacentHTML('beforeend', '<div class="msg me">' + esc(v) + '</div>');
      $('ask-in').value = '';
      fetch(CHAT_API_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: v }) })
        .then((r) => r.json())
        .then((d) => log.insertAdjacentHTML('beforeend', '<div class="msg ai">' + esc(d.answer || d.reply || JSON.stringify(d)) + '</div>'))
        .catch(() => log.insertAdjacentHTML('beforeend', '<div class="msg ai">উত্তর আনা যায়নি, পরে আবার চেষ্টা করো।</div>'));
    };
    $('ask-send').addEventListener('click', send);
    $('ask-in').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') send();
    });
  }

  // ডিবাগের জন্য (browser console থেকে window.Bikkriya দিয়ে দেখা যায়)
  window.Bikkriya = { buildChapterQs, buildOrgQs, shortestPaths, INDEX };
})();
