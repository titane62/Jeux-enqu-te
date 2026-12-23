// Logique de la page. Le format des messages est décrit en haut de server.js.
"use strict";

const $ = (id) => document.getElementById(id);
const actionBtns = [...document.querySelectorAll(".actionBtn")];
const MAX_SIZE = 8;
const SEND_PAUSE_MS = 700;
const MAX_ENTRIES = 500;

const KINDS = {
  chat: { icon: "💬", label: "Message" },
  narrator: { icon: "📁", label: "Dossier" },
  clue: { icon: "🔎", label: "Indice" },
  vote: { icon: "🗳️", label: "Vote" },
  accuse: { icon: "⚖️", label: "Accusation" },
  sys: { icon: "📡", label: "Système" }
};

let ws;
let retry = 0;
let retryTimer = null;
let joined = false;
let logKept = false;   // vrai si le journal affiché vient de la même session
let sendPaused = false;
let leaving = false;
let size = 2;          // nombre de joueurs choisi à l'accueil
let lobby = null;      // { size } tant que l'enquête n'a pas commencé

let myId = null;
let roster = [];
let caseFile = null;   // { number, title, intro, suspects, locations }
let outcome = null;    // { won, culprit, text }
let phase = null;      // { id, name, running, endsAt, remainingMs }
let entries = [];      // journal de l'enquête en cours, pour le rapport
const clues = new Map();       // texte -> auteur
const votes = new Map();       // id du joueur -> { name, target }
const accusations = new Map(); // id du joueur -> { name, target }
const suspicions = new Map();  // id du joueur -> { name, target }

/* ---------- Mémoire du navigateur ---------- */

