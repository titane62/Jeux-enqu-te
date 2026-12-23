const path = require('path');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');
const scenarios = require('./scenarios');

/*
 * CONTRAT WEBSOCKET (utilisé par public/index.html, à ne pas casser)
 *
 * Page -> serveur
 *   { type: 'join', name, token?, resume? }
 *       token  (facultatif) : clé secrète pour retrouver sa place après une coupure
 *       resume (facultatif) : true si le journal est encore affiché dans la page
 *   { type: 'action', action: 'chat' | 'clue' | 'vote' | 'accuse', payload: { text } }
 *
 * Serveur -> page
 *   welcome       { clientId, message }
 *   roster        { room, players: [{ id, name }] }
 *   player_joined { id, name, room }
 *   player_left   { id, name, room }
 *   game_event    { from, fromId, action, payload: { text } }
 *   error         { message }
 */

const PORT = process.env.PORT || 3000;
const ROOM = 'default';
const NARRATOR = 'Narrateur';
const SEARCH_COOLDOWN_MS = Number(process.env.SEARCH_COOLDOWN_MS || 10000);
const RECONNECT_GRACE_MS = Number(process.env.RECONNECT_GRACE_MS || 120000);
const HEARTBEAT_MS = 30000;

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, maxPayload: 4096 });

// socket -> { id, name, room, token, vote, excluded, nextSearch }
const clients = new Map();
// token -> { meta, missed, timer } : joueurs coupés, dont la place est gardée un moment.
const away = new Map();

// L'enquête en cours. found contient les ids des indices déjà trouvés.
// eliminated contient les tokens des joueurs éliminés, même s'ils sont partis.
const noGame = () => ({ active: false, scenario: null, found: new Set(), eliminated: new Set() });
let game = noGame();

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

function narration(text, action = 'chat') {
  return gameEvent({ name: NARRATOR, id: 'narrateur' }, action, { text });
}

function narrate(text, action) {
  broadcast(narration(text, action));
}

function players() {
  return [...clients.values(), ...[...away.values()].map((a) => a.meta)].filter((m) => m.name);
}

function rosterMessage() {
  return { type: 'roster', room: ROOM, players: players().map(({ id, name }) => ({ id, name })) };
}

/* ---------- Enquête ---------- */

function allClues() {
  return game.scenario.locations.flatMap((loc) =>
    loc.clues.map((text, i) => ({ id: `${loc.id}-${i}`, locationId: loc.id, location: loc.name, text }))
  );
}

function briefing() {
  const s = game.scenario;
  return [
    `${s.title}. ${s.intro}`,
    `Suspects : ${s.suspects.map((x) => `${x.name} (${x.role})`).join(', ')}.`,
    `Lieux à fouiller : ${s.locations.map((x) => x.name).join(', ')}.`,
    "Indice : fouille un lieu (écris son nom, ou laisse vide pour un lieu au hasard). Vote et Accusation : écris d'abord le nom d'un suspect. Une fausse accusation t'élimine."
  ];
}

function startGame() {
  const others = scenarios.filter((s) => s !== game.scenario);
  const pool = others.length ? others : scenarios;
  game = { active: true, scenario: pool[crypto.randomInt(pool.length)], found: new Set(), eliminated: new Set() };
  for (const meta of players()) resetPlayer(meta);
  briefing().forEach((line) => narrate(line));
}

function resetPlayer(meta) {
  meta.vote = null;
  meta.excluded = false;
  meta.accused = null;
  meta.nextSearch = 0;
}

function endGame(won, reason) {
  const s = game.scenario;
  const culprit = s.suspects.find((x) => x.id === s.culprit).name;
  game.active = false;
  narrate(`${won ? 'Affaire résolue !' : 'Le coupable vous a échappé.'} ${reason} Coupable : ${culprit}.`, 'accuse');
  narrate(s.explanation);
  narrate('Appuyez sur Indice pour lancer une nouvelle enquête.');
}

