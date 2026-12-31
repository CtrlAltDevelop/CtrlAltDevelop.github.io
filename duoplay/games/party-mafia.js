// Mafia with no narrator: at night the phone goes round, and everyone taps a name so that nobody stands out.
import { button, choice, line, main, pickOne, playerButtons, shuffle, who } from './party-kit.js';

export const mafiaCount = (players, wanted) => Math.min(wanted || Math.max(1, Math.round(players / 4)), Math.ceil(players / 2) - 1);

const isMafia = (s, i) => s.roles[i] === 'mafia';
const living = (s) => s.players.map((_, i) => i).filter((i) => s.alive[i]);
const mayPick = (s, target) => {
  if (!s.alive[target]) return false;
  if (s.roles[s.at] === 'mafia') return !isMafia(s, target);
  return s.roles[s.at] === 'doctor' || target !== s.at;
};
const kill = (s, i) => (i === null ? s.alive : s.alive.with(i, false));

// The side that has won, or null while the match goes on.
export function winner(s) {
  const mafia = living(s).filter((i) => isMafia(s, i)).length;
  if (!mafia) return 'town';
  return mafia * 2 >= living(s).length ? 'mafia' : null;
}
const settle = (s, phase) => {
  const won = winner(s);
  return won ? { ...s, won, phase: 'over' } : { ...s, phase };
};

// Most votes of the living mafia; a tie is drawn by lot. The doctor's choice survives.
export function nightVictim(s, random) {
  const votes = living(s).filter((i) => isMafia(s, i)).map((i) => s.picks[i]);
  const count = (target) => votes.filter((v) => v === target).length;
  const most = Math.max(...votes.map(count));
  const target = pickOne([...new Set(votes)].filter((v) => count(v) === most), random);
  const doctor = living(s).find((i) => s.roles[i] === 'doctor');
  return doctor !== undefined && s.picks[doctor] === target ? null : target;
}

const night = (s) => ({ ...s, picks: {}, at: living(s)[0], phase: 'nightPass' });

export const mafia = {
  min: 6,
  cards: 0,
  options: [choice('mafia', 'partyMafiaCount', [[0, 'partyAuto'], 1, 2, 3, 4]), choice('minutes', 'partyMinutes', [3, 5, 8])],
  start(s, { random }) {
    const n = s.players.length;
    const count = mafiaCount(n, s.opts.mafia);
    const roles = shuffle(Array.from({ length: n }, (_, i) => (i < count ? 'mafia' : ['doctor', 'detective'][i - count] ?? 'citizen')), random);
    return { ...s, scores: [], roles, alive: Array(n).fill(true), at: 0, won: null, phase: 'pass' };
  },
  acts: {
    pass: { show: (s) => ({ ...s, phase: 'see' }) },
    see: { hide: (s) => (s.at + 1 < s.players.length ? { ...s, at: s.at + 1, phase: 'pass' } : { ...s, phase: 'dusk' }) },
    dusk: { go: night },
    nightPass: { show: (s) => ({ ...s, phase: 'pick' }) },
    pick: { pick: (s, i) => (mayPick(s, i) ? { ...s, picks: { ...s.picks, [s.at]: i }, phase: 'noted' } : s) },
    noted: {
      hide(s) {
        const next = living(s).find((i) => i > s.at);
        return next === undefined ? { ...s, phase: 'dawn' } : { ...s, at: next, phase: 'nightPass' };
      },
    },
    dawn: {
      go(s, _, { random }) {
        const victim = nightVictim(s, random);
        return settle({ ...s, victim, alive: kill(s, victim) }, 'news');
      },
    },
    news: { go: (s, _, { now }) => ({ ...s, phase: 'day', until: now + s.opts.minutes * 60000 }) },
    day: { vote: (s) => ({ ...s, phase: 'vote' }), time: (s) => ({ ...s, phase: 'vote' }) },
    vote: {
      pick: (s, i) => (s.alive[i] ? settle({ ...s, out: i, alive: kill(s, i) }, 'verdict') : s),
      nobody: (s) => ({ ...s, out: null, phase: 'verdict' }),
    },
    verdict: { go: night },
  },
  views: {
    pass: (s) => ({ lines: [line('big', 'partyGive', { name: who(s, s.at) }), line('text', 'partyOnlyYou')], buttons: [main('partyShowRole', 'show')] }),
    see(s) {
      const mates = s.players.map((_, i) => i).filter((i) => i !== s.at && isMafia(s, i));
      return {
        lines: [
          line('word', `partyRole_${s.roles[s.at]}`), line('text', `partyRoleNote_${s.roles[s.at]}`),
          ...(isMafia(s, s.at) ? mates.map((i) => line('text', 'partyMate', { name: who(s, i) })) : []),
        ],
        buttons: [main('partyHide', 'hide')],
      };
    },
    dusk: () => ({ lines: [line('word', 'partyNight'), line('text', 'partyNightNote')], buttons: [main('partyStart', 'go')] }),
    nightPass: (s) => ({ lines: [line('text', 'partyNight'), line('big', 'partyGive', { name: who(s, s.at) }), line('text', 'partyOnlyYou')], buttons: [main('partyShow', 'show')] }),
    pick: (s) => ({
      lines: [
        line('big', `partyPick_${s.roles[s.at]}`),
        ...(isMafia(s, s.at) ? Object.entries(s.picks).filter(([i]) => isMafia(s, Number(i)))
          .map(([i, target]) => line('text', 'partyMatePick', { name: who(s, Number(i)), target: who(s, target) })) : []),
      ],
      buttons: playerButtons(s, 'pick', (i) => mayPick(s, i)),
    }),
    noted: (s) => ({
      lines: [s.roles[s.at] === 'detective'
        ? line('big', isMafia(s, s.picks[s.at]) ? 'partyIsMafia' : 'partyNotMafia', { name: who(s, s.picks[s.at]) })
        : line('big', 'partyNoted')],
      buttons: [main('partyHide', 'hide')],
    }),
    dawn: () => ({ lines: [line('word', 'partyDawn'), line('text', 'partyDawnNote')], buttons: [main('partyWake', 'go')] }),
    news: (s) => ({
      lines: [s.victim === null ? line('big', 'partyNoVictim') : line('big', 'partyVictim', { name: who(s, s.victim) }), line('text', 'partyNewsNote')],
      buttons: [main('partyStartDay', 'go')],
    }),
    day: (s) => ({ clock: { until: s.until }, lines: [line('big', 'partyDay')], buttons: [main('partyVote', 'vote')] }),
    vote: (s) => ({ lines: [line('big', 'partyMafiaVote')], buttons: [...playerButtons(s, 'pick', (i) => s.alive[i]), button('partyNobody', 'nobody')] }),
    verdict: (s) => ({
      lines: s.out === null ? [line('big', 'partyNobodyOut')]
        : [line('big', 'partyOut', { name: who(s, s.out) }), line('text', isMafia(s, s.out) ? 'partyWasMafia' : 'partyWasTown')],
      buttons: [main('partyNightFalls', 'go')],
    }),
  },
  ending: (s) => [
    line('word', s.won === 'town' ? 'partyTownWins' : 'partyMafiaWins'),
    ...s.players.map((_, i) => line('text', 'partyRoleWas', { name: who(s, i), role: [`partyRole_${s.roles[i]}`] })),
  ],
};
