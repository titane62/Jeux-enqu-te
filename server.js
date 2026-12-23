const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');
const scenarios = require('./scenarios');

/*
 * CONTRAT WEBSOCKET (utilisé par public/grande.html, à ne pas casser)
 *
 * Page -> serveur
 *   { type: 'join', name, token?, resume?, players? }
 *       token  (facultatif) : clé secrète pour retrouver sa place après une coupure
 *       resume (facultatif) : true si le journal est encore affiché dans la page
 *       players (facultatif) : nombre de joueurs attendus, lu pour le premier arrivé.
 *                              Sans ce champ, l'enquête démarre tout de suite.
 *   { type: 'action', action: 'chat' | 'clue' | 'vote' | 'accuse', payload: { text } }
 *       vote et accuse acceptent aussi payload.target : 'suspect:<id>' ou 'player:<id>'
 *       clue accepte aussi payload.target : 'object:<id du lieu>-<id de l'objet>'
 *   { type: 'action', action: 'phase', payload: { command: 'toggle' | 'extend' | 'next' } }  (hôte)
 *   { type: 'action', action: 'lobby', payload: { command: 'start' (hôte) | 'leave' } }
 *
 * Serveur -> page
 *   welcome       { clientId, message }
 *   roster        { room, players: [{ id, name, host?, away? }] }
 *   player_joined { id, name, room }
 *   player_left   { id, name, room }
 *   game_event    { from, fromId, action, payload: { text } }
 *   error         { message }
 *
 * Champs facultatifs de payload, en plus de text (une page peut les ignorer) :
 *   lobby   { size }                             salle d'attente, size joueurs attendus
 *   case    { id, number, title, intro, suspects, locations, total }  nouvelle enquête
 *   clue    { id, text, about }                  indice trouvé (id = '<lieu>-<objet>')
 *   empty   { id, text }                         objet sans intérêt, envoyé au seul joueur
 *   phase   { id, name, running, remainingMs }   phase et chrono
 *   target  { kind: 'suspect' | 'player', id, name } cible d'un vote ou d'une accusation
 *   reset   true                                 égalité, les votes repartent à zéro
 *   outcome { won, culprit, culpritId, explanation }                     fin de l'enquête
 *   silent  true                                 mise à jour à ne pas écrire au journal
 */

const PORT = process.env.PORT || 3000;
const ROOM = 'default';
const NARRATOR = 'Narrateur';
const SEARCH_COOLDOWN_MS = Number(process.env.SEARCH_COOLDOWN_MS || 10000);
const RECONNECT_GRACE_MS = Number(process.env.RECONNECT_GRACE_MS || 120000);
const HEARTBEAT_MS = 30000;
const MAX_LOBBY = 8;
// Durées par défaut des phases. PHASE_SCALE sert à accélérer les tests.
const PHASE_SCALE = Number(process.env.PHASE_SCALE || 1);
const PHASES = [
  { id: 'discussion', name: 'Discussion', minutes: 10 },
  { id: 'deliberation', name: 'Délibération', minutes: 5 },
  { id: 'cloture', name: 'Clôture', minutes: 2 }
];

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 4096 });

// socket -> { id, name, room, token, vote, excluded, nextSearch }
const clients = new Map();
// token -> { meta, missed, timer } : joueurs coupés, dont la place est gardée un moment.
const away = new Map();

// L'enquête en cours. found contient les ids des indices déjà trouvés.
// eliminated contient les tokens des joueurs éliminés, même s'ils sont partis.
const noGame = () => ({ active: false, scenario: null, found: new Set(), eliminated: new Set(), outcome: null, phase: null, lobby: null });
let game = noGame();
let joinCount = 0;
let phaseTimer = null;

app.use(express.static(path.join(__dirname, 'public')));
app.get('/health', (req, res) => {
  res.json({ ok: true, game: 'Jeux-enqu-te' });
});

/* ---------- Envoi des messages ---------- */

function send(socket, obj) {
  if (socket.readyState === 1) socket.send(JSON.stringify(obj));
}

function broadcast(obj) {
  for (const socket of clients.keys()) send(socket, obj);
  if (obj.type === 'roster') return;
  for (const { missed } of away.values()) {
    missed.push(obj);
    if (missed.length > 100) missed.shift();
  }
}