// Termine l'enquête si tout le monde a voté, ou s'il ne reste aucun enquêteur en jeu.
function resolveVotes() {
  const all = players();
  if (!game.active || !all.length) return;
  const voters = all.filter((p) => !p.excluded);
  if (!voters.length) {
    endGame(false, 'Tous les enquêteurs se sont trompés.');
    return;
  }
  if (!voters.every((p) => p.vote)) return;

  const counts = new Map();
  for (const p of voters) counts.set(p.vote, (counts.get(p.vote) || 0) + 1);
  const ranking = [...counts].sort((a, b) => b[1] - a[1]);
  if (ranking.length > 1 && ranking[0][1] === ranking[1][1]) {
    for (const p of voters) p.vote = null;
    narrate('Égalité ! Discutez encore, puis votez à nouveau.', 'vote');
    return;
  }
  const chosen = game.scenario.suspects.find((s) => s.id === ranking[0][0]);
  endGame(chosen.id === game.scenario.culprit, `Le groupe a désigné ${chosen.name}.`);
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

function suspectName(id) {
  const suspect = game.scenario.suspects.find((s) => s.id === id);
  return suspect ? suspect.name : '';
}

/* ---------- Boutons de la page ---------- */

function clue(socket, meta, text) {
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
  game.found.add(found.id);
  meta.nextSearch = Date.now() + SEARCH_COOLDOWN_MS;
  broadcast(gameEvent(meta, 'clue', { text: `[${found.location}] ${found.text}` }));
  if (remaining.length === 1) narrate('Tous les indices sont trouvés. À vous de voter !');
}

function pickSuspect(socket, meta, text) {
  if (!game.active) {
    fail(socket, "Aucune enquête en cours. Appuie sur Indice pour en lancer une.");
    return null;
  }
  if (meta.excluded) {
    fail(socket, 'Tu es éliminé : tu peux encore chercher des indices et discuter.');
    return null;
  }
  const suspect = findSuspect(text);
  if (!suspect) {
    const names = game.scenario.suspects.map((s) => s.name).join(', ');
    fail(socket, `Écris le nom d'un seul suspect, puis appuie sur le bouton : ${names}.`);
  }
  return suspect;
}

function vote(socket, meta, text) {
  const suspect = pickSuspect(socket, meta, text);
  if (!suspect) return;
  meta.vote = suspect.id;
  broadcast(gameEvent(meta, 'vote', { text: `Vote contre ${suspect.name}` }));
  resolveVotes();
}

function accuse(socket, meta, text) {
  const suspect = pickSuspect(socket, meta, text);
  if (!suspect) return;
  broadcast(gameEvent(meta, 'accuse', { text: `Accuse ${suspect.name} !` }));
  if (suspect.id === game.scenario.culprit) {
    endGame(true, `${meta.name} a démasqué le coupable.`);
    return;
  }
  meta.excluded = true;
  meta.accused = suspect.id;
  if (meta.token) game.eliminated.add(meta.token);
  meta.vote = null;
  narrate(`C'est faux. ${meta.name} ne peut plus voter ni accuser.`, 'accuse');
  resolveVotes();
}

const gameActions = { clue, vote, accuse };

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
    meta.excluded = game.active && game.eliminated.has(token);
  }
  meta.name = uniqueName(cleanName, meta);
  if (isNew) broadcast({ type: 'player_joined', id: meta.id, name: meta.name, room: meta.room });
  broadcast(rosterMessage());
  if (!isNew) return;

  if (!game.scenario) startGame();
  else sendCaseFile(socket);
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
  broadcast(rosterMessage());
  return true;
}

// Résume le dossier à un seul joueur (arrivée en cours de partie, page rechargée).
function sendCaseFile(socket) {
  if (game.active) {
    briefing().forEach((line) => send(socket, narration(line)));
    for (const c of allClues()) {
      if (game.found.has(c.id)) send(socket, narration(`[${c.location}] ${c.text}`, 'clue'));
    }
    for (const p of players()) {
      const voted = suspectName(p.vote);
      if (voted) send(socket, gameEvent(p, 'vote', { text: `Vote contre ${voted}` }));
      const accused = suspectName(p.accused);
      if (accused) send(socket, gameEvent(p, 'accuse', { text: `Accuse ${accused} !` }));
    }
  } else {
    send(socket, narration('Appuie sur Indice pour lancer une nouvelle enquête.'));
  }
}

function action(socket, meta, data) {
  if (!meta.name) return fail(socket, "Rejoins la partie avant d'agir.");

  const name = String(data.action || 'chat').slice(0, 20);
  const payload = data.payload && typeof data.payload === 'object' ? data.payload : {};
  const text = typeof payload.text === 'string' ? payload.text.trim().slice(0, 300) : '';

  if (Object.hasOwn(gameActions, name)) gameActions[name](socket, meta, text);
  else broadcast(gameEvent(meta, name, text ? { ...payload, text } : payload));
}

function leave(meta) {
  broadcast({ type: 'player_left', id: meta.id, name: meta.name, room: meta.room });
  broadcast(rosterMessage());
  if (players().length) resolveVotes();
  else game = noGame();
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
