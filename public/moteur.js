// Règles et déductions du jeu « Minuit au manoir ». Aucun affichage ici.
"use strict";

const CARDS = {
  who: ["helene", "ines", "lea", "paul", "victor", "marc"],
  what: ["poison", "parapluie", "statuette", "poele", "marteau", "foulard"],
  where: ["bibliotheque", "salon", "bureau", "cuisine", "hall", "jardin", "scene", "loges"]
};
const KINDS = Object.keys(CARDS);
const ALL = KINDS.flatMap((k) => CARDS[k]);
const kindOf = (card) => KINDS.find((k) => CARDS[k].includes(card));

// Plan du manoir, 3 x 3. "escalier" est le départ : on le traverse sans s'y arrêter.
const PLAN = ["bibliotheque", "salon", "bureau", "cuisine", "escalier", "hall", "jardin", "scene", "loges"];
// Passages secrets : les pièces d'angle opposées communiquent.
const SECRETS = [["bibliotheque", "loges"], ["bureau", "jardin"]];
function byDoors(a, b) {
  const i = PLAN.indexOf(a), j = PLAN.indexOf(b);
  return Math.abs((i % 3) - (j % 3)) + Math.abs(Math.floor(i / 3) - Math.floor(j / 3));
}
// Le passage à emprunter s'il est plus court que les portes, sinon null.
function shortcut(a, b) {
  let best = null, length = byDoors(a, b);
  for (const [x, y] of [...SECRETS, ...SECRETS.map(([x, y]) => [y, x])]) {
    const d = byDoors(a, x) + 1 + byDoors(y, b);
    if (d < length) { best = [x, y]; length = d; }
  }
  return best;
}
function distance(a, b) {
  const s = shortcut(a, b);
  return s ? byDoors(a, s[0]) + 1 + byDoors(s[1], b) : byDoors(a, b);
}
const reachable = (from, steps, closed) => CARDS.where.filter((r) => r !== from && r !== closed && distance(from, r) <= steps);