function fail(socket, message) {
  send(socket, { type: 'error', message });
}

function gameEvent(meta, action, payload) {
  return { type: 'game_event', from: meta.name, fromId: meta.id, action, payload };
}

function narration(text, action = 'chat', extra = {}) {
  return gameEvent({ name: NARRATOR, id: 'narrateur' }, action, { text, ...extra });
}

function narrate(text, action, extra) {
  broadcast(narration(text, action, extra));
}

function players() {
  return [...clients.values(), ...[...away.values()].map((a) => a.meta)].filter((m) => m.name);
}

// L'hôte est le plus ancien joueur connecté. S'il est coupé, le suivant le remplace.
function hostOf() {
  const connected = [...clients.values()].filter((m) => m.name);
  return connected.sort((a, b) => a.order - b.order)[0] || null;
}

function rosterMessage() {
  const host = hostOf();
  const awayPlayers = new Set([...away.values()].map((a) => a.meta));
  return {
    type: 'roster',
    room: ROOM,
    players: players()
      .sort((a, b) => a.order - b.order)
      .map((m) => ({ id: m.id, name: m.name, host: m === host, away: awayPlayers.has(m) }))
  };
}

/* ---------- Enquête ---------- */

function allObjects() {
  return game.scenario.locations.flatMap((loc) =>
    loc.objects.map((o) => ({ ...o, id: `${loc.id}-${o.id}`, locationId: loc.id, location: loc.name }))
  );
}

function allClues() {
  return allObjects().filter((o) => o.clue);
}

function cluePayload(c) {
  return { text: `[${c.location}] ${c.clue}`, clue: { id: c.id, text: c.clue, about: c.about || null } };
}

// Présentation de l'affaire : une liste de messages du narrateur.
function briefing() {
  const s = game.scenario;
  const file = {
    id: s.id,
    number: game.number,
    total: allClues().length,
    title: s.title,
    intro: s.intro,
    locations: s.locations.map((l) => ({
      id: l.id,
      name: l.name,
      objects: l.objects.map(({ id, name }) => ({ id: `${l.id}-${id}`, name }))
    })),
    suspects: s.suspects.map(({ id, name, role }) => ({ id, name, role }))
  };
  return [
    narration(`Dossier n° ${game.number}. ${s.title}. ${s.intro}`, 'chat', { case: file }),
    narration(`Suspects : ${s.suspects.map((x) => `${x.name} (${x.role})`).join(', ')}.`),
    narration(`Lieux à fouiller : ${s.locations.map((x) => x.name).join(', ')}.`),
    narration("Fouillez les lieux, comparez les alibis, puis votez. Une fausse accusation t'élimine.")
  ];
}

function startGame() {
  const others = scenarios.filter((s) => s !== game.scenario);
  const pool = others.length ? others : scenarios;
  clearTimeout(phaseTimer);
  game = {
    ...noGame(),
    active: true,
    scenario: pool[crypto.randomInt(pool.length)],
    number: `${new Date().getFullYear()}-${crypto.randomInt(1000, 10000)}`,
    phase: { index: 0, running: false, endsAt: 0, remainingMs: phaseDuration(0) }
  };
  for (const meta of players()) resetPlayer(meta);
  briefing().forEach((msg) => broadcast(msg));
  broadcast(phaseMessage(true));
}

function resetPlayer(meta) {
  meta.vote = null;
  meta.excluded = false;
  meta.accused = null;
  meta.suspicion = null;
  meta.nextSearch = 0;
}

function endGame(won, reason) {
  const s = game.scenario;
  const culprit = s.suspects.find((x) => x.id === s.culprit).name;
  clearTimeout(phaseTimer);
  game.active = false;
  game.phase = null;
  game.outcome = narration(
    `${won ? 'Affaire résolue !' : 'Le coupable vous a échappé.'} ${reason} Coupable : ${culprit}.`,
    'accuse',
    { outcome: { won, culprit, culpritId: s.culprit, explanation: s.explanation } }
  );
  broadcast(game.outcome);
  narrate(s.explanation);
  narrate("L'hôte peut lancer une nouvelle enquête.");
}