function load(storage, key) {
  try { return JSON.parse(window[storage].getItem(key)); } catch { return null; }
}
function store(storage, key, value) {
  try {
    window[storage].setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Pseudo et clé secrète de cet onglet : permettent de retrouver sa place après une coupure.
let session = load("sessionStorage", "enquete");

function newToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
}

/* ---------- Affichage ---------- */

// textContent partout : un pseudo ou un message ne peut pas injecter de HTML.
function el(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function appendEntry(kind, from, text) {
  const time = new Date().toLocaleTimeString("fr-FR");
  const { icon, label } = KINDS[kind];
  const entry = el("div", "", `entry ${kind}`);
  const meta = el("div", "", "entry-meta");
  const title = el("span");
  title.append(el("span", `${icon} ${label}`, "kind"), from ? ` · ${from}` : "");
  meta.append(title, el("span", time));
  entry.append(meta, el("div", text));

  const log = $("log");
  log.append(entry);
  while (log.children.length > MAX_ENTRIES) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
  if (kind !== "sys") entries.push({ time, label, from, text });
  updateEmptyHint();
}

function updateEmptyHint() {
  const filter = $("log").dataset.filter;
  $("logEmpty").hidden = filter === "all" || Boolean($("log").querySelector(`.entry.${filter}`));
}

function renderPlayers() {
  $("playersList").replaceChildren(...(roster.length ? roster.map((p) => {
    const notes = [];
    if (p.id === myId) notes.push("toi");
    if (p.host) notes.push("hôte");
    if (p.away) notes.push("absent");
    const badge = el("span", p.name + (notes.length ? ` (${notes.join(", ")})` : ""), "badge");
    badge.classList.toggle("me", p.id === myId);
    badge.classList.toggle("away", Boolean(p.away));
    return badge;
  }) : [el("span", "Aucun détective en ligne", "badge")]));
}

function renderTargets() {
  const select = $("targetSelect");
  const previous = select.value;
  const placeholder = new Option("Choisir une cible...", "");
  const groups = [placeholder];
  const addGroup = (label, options) => {
    if (!options.length) return;
    const group = document.createElement("optgroup");
    group.label = label;
    group.append(...options);
    groups.push(group);
  };
  if (caseFile) {
    addGroup("Suspects de l'affaire", caseFile.suspects.map((s) => new Option(`${s.name} (${s.role})`, `suspect:${s.id}`)));
    addGroup("Joueurs (soupçon, sans effet sur le verdict)",
      roster.filter((p) => p.id !== myId).map((p) => new Option(p.name, `player:${p.id}`)));
  }
  select.replaceChildren(...groups);
  select.value = previous;
  if (select.selectedIndex < 0) select.value = "";
}

function boardItem(title, detail, className = "") {
  const li = el("li", title, className);
  if (detail) li.append(el("small", detail));
  return li;
}

function voteLines() {
  const byTarget = new Map();
  for (const v of votes.values()) byTarget.set(v.target, [...(byTarget.get(v.target) || []), v.name]);
  return [...byTarget].sort((a, b) => b[1].length - a[1].length);
}

function renderBoard() {
  const list = $("cluesList");
  $("cluesCard").hidden = !clues.size;
  $("cluesCount").textContent = clues.size;
  list.replaceChildren(...[...clues].map(([text, from]) => boardItem(text, from)));
  list.scrollTop = list.scrollHeight;

  const items = voteLines().map(([target, names]) =>
    boardItem(`${target} : ${names.length} vote${names.length > 1 ? "s" : ""}`, names.join(", ")));
  const voters = roster.length - accusations.size;
  if (votes.size && voters >= votes.size) items.unshift(boardItem(`${votes.size} sur ${voters} ont voté`));
  for (const a of accusations.values()) items.push(boardItem(`${a.name} a accusé ${a.target}`, "", "accuse"));
  for (const s of suspicions.values()) items.push(boardItem(`${s.name} soupçonne ${s.target}`, "Entre joueurs"));
  $("votesCard").hidden = !items.length;
  $("votesList").replaceChildren(...items);
}

function renderHeader() {
  $("caseNumber").textContent = caseFile ? `Dossier n° ${caseFile.number}` : "Dossier en attente";
  $("caseTitle").textContent = caseFile ? caseFile.title : "Dossier d'Enquête";
  const [text, style] = outcome
    ? (outcome.won ? ["Suspect désigné", "solved"] : ["Non résolu", "failed"])
    : (caseFile ? ["En cours", "open"] : ["En attente", ""]);
  $("stamp").textContent = text;
  $("stamp").className = `stamp ${style}`;
  $("copyBtn").disabled = $("downloadBtn").disabled = !caseFile;
}

function renderPhase() {
  $("phaseBar").hidden = !phase;
  if (!phase) return;
  const me = roster.find((p) => p.id === myId);
  $("hostControls").hidden = !(joined && me && me.host);
  $("phaseName").textContent = phase.name;
  $("phaseToggle").textContent = phase.running ? "Pause" : "Lancer le chrono";
  $("phaseNext").textContent = phase.id === "cloture" ? "Clore et compter" : "Phase suivante";
  tickPhase();
}

function tickPhase() {
  if (!phase) return;
  const ms = phase.running ? Math.max(0, phase.endsAt - Date.now()) : phase.remainingMs;
  const seconds = Math.ceil(ms / 1000);
  $("phaseTimer").textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  $("phaseTimer").className = `timer${phase.running ? (seconds <= 30 ? " low" : "") : " paused"}`;
}
setInterval(tickPhase, 250);

function updateControls() {
  const enabled = joined && !sendPaused;
  $("sendBtn").disabled = !enabled;
  for (const btn of actionBtns) btn.disabled = !enabled;
  for (const btn of $("hostControls").children) btn.disabled = !enabled;
  $("targetSelect").disabled = !joined;
  $("joinBtn").disabled = Boolean(session) || !ws || ws.readyState !== WebSocket.OPEN;
  $("startBtn").disabled = $("againBtn").disabled = !enabled;
  for (const btn of $("places").children) btn.disabled = !enabled || !phase;
}

/* ---------- Accueil, salle d'attente et présentation ---------- */

// Affiche un seul écran : accueil, salle d'attente ou enquête.
function renderScreen() {
  $("home").hidden = Boolean(session);
  $("lobby").hidden = !session || !lobby;
  $("game").hidden = !session || Boolean(lobby);
  if (!session) renderHome();
  else if (lobby) renderLobby();
  else renderNextStep();
}

function renderHome() {
  const open = ws && ws.readyState === WebSocket.OPEN;
  $("homeStatus").textContent = open ? "" : "Connexion au serveur...";
  // Une partie existe déjà : son nombre de joueurs est fixé.
  $("sizeBox").hidden = roster.length > 0;
  $("roomInfo").hidden = !roster.length;
  $("roomInfo").textContent = `Déjà dans la salle : ${roster.map((p) => p.name).join(", ")}. Entre ton pseudo pour les rejoindre.`;
  for (const btn of $("sizes").children) btn.setAttribute("aria-pressed", String(Number(btn.textContent) === size));
  $("sizeHelp").textContent = size === 1
    ? "En solo : l'enquête commence tout de suite et ton vote donne le verdict."
    : `L'enquête commencera quand les ${size} joueurs seront là.`;
}

function renderLobby() {
  const missing = Math.max(0, lobby.size - roster.length);
  $("lobbyCount").textContent = `${roster.length} joueur${roster.length > 1 ? "s" : ""} sur ${lobby.size}`;
  $("seats").replaceChildren(
    ...roster.map((p) => el("li", p.name + (p.id === myId ? " (toi)" : ""), "taken")),
    ...Array.from({ length: missing }, () => el("li", "Place libre"))
  );
  const me = roster.find((p) => p.id === myId);
  $("startBtn").hidden = !(me && me.host);
}

function renderNextStep() {
  const me = roster.find((p) => p.id === myId);
  $("againBtn").hidden = !(outcome && me && me.host);
  let text;
  if (outcome) text = `${outcome.won ? "Affaire résolue !" : "Affaire non résolue."} Le coupable : ${outcome.culprit}.`;
  else if (accusations.has(myId)) text = "Tu es éliminé, mais tu peux encore fouiller et aider les autres.";
  else if (votes.has(myId)) text = "Tu as voté. En attente des autres joueurs.";
  else if (!clues.size) text = "À faire : choisis un lieu à fouiller.";
  else if (clues.size < 5) text = "À faire : fouille d'autres lieux et compare les alibis.";
  else text = "À faire : quand tu as une idée, choisis un suspect et vote.";
  $("nextText").textContent = text;
}

function renderPlaces() {
  const places = caseFile ? [...caseFile.locations, "Au hasard"] : [];
  $("places").replaceChildren(...places.map((name, i) => {
    const btn = el("button", name, "btn-clue");
    btn.onclick = () => sendAction("clue", { text: i === places.length - 1 ? "CLUE" : name });
    return btn;
  }));
  updateControls();
}

// Présentation animée de l'affaire, montrée une seule fois par enquête.
function showIntro() {
  if (!session || load("sessionStorage", "enquete.intro") === caseFile.number) return;
  store("sessionStorage", "enquete.intro", caseFile.number);
  $("introNumber").textContent = `Dossier n° ${caseFile.number}`;
  $("introTitle").textContent = caseFile.title;
  $("introText").textContent = caseFile.intro;
  $("introSuspects").replaceChildren(...caseFile.suspects.map((s, i) => {
    const li = el("li", s.name);
    li.append(el("small", s.role));
    li.style.animationDelay = `${1 + i * 0.25}s`;
    return li;
  }));
  if (!$("intro").open) $("intro").showModal();
}

$("introBtn").onclick = () => $("intro").close();
$("helpSteps").append($("steps").cloneNode(true));
$("helpSteps").firstChild.removeAttribute("id");
$("helpBtn").onclick = () => $("help").showModal();
$("helpClose").onclick = () => $("help").close();

for (let n = 1; n <= MAX_SIZE; n++) {
  const btn = el("button", String(n));
  btn.onclick = () => {
    size = n;
    renderHome();
  };
  $("sizes").append(btn);
}

$("startBtn").onclick = $("againBtn").onclick = () => sendAction("lobby", { command: "start" });

for (const btn of document.querySelectorAll(".leaveBtn")) {
  btn.onclick = () => {
    if (!confirm("Quitter la partie ?")) return;
    leaving = true;
    try { sessionStorage.removeItem("enquete"); } catch {}
    if (joined && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "action", action: "lobby", payload: { command: "leave" } }));
    } else location.reload();
  };
}

