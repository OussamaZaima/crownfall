const Bot = (function () {
  const E = typeof Engine !== 'undefined' ? Engine : require('./public/engine.js');
  // Returns one action {t,...} for the bot at seat S.t, or null if nothing to do.
  function next(S) {
    if (S.phase !== 'play') return null;
    const pi = S.t, p = S.players[pi];
    if (!p || p.k !== 'bot' || p.b) return null;
    const T = E.T;
    if (S.step === 'roll') {
      if (p.j && p.x > 0) return { t: 'jailcard' };
      for (let i = 0; i < 40; i++) if (E.canUnmort(S, pi, i) && p.m > E.unmortCost(i) + 400) return { t: 'unmort', i };
      for (let i = 0; i < 40; i++) if (E.canBuild(S, pi, i) && p.m > T[i].h + 250) return { t: 'build', i };
      return { t: 'roll' };
    }
    if (S.step === 'buy') {
      return p.m >= T[S.pend].p + 120 ? { t: 'buy' } : { t: 'pass' };
    }
    if (S.step === 'end') {
      for (let i = 0; i < 40; i++) if (E.canBuild(S, pi, i) && p.m > T[i].h + 250) return { t: 'build', i };
      return { t: 'end' };
    }
    if (S.step === 'debt') {
      if (p.m >= S.debt.amt) return { t: 'pay' };
      for (let i = 0; i < 40; i++) if (E.canSell(S, pi, i)) return { t: 'sell', i };
      for (let i = 0; i < 40; i++) if (E.canMort(S, pi, i)) return { t: 'mort', i };
      return { t: 'bank' };
    }
    return null;
  }
  // Bots answer pending trades by declining (keeps the game simple)
  function trade(S) {
    if (S.trade && S.players[S.trade.t] && S.players[S.trade.t].k === 'bot') {
      const tr = S.trade;
      const give = tr.tp.reduce((s, i) => s + E.T[i].p, 0) + tr.tc;
      const get = tr.gp.reduce((s, i) => s + E.T[i].p, 0) + tr.gc;
      return { pi: tr.t, a: { t: get >= give * 1.25 ? 'tradeYes' : 'tradeNo' } };
    }
    return null;
  }
  return { next, trade };
})();
if (typeof module !== 'undefined') module.exports = Bot;
