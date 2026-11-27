const Engine = (function () {
  const G = [
    { n: 'Frostmarch', c: '#8db6d6' },
    { n: 'Saltreach', c: '#3fb0a6' },
    { n: 'Rosevale', c: '#d86f9b' },
    { n: 'Sunspire', c: '#e9953a' },
    { n: 'Emberlands', c: '#d4452f' },
    { n: 'Goldreach', c: '#e3c545' },
    { n: 'Verdant', c: '#4fa860' },
    { n: 'Crownlands', c: '#5a63c9' }
  ];
  const P = (n, g, p, r, h) => ({ k: 'prop', n, g, p, r, h });
  const T = [
    { k: 'start', n: 'Crown Hall' },
    P('Rimewatch', 0, 60, 2, 50),
    { k: 'decree', n: 'Decree' },
    P('Hollow Tarn', 0, 60, 4, 50),
    { k: 'tax', n: 'Tithe', a: 200 },
    { k: 'harbor', n: 'Frostquay', p: 200 },
    P('Gullcrag', 1, 100, 6, 50),
    { k: 'raven', n: 'Raven Scroll' },
    P('Tidewick', 1, 100, 6, 50),
    P('Brinehaven', 1, 120, 8, 50),
    { k: 'jail', n: 'The Dungeon' },
    P('Larkhollow', 2, 140, 10, 100),
    { k: 'util', n: 'Ironvein Forge', p: 150 },
    P('Thornbury', 2, 140, 10, 100),
    P('Petalmere', 2, 160, 12, 100),
    { k: 'harbor', n: 'Eastgate Port', p: 200 },
    P('Amberwell', 3, 180, 14, 100),
    { k: 'decree', n: 'Decree' },
    P('Dunegate', 3, 180, 14, 100),
    P('Goldmoth', 3, 200, 16, 100),
    { k: 'park', n: 'Tourney Grounds' },
    P('Cinderfall', 4, 220, 18, 150),
    { k: 'raven', n: 'Raven Scroll' },
    P('Ashmouth', 4, 220, 18, 150),
    P('Pyrewatch', 4, 240, 20, 150),
    { k: 'harbor', n: 'Southmere Docks', p: 200 },
    P('Harrowfield', 5, 260, 22, 150),
    P('Wheatmoor', 5, 260, 22, 150),
    { k: 'util', n: 'Greywheel Mill', p: 150 },
    P('Gildenmarch', 5, 280, 24, 150),
    { k: 'gojail', n: 'To the Dungeon' },
    P('Mossgate', 6, 300, 26, 200),
    P('Elderwood', 6, 300, 26, 200),
    { k: 'decree', n: 'Decree' },
    P('Fernhold', 6, 320, 28, 200),
    { k: 'harbor', n: 'Westwind Landing', p: 200 },
    { k: 'raven', n: 'Raven Scroll' },
    P('Crownspire', 7, 350, 35, 200),
    { k: 'tax', n: 'War Levy', a: 100 },
    P('Highthrone', 7, 400, 50, 200)
  ];
  const GM = G.map((_, g) => T.map((t, i) => (t.k === 'prop' && t.g === g ? i : -1)).filter(i => i >= 0));
  const RM = [1, 5, 15, 45, 80, 125];
  const HARBORS = [5, 15, 25, 35];
  const UTILS = [12, 28];

  const RAVEN = [
    { x: 'Advance to Crown Hall and collect 200g.', e: { go: 0 } },
    { x: 'Advance to Cinderfall. Pass Crown Hall and you collect 200g.', e: { go: 21 } },
    { x: 'Advance to Highthrone.', e: { go: 39 } },
    { x: 'Advance to the nearest Harbor. Pay double rent if it is owned.', e: { harbor: 1 } },
    { x: 'Advance to the nearest Forge or Mill. Pay ten times the dice if owned.', e: { util: 1 } },
    { x: 'A bannerman repays an old debt. Collect 150g.', e: { cash: 150 } },
    { x: 'Your granary burns. Pay 100g.', e: { cash: -100 } },
    { x: 'Go back three spaces.', e: { back: 3 } },
    { x: 'Treason! Go directly to the Dungeon.', e: { jail: 1 } },
    { x: 'Royal Pardon. Keep this to leave the Dungeon for free.', e: { pardon: 1 } },
    { x: 'You host a great feast. Pay each lord 50g.', e: { each: -50 } },
    { x: 'Your spymaster exposes a plot: the richest rival is thrown in the Dungeon.', e: { jailRich: 1 } },
    { x: 'Betrayal at the feast! Swap places with the richest rival.', e: { swapRich: 1 } },
    { x: 'Repair your holds: pay 40g per hold and 115g per castle.', e: { repair: [40, 115] } }
  ];
  const DECREE = [
    { x: 'Tourney champion! Collect 200g.', e: { cash: 200 } },
    { x: 'The crown taxes your trade. Pay 150g.', e: { cash: -150 } },
    { x: 'Plague closes your markets. Pay 75g.', e: { cash: -75 } },
    { x: 'An inheritance from a distant cousin. Collect 100g.', e: { cash: 100 } },
    { x: 'Your name day feast: every lord gives you 50g.', e: { each: 50 } },
    { x: 'Mercenaries raid the richest rival. Take 100g from them.', e: { take: 100 } },
    { x: 'Go directly to the Dungeon. Do not pass Crown Hall.', e: { jail: 1 } },
    { x: 'Advance to Crown Hall and collect 200g.', e: { go: 0 } },
    { x: 'Royal Pardon. Keep this to leave the Dungeon for free.', e: { pardon: 1 } },
    { x: 'Rebuild after the storms: pay 25g per hold and 100g per castle.', e: { repair: [25, 100] } },
    { x: 'The Harbor Guild rewards you. Collect 50g.', e: { cash: 50 } },
    { x: 'Sellswords demand back pay. Pay 120g.', e: { cash: -120 } }
  ];

  const OK = { ok: 1 };
  const bad = m => ({ err: m });

  function log(S, s) {
    S.ln = (S.ln || 0) + 1;
    S.log.unshift(String(s).slice(0, 90));
    if (S.log.length > 10) S.log.length = 10;
  }
  const active = S => S.players.map((p, i) => i).filter(i => !S.players[i].b);
  const fullSet = (S, g, o) => GM[g].every(i => S.own[i] === o);
  const countOwned = (S, o, k) => T.reduce((c, t, i) => c + (t.k === k && S.own[i] === o ? 1 : 0), 0);

  function rentOf(S, i, roll, opt) {
    opt = opt || {};
    const t = T[i], o = S.own[i];
    if (o < 0) return 0;
    if (t.k === 'prop') {
      const lv = S.lv[i];
      return lv ? t.r * RM[lv] : t.r * (fullSet(S, t.g, o) ? 2 : 1);
    }
    if (t.k === 'harbor') {
      return 25 * Math.pow(2, Math.max(0, countOwned(S, o, 'harbor') - 1)) * (opt.dbl ? 2 : 1);
    }
    const n = countOwned(S, o, 'util');
    return (roll || 7) * (opt.u10 ? 10 : n >= 2 ? 10 : 4);
  }

  function newGame(pl) {
    const players = pl.map((p, i) => ({ k: p.k, n: p.n, c: i, p: 0, m: 1500, j: 0, b: 0, x: 0 }));
    return {
      v: 1, phase: 'play', players,
      own: Array(40).fill(-1), lv: Array(40).fill(0), mg: Array(40).fill(0),
      t: Math.floor(Math.random() * players.length), step: 'roll',
      dice: [1, 1], r: 0, dbl: 0, again: 0, pend: -1, debt: null, mv: 0,
      card: null, trade: null, out: 0, win: -1,
      log: ['The game begins.'], ln: 1
    };
  }

  function give(S, to, amt, each, from) {
    if (to >= 0) S.players[to].m += amt;
    else if (to === -2) active(S).forEach(i => { if (i !== from) S.players[i].m += each; });
  }

  function pay(S, from, to, amt, each) {
    const p = S.players[from];
    if (amt <= 0) return true;
    if (p.m >= amt) { p.m -= amt; give(S, to, amt, each || 0, from); return true; }
    S.debt = { to, amt, each: each || 0 };
    S.step = 'debt';
    log(S, p.n + ' owes ' + amt + 'g and must raise gold.');
    return false;
  }

  function after(S) {
    if (S.step === 'buy' || S.step === 'debt' || S.phase === 'over') return;
    const p = S.players[S.t];
    if (S.again && !p.j && !p.b) { S.again = 0; S.step = 'roll'; }
    else { S.again = 0; S.step = 'end'; }
  }

  function jail(S, pi) {
    const p = S.players[pi];
    p.p = 10; p.j = 3;
    if (pi === S.t) { S.again = 0; S.dbl = 0; }
    log(S, p.n + ' is thrown in the Dungeon.');
  }

  function moveSteps(S, pi, steps, roll, opt) {
    const p = S.players[pi], old = p.p;
    const np = (((old + steps) % 40) + 40) % 40;
    if (steps > 0 && np < old) { p.m += 200; log(S, p.n + ' passes Crown Hall: +200g.'); }
    p.p = np;
    land(S, pi, roll, opt);
  }

  function land(S, pi, roll, opt) {
    const p = S.players[pi], i = p.p, t = T[i];
    opt = opt || {};
    switch (t.k) {
      case 'prop': case 'harbor': case 'util': {
        const o = S.own[i];
        if (o < 0) { S.step = 'buy'; S.pend = i; return; }
        if (o === pi || S.mg[i]) return;
        const r = rentOf(S, i, roll, opt);
        log(S, p.n + ' pays ' + r + 'g to ' + S.players[o].n + ' at ' + t.n + '.');
        pay(S, pi, o, r);
        return;
      }
      case 'tax': log(S, p.n + ' pays ' + t.a + 'g (' + t.n + ').'); pay(S, pi, -1, t.a); return;
      case 'gojail': jail(S, pi); return;
      case 'raven': draw(S, pi, 'raven'); return;
      case 'decree': draw(S, pi, 'decree'); return;
      default: return;
    }
  }

  function richest(S, except) {
    let best = -1;
    active(S).forEach(i => { if (i !== except && (best < 0 || S.players[i].m > S.players[best].m)) best = i; });
    return best;
  }

  function nearest(S, pi, list) {
    const pos = S.players[pi].p;
    let bs = 99, bt = list[0];
    list.forEach(x => { const s = (x - pos + 40) % 40 || 40; if (s < bs) { bs = s; bt = x; } });
    return bs;
  }

  function draw(S, pi, deck) {
    const D = deck === 'raven' ? RAVEN : DECREE;
    const p = S.players[pi];
    let c, guard = 0;
    do { c = D[Math.floor(Math.random() * D.length)]; guard++; } while (c.e.pardon && S.out >= 2 && guard < 50);
    S.card = { d: deck, x: c.x };
    log(S, p.n + ' draws: ' + c.x);
    const e = c.e, sum = S.dice[0] + S.dice[1];
    if (e.go != null) moveSteps(S, pi, ((e.go - p.p + 40) % 40) || 40, sum);
    else if (e.harbor) moveSteps(S, pi, nearest(S, pi, HARBORS), sum, { dbl: true });
    else if (e.util) moveSteps(S, pi, nearest(S, pi, UTILS), sum, { u10: true });
    else if (e.back) moveSteps(S, pi, -e.back, sum);
    else if (e.cash > 0) p.m += e.cash;
    else if (e.cash < 0) pay(S, pi, -1, -e.cash);
    else if (e.each > 0) {
      active(S).forEach(i => {
        if (i === pi) return;
        const q = S.players[i], tk = Math.min(q.m, e.each);
        q.m -= tk; p.m += tk;
      });
    } else if (e.each < 0) {
      const total = -e.each * (active(S).length - 1);
      pay(S, pi, -2, total, -e.each);
    } else if (e.take) {
      const ri = richest(S, pi);
      if (ri >= 0) { const q = S.players[ri], tk = Math.min(q.m, e.take); q.m -= tk; p.m += tk; }
    } else if (e.repair) {
      let cost = 0;
      for (let i = 0; i < 40; i++) if (S.own[i] === pi && S.lv[i]) cost += S.lv[i] === 5 ? e.repair[1] : S.lv[i] * e.repair[0];
      if (cost) pay(S, pi, -1, cost);
    } else if (e.jail) jail(S, pi);
    else if (e.pardon) { p.x++; S.out++; }
    else if (e.swapRich) {
      const ri = richest(S, pi);
      if (ri >= 0) { const q = S.players[ri], tmp = q.p; q.p = p.p; p.p = tmp; }
    } else if (e.jailRich) {
      const ri = richest(S, pi);
      if (ri >= 0) jail(S, ri);
    }
  }

  function doRoll(S, pi) {
    const p = S.players[pi];
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    S.dice = [a, b]; S.r++; S.card = null;
    const dbl = a === b, sum = a + b;
    if (p.j) {
      if (dbl) {
        p.j = 0; S.again = 0; S.dbl = 0;
        log(S, p.n + ' rolls doubles and escapes the Dungeon.');
        moveSteps(S, pi, sum, sum); after(S); return;
      }
      p.j--;
      if (p.j === 0) {
        log(S, p.n + ' pays 50g and leaves the Dungeon.');
        S.mv = sum;
        if (!pay(S, pi, -1, 50)) return;
        S.mv = 0;
        moveSteps(S, pi, sum, sum); after(S); return;
      }
      log(S, p.n + ' fails to roll doubles (' + a + '+' + b + ').');
      S.again = 0; S.step = 'end'; return;
    }
    log(S, p.n + ' rolls ' + a + ' + ' + b + '.');
    if (dbl) {
      S.dbl++;
      if (S.dbl >= 3) { log(S, p.n + ' rolls three doubles!'); jail(S, pi); after(S); return; }
      S.again = 1;
    } else S.again = 0;
    moveSteps(S, pi, sum, sum);
    after(S);
  }

  function nextTurn(S) {
    let i = S.t;
    do { i = (i + 1) % S.players.length; } while (S.players[i].b);
    S.t = i; S.step = 'roll'; S.dbl = 0; S.again = 0; S.pend = -1; S.debt = null; S.mv = 0;
  }

  function settle(S, pi) {
    const d = S.debt, p = S.players[pi];
    if (!d || p.m < d.amt) return false;
    p.m -= d.amt;
    give(S, d.to, d.amt, d.each, pi);
    S.debt = null; S.step = 'roll';
    if (S.mv) { const m = S.mv; S.mv = 0; moveSteps(S, pi, m, m); }
    after(S);
    return true;
  }

  function goBankrupt(S, pi) {
    const p = S.players[pi], d = S.debt;
    const cr = d && pi === S.t && d.to >= 0 ? d.to : -1;
    log(S, p.n + ' is bankrupt!');
    for (let i = 0; i < 40; i++) {
      if (S.own[i] !== pi) continue;
      if (cr >= 0) S.own[i] = cr; else { S.own[i] = -1; S.mg[i] = 0; }
      S.lv[i] = 0;
    }
    if (cr >= 0 && p.m > 0) S.players[cr].m += p.m;
    S.out -= p.x; p.x = 0; p.m = 0; p.b = 1;
    if (S.trade && (S.trade.f === pi || S.trade.t === pi)) S.trade = null;
    const wasTurn = S.t === pi;
    if (wasTurn) { S.debt = null; S.pend = -1; S.mv = 0; }
    const al = active(S);
    if (al.length <= 1) {
      S.phase = 'over'; S.step = 'over'; S.win = al[0];
      log(S, S.players[al[0]].n + ' claims the crown!');
      return;
    }
    if (wasTurn) nextTurn(S);
  }

  const groupLv = (S, g) => GM[g].map(i => S.lv[i]);
  const STEP_BUILD = ['roll', 'end'];
  const STEP_RAISE = ['roll', 'end', 'buy', 'debt'];

  function canBuild(S, pi, i) {
    const t = T[i];
    if (S.phase !== 'play' || S.t !== pi || !STEP_BUILD.includes(S.step) || t.k !== 'prop') return false;
    if (S.own[i] !== pi || !fullSet(S, t.g, pi)) return false;
    if (GM[t.g].some(j => S.mg[j])) return false;
    if (S.lv[i] >= 5 || S.lv[i] > Math.min(...groupLv(S, t.g))) return false;
    return S.players[pi].m >= t.h;
  }
  function canSell(S, pi, i) {
    const t = T[i];
    if (S.phase !== 'play' || S.t !== pi || !STEP_RAISE.includes(S.step) || t.k !== 'prop') return false;
    return S.own[i] === pi && S.lv[i] > 0 && S.lv[i] >= Math.max(...groupLv(S, t.g));
  }
  function canMort(S, pi, i) {
    const t = T[i];
    if (S.phase !== 'play' || S.t !== pi || !STEP_RAISE.includes(S.step) || !t.p) return false;
    if (S.own[i] !== pi || S.mg[i]) return false;
    return t.k !== 'prop' || GM[t.g].every(j => S.lv[j] === 0);
  }
  const unmortCost = i => Math.ceil(T[i].p * 0.55);
  function canUnmort(S, pi, i) {
    if (S.phase !== 'play' || S.t !== pi || !STEP_BUILD.includes(S.step) || !T[i].p) return false;
    return S.own[i] === pi && !!S.mg[i] && S.players[pi].m >= unmortCost(i);
  }

  function tileTradable(S, i) {
    const t = T[i];
    if (!t.p) return false;
    return t.k !== 'prop' || GM[t.g].every(j => S.lv[j] === 0);
  }

  function tradeOK(S, tr) {
    if (!tr) return false;
    const f = S.players[tr.f], t = S.players[tr.t];
    if (!f || !t || f.b || t.b || tr.f === tr.t) return false;
    if (!Array.isArray(tr.gp) || !Array.isArray(tr.tp)) return false;
    if (tr.gp.length + tr.tp.length === 0 && !tr.gc && !tr.tc) return false;
    if (tr.gp.length > 12 || tr.tp.length > 12) return false;
    if (new Set(tr.gp).size !== tr.gp.length || new Set(tr.tp).size !== tr.tp.length) return false;
    if (!tr.gp.every(i => Number.isInteger(i) && T[i] && S.own[i] === tr.f && tileTradable(S, i))) return false;
    if (!tr.tp.every(i => Number.isInteger(i) && T[i] && S.own[i] === tr.t && tileTradable(S, i))) return false;
    if (!Number.isInteger(tr.gc) || !Number.isInteger(tr.tc) || tr.gc < 0 || tr.tc < 0) return false;
    return tr.gc <= f.m && tr.tc <= t.m;
  }

  function act(S, pi, a) {
    if (!S || !a || typeof a.t !== 'string') return bad('Bad action.');
    if (S.phase !== 'play') return bad('The game is not running.');
    const p = S.players[pi];
    if (!p || p.b) return bad('You are out of the game.');
    const mine = S.t === pi;
    const i = Number.isInteger(a.i) ? a.i : -1;
    switch (a.t) {
      case 'roll':
        if (!mine || S.step !== 'roll') return bad('Not your roll.');
        doRoll(S, pi); return OK;
      case 'buy': {
        if (!mine || S.step !== 'buy') return bad('Nothing to buy.');
        const tl = T[S.pend];
        if (p.m < tl.p) return bad('Not enough gold.');
        p.m -= tl.p; S.own[S.pend] = pi;
        log(S, p.n + ' buys ' + tl.n + ' for ' + tl.p + 'g.');
        S.pend = -1; S.step = 'roll'; after(S); return OK;
      }
      case 'pass':
        if (!mine || S.step !== 'buy') return bad('Nothing to pass on.');
        log(S, p.n + ' passes on ' + T[S.pend].n + '.');
        S.pend = -1; S.step = 'roll'; after(S); return OK;
      case 'end':
        if (!mine || S.step !== 'end') return bad('You cannot end your turn yet.');
        nextTurn(S); return OK;
      case 'jailpay':
        if (!mine || S.step !== 'roll' || !p.j) return bad('You are not in the Dungeon.');
        if (p.m < 50) return bad('You need 50g.');
        p.m -= 50; p.j = 0; log(S, p.n + ' pays 50g to leave the Dungeon.'); return OK;
      case 'jailcard':
        if (!mine || S.step !== 'roll' || !p.j || p.x < 1) return bad('No pardon to use.');
        p.x--; S.out--; p.j = 0; log(S, p.n + ' uses a Royal Pardon.'); return OK;
      case 'pay':
        if (!mine || S.step !== 'debt') return bad('You owe nothing.');
        return settle(S, pi) ? OK : bad('Not enough gold. Mortgage or sell something first.');
      case 'bank':
        goBankrupt(S, pi); return OK;
      case 'build':
        if (i < 0 || !canBuild(S, pi, i)) return bad('You cannot build there.');
        p.m -= T[i].h; S.lv[i]++;
        log(S, p.n + (S.lv[i] === 5 ? ' raises a castle at ' : ' builds a hold at ') + T[i].n + '.'); return OK;
      case 'sell':
        if (i < 0 || !canSell(S, pi, i)) return bad('You cannot sell there.');
        p.m += T[i].h / 2; S.lv[i]--; log(S, p.n + ' sells a building at ' + T[i].n + '.'); return OK;
      case 'mort':
        if (i < 0 || !canMort(S, pi, i)) return bad('You cannot mortgage that.');
        p.m += T[i].p / 2; S.mg[i] = 1; log(S, p.n + ' mortgages ' + T[i].n + '.'); return OK;
      case 'unmort':
        if (i < 0 || !canUnmort(S, pi, i)) return bad('You cannot redeem that.');
        p.m -= unmortCost(i); S.mg[i] = 0; log(S, p.n + ' redeems ' + T[i].n + '.'); return OK;
      case 'tradeOffer': {
        if (S.trade) return bad('A trade is already pending.');
        const tr = {
          f: pi, t: a.to,
          gp: (a.gp || []).map(Number), tp: (a.tp || []).map(Number),
          gc: Math.floor(Number(a.gc) || 0), tc: Math.floor(Number(a.tc) || 0)
        };
        if (!tradeOK(S, tr)) return bad('That trade is not valid.');
        S.trade = tr; log(S, p.n + ' offers ' + S.players[tr.t].n + ' a trade.'); return OK;
      }
      case 'tradeYes': {
        const tr = S.trade;
        if (!tr || tr.t !== pi) return bad('No offer for you.');
        if (!tradeOK(S, tr)) { S.trade = null; return bad('The offer is no longer valid.'); }
        const f = S.players[tr.f], t = S.players[tr.t];
        tr.gp.forEach(x => { S.own[x] = tr.t; });
        tr.tp.forEach(x => { S.own[x] = tr.f; });
        f.m += tr.tc - tr.gc; t.m += tr.gc - tr.tc;
        S.trade = null; log(S, t.n + ' accepts the trade with ' + f.n + '.'); return OK;
      }
      case 'tradeNo': {
        const tr = S.trade;
        if (!tr || (tr.t !== pi && tr.f !== pi)) return bad('No offer.');
        S.trade = null; log(S, 'The trade offer was withdrawn.'); return OK;
      }
    }
    return bad('Unknown action.');
  }

  const netWorth = (S, i) => {
    let w = S.players[i].m;
    for (let k = 0; k < 40; k++) if (S.own[k] === i) w += (T[k].p || 0) / (S.mg[k] ? 2 : 1) + (T[k].h || 0) * S.lv[k];
    return w;
  };

  return { T, G, GM, RM, newGame, act, rentOf, active, netWorth, unmortCost, tileTradable, tradeOK, canBuild, canSell, canMort, canUnmort };
})();
if (typeof module !== 'undefined') module.exports = Engine;