$("inviteBtn").onclick = async () => {
  const url = location.origin + location.pathname;
  try {
    if (navigator.share) await navigator.share({ title: "Dossier d'Enquête", url });
    else {
      await navigator.clipboard.writeText(url);
      $("inviteStatus").textContent = "Lien copié.";
    }
  } catch (err) {
    if (err.name !== "AbortError") $("inviteStatus").textContent = `Lien à envoyer : ${url}`;
  }
};

/* ---------- Messages reçus ---------- */

function onGameEvent(msg) {
  const payload = msg.payload || {};
  const text = payload.text || JSON.stringify(payload);
  const fromNarrator = msg.fromId === "narrateur";
  let kind = ["clue", "vote", "accuse"].includes(msg.action) ? msg.action : "chat";
  if (kind === "chat" && fromNarrator) kind = "narrator";

  if (payload.lobby) lobby = payload.lobby;
  if (payload.case) {
    lobby = null;
    caseFile = payload.case;
    outcome = null;
    entries = [];
    for (const map of [clues, votes, accusations, suspicions]) map.clear();
    renderTargets();
    renderPlaces();
    showIntro();
  }
  if (payload.phase) phase = { ...payload.phase, endsAt: Date.now() + payload.phase.remainingMs };
  if (payload.reset) votes.clear();
  if (payload.phase || payload.outcome) setTimeout(updateControls);
  if (payload.outcome) {
    outcome = { ...payload.outcome, text };
    phase = null;
  }
  if (msg.action === "clue") clues.set(text, fromNarrator ? "" : msg.from);
  if (payload.target) {
    const line = { name: msg.from, target: payload.target.name };
    if (payload.target.kind === "player") suspicions.set(msg.fromId, line);
    else if (msg.action === "vote") votes.set(msg.fromId, line);
    else {
      votes.delete(msg.fromId);
      accusations.set(msg.fromId, line);
    }
  }

  if (!payload.silent) appendEntry(kind, msg.from, text);
  renderBoard();
  renderHeader();
  renderPhase();
  renderScreen();
}