// Termine l'enquête si tout le monde a voté, ou s'il ne reste aucun enquêteur en jeu.
// final = true à la fin de la clôture : on compte les votes déjà exprimés.
function resolveVotes(final = false) {
  const all = players();
  if (!game.active || !all.length) return;
  const voters = all.filter((p) => !p.excluded);
  if (!voters.length) {
    endGame(false, 'Tous les enquêteurs se sont trompés.');
    return;
  }
  if (!final && !voters.every((p) => p.vote)) return;

  const counts = new Map();
  for (const p of voters) if (p.vote) counts.set(p.vote, (counts.get(p.vote) || 0) + 1);
  const ranking = [...counts].sort((a, b) => b[1] - a[1]);
  const tie = ranking.length > 1 && ranking[0][1] === ranking[1][1];
  if (final && (tie || !ranking.length)) {
    endGame(false, 'Temps écoulé, et aucun suspect en tête des votes.');
    return;
  }
  if (tie) {
    for (const p of voters) p.vote = null;
    narrate('Égalité ! Discutez encore, puis votez à nouveau.', 'vote', { reset: true });
    return;
  }
  const chosen = game.scenario.suspects.find((s) => s.id === ranking[0][0]);
  endGame(chosen.id === game.scenario.culprit, `Le groupe a désigné ${chosen.name}.`);
}

/* ---------- Phases et chrono ---------- */

function phaseDuration(index) {
  return PHASES[index].minutes * 60000 * PHASE_SCALE;
}

function remainingMs() {
  const p = game.phase;
  return p.running ? Math.max(0, p.endsAt - Date.now()) : p.remainingMs;
}

function phaseMessage(silent = false, text = '') {
  const { id, name } = PHASES[game.phase.index];
  const phase = { id, name, running: game.phase.running, remainingMs: remainingMs() };
  return narration(text || `Phase : ${name}`, 'chat', silent ? { phase, silent } : { phase });
}

function setPhase(index, running, ms) {
  clearTimeout(phaseTimer);
  game.phase = { index, running, endsAt: Date.now() + ms, remainingMs: ms };
  if (running) phaseTimer = setTimeout(nextPhase, ms);
}

function nextPhase() {
  const index = game.phase.index + 1;
  if (index >= PHASES.length) return resolveVotes(true);
  setPhase(index, true, phaseDuration(index));
  broadcast(phaseMessage(false, `Phase suivante : ${PHASES[index].name}.`));
}

// Commandes du chrono, réservées à l'hôte.
function phase(socket, meta, text, payload) {
  if (hostOf() !== meta) return fail(socket, "Seul l'hôte peut piloter le chrono.");
  if (!game.active) return fail(socket, "Aucune enquête en cours.");
  const { index, running } = game.phase;
  if (payload.command === 'toggle') {
    setPhase(index, !running, remainingMs());
    broadcast(phaseMessage(false, running ? 'Chrono en pause.' : `Chrono lancé : ${PHASES[index].name}.`));
  } else if (payload.command === 'extend') {
    setPhase(index, running, Math.min(remainingMs() + 60000, 3600000));
    broadcast(phaseMessage(false, 'Une minute de plus.'));
  } else if (payload.command === 'next') {
    nextPhase();
  } else {
    fail(socket, 'Commande de chrono inconnue.');
  }
}