const rnd = (n) => Math.floor(Math.random() * n);
const pick = (list) => list[rnd(list.length)];
function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = rnd(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- Partie ---------- */

// people = [{ name, bot }], level = "facile" ou "normal"
function newGame(people, level) {
  const solution = Object.fromEntries(KINDS.map((k) => [k, pick(CARDS[k])]));
  const deck = shuffle(ALL.filter((c) => !Object.values(solution).includes(c)));
  const hands = people.map(() => []);
  const first = rnd(people.length); // la carte en trop ne va pas toujours au même joueur
  deck.forEach((c, i) => hands[(i + first) % people.length].push(c));
  const game = {
    solution, level, turn: 0, round: 1, log: [], over: false,
    players: people.map((p, i) => ({ ...p, hand: hands[i], room: "escalier", out: false, seen: {}, notes: {}, facts: [] }))
  };
  return game;
}

// Dans l'ordre de jeu, le premier qui possède une des trois cartes doit en montrer une.
function askOrder(game, asker, guess) {
  const cards = Object.values(guess);
  const passed = [];
  for (let n = 1; n < game.players.length; n++) {
    const i = (asker + n) % game.players.length;
    const match = game.players[i].hand.filter((c) => cards.includes(c));
    if (match.length) return { passed, shower: i, match };
    passed.push(i);
  }
  return { passed, shower: null, match: [] };
}

// Chacun retient ce qu'il a le droit de savoir : la carte n'est connue que du demandeur.
function record(game, asker, guess, passed, shower, card) {
  const cards = Object.values(guess);
  game.players.forEach((p, i) => {
    p.facts.push({ passed, shower, cards, card: i === asker || i === shower ? card : null });
    if (i === asker && card) p.seen[card] = shower;
  });
}

// Un indice connu de tous dès le départ (scénarios) : la carte d'un joueur est posée face visible.
function reveal(game, kind, count, keepFrom) {
  const shown = [];
  for (const c of shuffle(CARDS[kind])) {
    const owner = game.players.findIndex((p) => p.hand.includes(c));
    if (owner < 0 || owner === keepFrom || shown.length >= count) continue;
    game.players.forEach((p, i) => { if (i !== owner) p.seen[c] = owner; });
    shown.push({ card: c, owner });
  }
  return shown;
}

/* ---------- Déduction ---------- */

// owner[carte][joueur] : 1 il l'a, -1 il ne l'a pas, 0 inconnu.
// full = false : on ne tient compte que des cartes vues (adversaires faciles, carnet simple).
function deduce(game, me, full) {
  const n = game.players.length;
  const owner = Object.fromEntries(ALL.map((c) => [c, Array(n).fill(0)]));
  const mine = game.players[me].hand;
  let changed = true;
  const set = (c, i, v) => {
    if (owner[c][i]) return;
    owner[c][i] = v;
    changed = true;
    if (v === 1) for (let j = 0; j < n; j++) if (j !== i) set(c, j, -1);
  };
  for (const c of ALL) set(c, me, mine.includes(c) ? 1 : -1);
  for (const [c, i] of Object.entries(game.players[me].seen)) set(c, i, 1);

  if (full) {
    const facts = game.players[me].facts;
    for (const f of facts) for (const i of f.passed) for (const c of f.cards) set(c, i, -1);
    while (changed) {
      changed = false;
      for (const f of facts) {
        if (f.shower === null) continue;
        const possible = f.cards.filter((c) => owner[c][f.shower] !== -1);
        if (possible.length === 1) set(possible[0], f.shower, 1);
      }
      for (let i = 0; i < n; i++) {
        const size = game.players[i].hand.length; // public : on voit combien de cartes chacun tient
        const yes = ALL.filter((c) => owner[c][i] === 1);
        const maybe = ALL.filter((c) => owner[c][i] === 0);
        if (yes.length === size) maybe.forEach((c) => set(c, i, -1));
        else if (yes.length + maybe.length === size) maybe.forEach((c) => set(c, i, 1));
      }
      for (const k of KINDS) {
        const free = CARDS[k].filter((c) => !owner[c].includes(1));
        if (free.length === 1) for (let i = 0; i < n; i++) set(free[0], i, -1);
      }
    }
  }

  const candidates = {};
  for (const k of KINDS) {
    const free = CARDS[k].filter((c) => !owner[c].includes(1));
    const sure = free.filter((c) => owner[c].every((v) => v === -1));
    candidates[k] = sure.length ? sure : free;
  }
  return { owner, candidates };
}

/* ---------- Adversaires ---------- */

const botView = (game, me) => deduce(game, me, game.level !== "facile");

function botAccusation(game, me) {
  const { candidates } = botView(game, me);
  const left = KINDS.reduce((n, k) => n * candidates[k].length, 1);
  // Un impulsif tente parfois sa chance quand il hésite entre deux solutions.
  if (left === 2 && game.players[me].trait === "impulsif" && Math.random() < 0.3) return Object.fromEntries(KINDS.map((k) => [k, pick(candidates[k])]));
  if (left > 1) return null;
  return Object.fromEntries(KINDS.map((k) => [k, candidates[k][0]]));
}

function botRoom(game, me, steps, closed) {
  const { candidates } = botView(game, me);
  const from = game.players[me].room;
  const options = reachable(from, steps, closed);
  const wanted = candidates.where.length > 1 ? candidates.where : [...game.players[me].hand.filter((c) => kindOf(c) === "where"), ...candidates.where];
  const good = options.filter((r) => wanted.includes(r));
  if (good.length) return pick(good);
  const goals = wanted.filter((r) => r !== from);
  if (!goals.length) return pick(options);
  const near = (r) => Math.min(...goals.map((g) => distance(r, g)));
  const best = Math.min(...options.map(near));
  return pick(options.filter((r) => near(r) === best));
}

function botGuess(game, me) {
  const { candidates } = botView(game, me);
  const hand = game.players[me].hand;
  const bluff = game.players[me].trait === "bluffeur" && Math.random() < 0.35;
  const choose = (k) => {
    const own = hand.filter((c) => kindOf(c) === k);
    if (bluff && k === "who" && own.length) return pick(own); // il glisse une de ses cartes pour brouiller les pistes
    if (candidates[k].length > 1) return pick(candidates[k]);
    return own.length ? pick(own) : candidates[k][0];
  };
  return { who: choose("who"), what: choose("what"), where: game.players[me].room };
}

// Montrer de préférence une carte que ce joueur a déjà vue. Un bavard ne fait pas attention.
function botShow(game, asker, match, trait) {
  if (trait === "bavard") return pick(match);
  const known = match.filter((c) => c in game.players[asker].seen);
  return pick(known.length ? known : match);
}
const isRight = (game, guess) => KINDS.every((k) => guess[k] === game.solution[k]);