function onMessage(event) {
  let msg;
  try {
    msg = JSON.parse(event.data);
  } catch {
    appendEntry("sys", "Brut", event.data);
    return;
  }
  switch (msg.type) {
    case "welcome":
      myId = msg.clientId;
      if (!session) appendEntry("sys", "Bienvenue", `ID : ${msg.clientId}`);
      break;
    case "roster":
      roster = msg.players;
      renderPlayers();
      renderTargets();
      renderBoard();
      renderPhase();
      renderScreen();
      break;
    case "player_joined":
      appendEntry("sys", "Arrivée", `${msg.name} a rejoint la salle.`);
      break;
    case "player_left":
      for (const map of [votes, accusations, suspicions]) map.delete(msg.id);
      renderBoard();
      appendEntry("sys", "Départ", `${msg.name} a quitté la salle.`);
      break;
    case "game_event":
      onGameEvent(msg);
      break;
    case "error":
      appendEntry("sys", "Erreur", msg.message);
      break;
    default:
      appendEntry("sys", "Message", event.data);
  }
}

/* ---------- Connexion ---------- */

function connect() {
  clearTimeout(retryTimer);
  if (ws) {
    ws.onopen = ws.onclose = ws.onmessage = null;
    ws.close();
  }
  $("statusText").textContent = "Connexion...";
  ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host);
  ws.onopen = onOpen;
  ws.onclose = onClose;
  ws.onmessage = onMessage;
}

function onOpen() {
  retry = 0;
  $("statusText").textContent = "Connecté";
  $("statusPill").classList.add("connected");
  $("reconnectBtn").hidden = true;
  appendEntry("sys", "Connexion", "Lien temps réel établi.");
  if (session) join();
  updateControls();
  renderScreen();
}

function onClose(event) {
  if (leaving) {
    location.reload();
    return;
  }
  const wasConnected = $("statusPill").classList.contains("connected");
  $("statusPill").classList.remove("connected");
  $("reconnectBtn").hidden = false;
  joined = false;
  updateControls();
  renderPhase();
  if (event.code === 4001) {
    $("statusText").textContent = "Ouvert dans un autre onglet";
    return;
  }
  if (wasConnected) appendEntry("sys", "Connexion", "Connexion perdue. Reconnexion automatique...");
  // Attente progressive : 1 s, 2 s, 4 s... jusqu'à 15 s.
  const delay = Math.min(1000 * 2 ** retry++, 15000);
  $("statusText").textContent = `Déconnecté, nouvel essai dans ${delay / 1000} s`;
  retryTimer = setTimeout(connect, delay);
}

function join() {
  ws.send(JSON.stringify({ type: "join", name: session.name, token: session.token, resume: logKept, players: session.size }));
  joined = true;
  logKept = true;
}

$("reconnectBtn").onclick = () => {
  retry = 0;
  connect();
};

/* ---------- Actions du joueur ---------- */

function sendAction(action, payload) {
  if (!joined || sendPaused || ws.readyState !== WebSocket.OPEN) return false;
  ws.send(JSON.stringify({ type: "action", action, payload }));
  // Anti double-clic : les boutons se réactivent après une courte pause.
  sendPaused = true;
  updateControls();
  setTimeout(() => {
    sendPaused = false;
    updateControls();
  }, SEND_PAUSE_MS);
  return true;
}