// "Léa", "lea" et "LÉA FONTAINE" doivent être reconnus de la même façon.
function normalize(text) {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function findLocation(text) {
  const wanted = normalize(text);
  return game.scenario.locations.find((l) => [l.id, normalize(l.name)].includes(wanted));
}

function findSuspect(text) {
  const words = normalize(text).split(/[^a-z0-9]+/);
  const matches = game.scenario.suspects.filter((s) =>
    normalize(s.name).split(' ').some((part) => part.length > 2 && words.includes(part))
  );
  return matches.length === 1 ? matches[0] : null;
}

function suspectTarget(id) {
  return { kind: 'suspect', id, name: game.scenario.suspects.find((s) => s.id === id).name };
}

/* ---------- Boutons de la page ---------- */

// L'objet touché dans une pièce : un indice, ou rien d'intéressant.
function inspect(socket, meta, id) {
  if (!game.active) return fail(socket, 'Aucune enquête en cours.');
  const object = allObjects().find((o) => o.id === id);
  if (!object) return fail(socket, 'Objet inconnu.');
  if (!object.clue) {
    send(socket, narration(object.empty, 'chat', { empty: { id, text: object.empty }, silent: true }));
  } else if (game.found.has(id)) {
    const { text, ...extra } = cluePayload(object);
    send(socket, narration(text, 'clue', { ...extra, silent: true }));
  } else {
    revealClue(meta, object);
  }
}

function revealClue(meta, object) {
  game.found.add(object.id);
  broadcast(gameEvent(meta, 'clue', cluePayload(object)));
  if (game.found.size === allClues().length) narrate('Tous les indices sont trouvés. À vous de voter !');
}

function clue(socket, meta, text, payload) {
  if (game.lobby) return fail(socket, "L'enquête n'a pas encore commencé.");
  if (typeof payload.target === 'string' && payload.target.startsWith('object:')) {
    return inspect(socket, meta, payload.target.slice(7));
  }
  if (!game.active) return startGame();

  // La page envoie "CLUE" quand le champ est vide.
  const empty = !text || text === 'CLUE';
  const location = empty ? null : findLocation(text);
  if (!empty && !location) {
    // Texte libre : c'est une note du joueur, diffusée telle quelle.
    broadcast(gameEvent(meta, 'clue', { text }));
    return;
  }

  const wait = Math.ceil((meta.nextSearch - Date.now()) / 1000);
  if (wait > 0) return fail(socket, `Attends encore ${wait} s avant de fouiller.`);

  const remaining = allClues().filter((c) => !game.found.has(c.id));
  if (!remaining.length) return fail(socket, 'Tous les indices sont trouvés. Il faut voter !');
  const available = location ? remaining.filter((c) => c.locationId === location.id) : remaining;
  if (!available.length) return fail(socket, `Il n'y a plus rien à trouver ici : ${location.name}.`);

  const found = available[crypto.randomInt(available.length)];
  meta.nextSearch = Date.now() + SEARCH_COOLDOWN_MS;
  revealClue(meta, found);
}

// Cible choisie dans la liste ('suspect:lea', 'player:1a2b3c4d') ou nom écrit en texte libre.
function pickTarget(socket, meta, text, target) {
  if (!game.active) {
    fail(socket, 'Aucune enquête en cours.');
    return null;
  }
  const [kind, id] = typeof target === 'string' ? target.split(':') : [];
  if (kind === 'player') {
    const player = players().find((p) => p.id === id && p !== meta);
    if (!player) fail(socket, "Ce joueur n'est plus dans la salle.");
    return player ? { kind, id, name: player.name } : null;
  }
  if (meta.excluded) {
    fail(socket, 'Tu es éliminé : tu peux encore chercher des indices et discuter.');
    return null;
  }
  const suspect = kind === 'suspect' ? game.scenario.suspects.find((s) => s.id === id) : findSuspect(text);
  if (!suspect) {
    const names = game.scenario.suspects.map((s) => s.name).join(', ');
    fail(socket, `Choisis un seul suspect : ${names}.`);
    return null;
  }
  return { kind: 'suspect', name: suspect.name, id: suspect.id };
}

function targetEvent(meta, action, { kind, id, name }) {
  const text = kind === 'player' ? `Soupçonne ${name}` : action === 'vote' ? `Vote contre ${name}` : `Accuse ${name} !`;
  return gameEvent(meta, action, { text, target: { kind, id, name } });
}

// Viser un autre joueur est un soupçon affiché à tous, sans effet sur le verdict.
function suspectPlayer(meta, action, target) {
  meta.suspicion = target;
  broadcast(targetEvent(meta, action, target));
}

function vote(socket, meta, text, payload) {
  const target = pickTarget(socket, meta, text, payload.target);
  if (!target) return;
  if (target.kind === 'player') return suspectPlayer(meta, 'vote', target);
  meta.vote = target.id;
  broadcast(targetEvent(meta, 'vote', target));
  resolveVotes();
}

function accuse(socket, meta, text, payload) {
  const target = pickTarget(socket, meta, text, payload.target);
  if (!target) return;
  if (target.kind === 'player') return suspectPlayer(meta, 'accuse', target);
  broadcast(targetEvent(meta, 'accuse', target));
  if (target.id === game.scenario.culprit) {
    endGame(true, `${meta.name} a démasqué le coupable.`);
    return;
  }
  meta.excluded = true;
  meta.accused = target.id;
  if (meta.token) game.eliminated.add(meta.token);
  meta.vote = null;
  narrate(`C'est faux. ${meta.name} ne peut plus voter ni accuser.`, 'accuse');
  resolveVotes();
}

/* ---------- Salle d'attente ---------- */

function lobbyMessage() {
  return narration("En attente des autres joueurs.", 'chat', { lobby: game.lobby, silent: true });
}

// Lance l'enquête dès que le nombre de joueurs prévu est atteint.
function checkLobby() {
  if (players().length >= game.lobby.size) startGame();
  else broadcast(lobbyMessage());
}

function lobby(socket, meta, text, payload) {
  if (payload.command === 'leave') {
    clients.delete(socket);
    leave(meta);
    socket.close();
  } else if (payload.command === 'start') {
    if (hostOf() !== meta) return fail(socket, "Seul l'hôte peut lancer l'enquête.");
    if (game.active) return fail(socket, 'Une enquête est déjà en cours.');
    startGame();
  } else {
    fail(socket, 'Commande inconnue.');
  }
}

const gameActions = { clue, vote, accuse, phase, lobby };

/* ---------- Messages reçus ---------- */

// La page se croit inscrite dès l'envoi de "join" : on ne refuse donc pas un
// pseudo déjà pris, on le numérote ("Alice (2)").
function uniqueName(name, meta) {
  const taken = new Set(players().filter((p) => p !== meta).map((p) => normalize(p.name)));
  taken.add(normalize(NARRATOR));
  let result = name;
  for (let n = 2; taken.has(normalize(result)); n++) result = `${name} (${n})`;
  return result;
}

function join(socket, meta, data) {
  const cleanName = String(data.name || '').trim().slice(0, 24);
  if (!cleanName) return fail(socket, 'Pseudo requis.');

  const token = typeof data.token === 'string' && data.token.length >= 16 ? data.token.slice(0, 64) : null;
  if (!meta.name && token && resume(socket, token, data.resume === true)) return;

  const isNew = !meta.name;
  if (isNew) {
    meta.token = token;
    meta.order = ++joinCount;
    meta.excluded = game.active && game.eliminated.has(token);
  }
  meta.name = uniqueName(cleanName, meta);
  if (isNew) broadcast({ type: 'player_joined', id: meta.id, name: meta.name, room: meta.room });
  broadcast(rosterMessage());
  if (!isNew) return;

  if (game.scenario) return sendCaseFile(socket);
  if (!game.lobby) {
    const size = Math.trunc(Number(data.players));
    if (!(size >= 1)) return startGame();
    game.lobby = { size: Math.min(size, MAX_LOBBY) };
  }
  checkLobby();
}

// Rend sa place à un joueur coupé. Renvoie false si le token est inconnu.
function resume(socket, token, logKept) {
  const entry = away.get(token);
  let meta = entry && entry.meta;
  if (entry) {
    clearTimeout(entry.timer);
    away.delete(token);
  } else {
    // L'ancienne connexion semble encore ouverte : la nouvelle la remplace.
    const old = [...clients].find(([, m]) => m.token === token);
    if (!old) return false;
    meta = old[1];
    clients.delete(old[0]);
    old[0].close(4001, 'Session ouverte ailleurs');
  }
  clients.set(socket, meta);
  // Rappelle au joueur son ID d'origine, celui utilisé dans le roster.
  send(socket, { type: 'welcome', clientId: meta.id, message: 'Place retrouvée' });
  if (logKept && entry) entry.missed.forEach((msg) => send(socket, msg));
  else if (!logKept) sendCaseFile(socket);
  if (game.active) send(socket, phaseMessage(true));
  if (game.lobby) send(socket, lobbyMessage());
  broadcast(rosterMessage());
  return true;
}

// Résume le dossier à un seul joueur (arrivée en cours de partie, page rechargée).
function sendCaseFile(socket) {
  if (!game.scenario) return;
  briefing().forEach((msg) => send(socket, msg));
  for (const c of allClues()) {
    if (!game.found.has(c.id)) continue;
    const { text, ...extra } = cluePayload(c);
    send(socket, narration(text, 'clue', extra));
  }
  for (const p of players()) {
    if (p.vote) send(socket, targetEvent(p, 'vote', suspectTarget(p.vote)));
    if (p.accused) send(socket, targetEvent(p, 'accuse', suspectTarget(p.accused)));
    if (p.suspicion) send(socket, targetEvent(p, 'vote', p.suspicion));
  }
  if (game.active) {
    send(socket, phaseMessage(true));
  } else {
    send(socket, game.outcome);
    send(socket, narration("L'hôte peut lancer une nouvelle enquête."));
  }
}

function action(socket, meta, data) {
  if (!meta.name) return fail(socket, "Rejoins la partie avant d'agir.");

  const name = String(data.action || 'chat').slice(0, 20);
  const payload = data.payload && typeof data.payload === 'object' ? data.payload : {};
  const text = typeof payload.text === 'string' ? payload.text.trim().slice(0, 300) : '';

  if (Object.hasOwn(gameActions, name)) gameActions[name](socket, meta, text, payload);
  else broadcast(gameEvent(meta, name, text ? { ...payload, text } : payload));
}

function leave(meta) {
  broadcast({ type: 'player_left', id: meta.id, name: meta.name, room: meta.room });
  broadcast(rosterMessage());
  if (game.lobby && players().length) broadcast(lobbyMessage());
  else if (players().length) resolveVotes();
  else {
    clearTimeout(phaseTimer);
    game = noGame();
  }
}

/* ---------- Connexions ---------- */

wss.on('connection', (socket) => {
  const meta = { id: crypto.randomUUID().slice(0, 8), name: null, room: ROOM, token: null };
  resetPlayer(meta);
  clients.set(socket, meta);
  socket.isAlive = true;
  let windowStart = Date.now();
  let count = 0;

  send(socket, { type: 'welcome', clientId: meta.id, message: 'Connexion temps réel active' });
  send(socket, rosterMessage());

  socket.on('pong', () => { socket.isAlive = true; });
  // Sans cet écouteur, une trame invalide ferait planter tout le serveur.
  socket.on('error', (err) => console.error('Erreur WebSocket :', err.message));

  socket.on('message', (raw) => {
    const meta = clients.get(socket);
    if (!meta) return;

    // Anti-spam : 15 messages maximum toutes les 5 secondes.
    if (Date.now() - windowStart > 5000) {
      windowStart = Date.now();
      count = 0;
    }
    if (++count > 15) {
      if (count === 16) fail(socket, 'Trop de messages, ralentis un peu.');
      return;
    }

    let data;
    try {
      data = JSON.parse(raw.toString());
    } catch {
      return fail(socket, 'JSON invalide.');
    }
    if (!data || typeof data !== 'object') return fail(socket, 'Message invalide.');

    if (data.type === 'join') join(socket, meta, data);
    else if (data.type === 'action') action(socket, meta, data);
  });

  socket.on('close', () => {
    const meta = clients.get(socket);
    clients.delete(socket);
    if (!meta || !meta.name) return;
    if (!meta.token) return leave(meta);
    const timer = setTimeout(() => {
      away.delete(meta.token);
      leave(meta);
    }, RECONNECT_GRACE_MS);
    away.set(meta.token, { meta, missed: [], timer });
    broadcast(rosterMessage());
  });
});

// Garde les connexions ouvertes et repère celles qui sont mortes.
const heartbeat = setInterval(() => {
  for (const socket of wss.clients) {
    if (!socket.isAlive) {
      socket.terminate();
      continue;
    }
    socket.isAlive = false;
    socket.ping();
  }
}, HEARTBEAT_MS);
wss.on('close', () => clearInterval(heartbeat));

server.listen(PORT, () => {
  console.log(`Serveur en écoute sur le port ${PORT}`);
});