$("joinBtn").onclick = () => {
  const name = $("nameInput").value.trim();
  if (!name || ws.readyState !== WebSocket.OPEN) return;
  session = { name, token: newToken(), size };
  store("sessionStorage", "enquete", session);
  join();
  updateControls();
};

$("sendBtn").onclick = () => {
  const text = $("msgInput").value.trim();
  if (text && sendAction("chat", { text })) $("msgInput").value = "";
};

for (const btn of actionBtns) {
  btn.onclick = () => {
    const action = btn.dataset.action;
    const option = $("targetSelect").selectedOptions[0];
    if (!option || !option.value) {
      appendEntry("sys", "Erreur", "Choisis d'abord une cible dans la liste.");
      $("targetSelect").focus();
      return;
    }
    if (action === "accuse" && option.value.startsWith("suspect:") &&
        !confirm(`Accuser ${option.text} ? Si tu te trompes, tu es éliminé.`)) return;
    if (sendAction(action, { text: option.text, target: option.value })) $("targetSelect").value = "";
  };
}

for (const btn of $("hostControls").children) {
  btn.onclick = () => sendAction("phase", { command: btn.dataset.phase });
}

// Touche Entrée : valide le pseudo ou envoie le message.
$("nameInput").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) $("joinBtn").click(); };
$("msgInput").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) $("sendBtn").click(); };

/* ---------- Filtres, compact, notes ---------- */

for (const btn of $("filters").children) {
  btn.onclick = () => {
    for (const other of $("filters").children) other.setAttribute("aria-pressed", String(other === btn));
    $("log").dataset.filter = btn.dataset.filter;
    $("log").scrollTop = $("log").scrollHeight;
    updateEmptyHint();
  };
}

function setCompact(on) {
  document.body.classList.toggle("compact", on);
  $("compactBtn").setAttribute("aria-pressed", String(on));
}
$("compactBtn").onclick = () => {
  const on = !document.body.classList.contains("compact");
  setCompact(on);
  store("localStorage", "enquete.compact", on);
};
setCompact(load("localStorage", "enquete.compact") === true);

$("notes").value = load("localStorage", "enquete.notes") || "";
$("notes").oninput = () => {
  $("notesStatus").textContent = store("localStorage", "enquete.notes", $("notes").value)
    ? "Enregistrées sur cet appareil seulement, jamais envoyées aux autres."
    : "Ce navigateur bloque l'enregistrement : copie tes notes avant de quitter.";
};

/* ---------- Rapport ---------- */

// Les notes privées ne sont volontairement pas incluses.
function report() {
  const section = (title, lines) => [title, ...(lines.length ? lines.map((l) => `- ${l}`) : ["- Aucun"]), ""];
  return [
    `RAPPORT D'ENQUÊTE - Dossier n° ${caseFile.number}`,
    caseFile.title,
    new Date().toLocaleString("fr-FR"),
    "",
    `Conclusion : ${outcome ? outcome.text : "enquête en cours"}`,
    "",
    ...section("DÉTECTIVES", roster.map((p) => p.name)),
    ...section("INDICES", [...clues].map(([text, from]) => (from ? `${text} (${from})` : text))),
    ...section("VOTES", voteLines().map(([target, names]) => `${target} : ${names.join(", ")}`)),
    ...section("ACCUSATIONS", [...accusations.values()].map((a) => `${a.name} contre ${a.target}`)),
    ...section("SOUPÇONS ENTRE JOUEURS", [...suspicions.values()].map((s) => `${s.name} contre ${s.target}`)),
    "CHRONOLOGIE",
    ...entries.map((e) => `[${e.time}] ${e.label} · ${e.from} : ${e.text}`)
  ].join("\n");
}

function flash(btn, text) {
  const original = btn.dataset.label || (btn.dataset.label = btn.textContent);
  btn.textContent = text;
  setTimeout(() => { btn.textContent = original; }, 1500);
}

$("copyBtn").onclick = async () => {
  try {
    await navigator.clipboard.writeText(report());
    flash($("copyBtn"), "Copié");
  } catch {
    appendEntry("sys", "Erreur", "Copie impossible ici. Utilise Télécharger.");
  }
};

$("downloadBtn").onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([report()], { type: "text/plain;charset=utf-8" }));
  link.download = `rapport-${caseFile.number}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
};

/* ---------- Démarrage ---------- */

renderPlayers();
renderTargets();
renderHeader();
updateControls();
renderScreen();
connect();
