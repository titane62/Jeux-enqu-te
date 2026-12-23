// Logique de la page. Le format des messages est décrit en haut de server.js,
// les dessins sont dans scenes.js.
"use strict";

const $ = (id) => document.getElementById(id);
const MAX_SIZE = 8;
const calm = matchMedia("(prefers-reduced-motion: reduce)");

let ws;
let retry = 0;
let retryTimer = null;
let joined = false;
let logKept = false;   // vrai si la page a déjà reçu la partie en cours
let leaving = false;

let size = 1;          // nombre de joueurs choisi à l'accueil
let myId = null;
let roster = [];
let lobby = null;      // { size } tant que l'enquête n'a pas commencé
let caseFile = null;   // { id, number, title, intro, suspects, locations, total }
let outcome = null;    // { won, culprit, culpritId, explanation, text }
let entries = [];      // journal de l'enquête, pour le rapport
const clues = new Map(); // id de l'objet -> { text, about, from }
const votes = new Map(); // id du joueur -> { name, target } (target = id du suspect)

let view = "explore";
let room = null;       // id du lieu affiché
let touched = null;    // objet touché, dont on attend la réponse
let current = null;    // suspect ouvert
let innocents = new Set();
let empties = new Set();

/* ---------- Outils ---------- */

function load(storage, key) {
  try { return JSON.parse(window[storage].getItem(key)); } catch { return null; }
}
function store(storage, key, value) {
  try { window[storage].setItem(key, JSON.stringify(value)); } catch {}
}

// Pseudo et clé secrète de cet onglet : permettent de retrouver sa place après une coupure.
let session = load("sessionStorage", "enquete");

function newToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, "0")).join("");
}

// textContent pour tout ce qui vient des joueurs ; innerHTML seulement pour nos dessins.
function el(tag, text = "", className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}
function picture(tag, svg, caption) {
  const node = document.createElement(tag);
  node.innerHTML = svg;
  if (caption) node.append(caption);
  return node;
}

const me = () => roster.find((p) => p.id === myId);
const suspectById = (id) => caseFile.suspects.find((s) => s.id === id);

function open(dialog) {
  if (!dialog.open) dialog.showModal();
}

let toastTimer;
function toast(text) {
  const box = $("toast");
  box.hidden = true;
  box.textContent = text;
  void box.offsetWidth; // relance l'animation
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 3000);
}

// Avancement personnel (suspects écartés, objets vides), gardé en cas de rechargement.
function saveProgress() {
  store("sessionStorage", "enquete.progress", {
    number: caseFile.number, innocents: [...innocents], empties: [...empties], introSeen: true
  });
}

/* ---------- Affichage ---------- */

function render() {
  $("home").hidden = Boolean(session);
  $("lobby").hidden = !session || !lobby;
  $("game").hidden = !session || Boolean(lobby) || !caseFile;
  if (!session) renderHome();
  else if (lobby) renderLobby();
  else if (caseFile) renderGame();
}

function renderHome() {
  const ready = ws && ws.readyState === WebSocket.OPEN;
  $("joinBtn").disabled = !ready;
  $("homeStatus").textContent = ready ? "" : "Connexion au serveur...";
  $("sizeBox").hidden = roster.length > 0; // une partie existe déjà : on la rejoint
  $("roomInfo").hidden = !roster.length;
  $("roomInfo").textContent = `${roster.map((p) => p.name).join(", ")} : partie en cours. Rejoins-la !`;
  for (const btn of $("sizes").children) btn.setAttribute("aria-pressed", String(Number(btn.textContent) === size));
}

function renderLobby() {
  $("lobbyCount").textContent = `${roster.length} sur ${lobby.size}`;
  $("seats").replaceChildren(
    ...roster.map((p) => el("li", p.name + (p.id === myId ? " (toi)" : ""), "taken")),
    ...Array.from({ length: Math.max(0, lobby.size - roster.length) }, () => el("li", "Place libre"))
  );
  $("startBtn").hidden = !(me() && me().host);
}

function renderGame() {
  if (roster.length < 2 && view === "chat") view = "explore";
  for (const name of ["explore", "suspects", "chat"]) $(`${name}View`).hidden = view !== name;
  for (const btn of $("tabs").children) {
    btn.setAttribute("aria-current", String(btn.dataset.view === view));
    if (btn.dataset.view === "chat") btn.hidden = roster.length < 2;
    if (btn.dataset.view === view) btn.classList.remove("alert");
  }
  $("progressText").textContent = `${clues.size} indice${clues.size > 1 ? "s" : ""} sur ${caseFile.total}`;
  $("progressFill").style.width = `${(clues.size / caseFile.total) * 100}%`;
  $("hint").textContent = hint();
  renderRooms();
  renderSuspects();
  $("againBtn").hidden = !(me() && me().host);
  $("againWait").hidden = !$("againBtn").hidden;
}

// Une seule consigne à la fois.
function hint() {
  if (outcome) return "Enquête terminée.";
  if (view === "chat") return "Partagez vos idées.";
  if (votes.has(myId)) return "Tu as voté. On attend les autres.";
  const all = clues.size >= caseFile.total;
  if (view === "suspects") {
    return clues.size ? "Touche un suspect." : "Trouve d'abord des indices.";
  }
  if (all) return "Tous les indices sont trouvés. Va voir les suspects !";
  const here = caseFile.locations.find((l) => l.id === room);
  return here.objects.every(isDone) ? "Rien de plus ici. Change de pièce." : "Touche les objets qui brillent.";
}

const isDone = (o) => clues.has(o.id) || empties.has(o.id);

function renderScene() {
  const here = caseFile.locations.find((l) => l.id === room);
  $("scene").innerHTML = sceneSvg(room);
  for (const o of here.objects) {
    const spot = SPOTS[o.id];
    if (!spot) continue;
    const btn = el("button", "", "spot");
    btn.dataset.object = o.id;
    btn.style.left = `${(spot[0] / 360) * 100}%`;
    btn.style.top = `${(spot[1] / 300) * 100}%`;
    btn.setAttribute("aria-label", o.name);
    btn.onclick = () => touch(o);
    $("scene").append(btn);
  }
}

function renderRooms() {
  for (const btn of $("scene").querySelectorAll(".spot")) {
    btn.classList.toggle("found", clues.has(btn.dataset.object));
    btn.classList.toggle("empty", empties.has(btn.dataset.object));
  }
  for (const btn of $("rooms").children) {
    const location = caseFile.locations.find((l) => l.id === btn.dataset.room);
    btn.setAttribute("aria-current", String(location.id === room));
    btn.classList.toggle("done", location.objects.every(isDone));
  }
}

function goTo(id) {
  room = id;
  renderScene();
  renderGame();
}

function renderSuspects() {
  $("suspects").replaceChildren(...caseFile.suspects.map((s) => {
    const btn = picture("button", portraitSvg(s.id), el("strong", s.name));
    btn.append(el("small", s.role));
    if (innocents.has(s.id)) {
      btn.className = "innocent";
      btn.append(el("span", "Innocent", "mark"));
    }
    const voters = [...votes.values()].filter((v) => v.target === s.id).map((v) => v.name);
    if (voters.length) btn.append(el("span", `Accusé par ${voters.join(", ")}`, "voters"));
    btn.onclick = () => openSuspect(s);
    return btn;
  }));

  // Les indices qui ne visent personne décrivent le voleur.
  const facts = [...clues.values()].filter((c) => !c.about);
  $("thief").hidden = !facts.length;
  const list = el("ul");
  list.append(...facts.map((c) => el("li", c.text)));
  $("thief").replaceChildren(el("h2", "Ce qu'on sait du vol"), list);
}

function openSuspect(s) {
  current = s;
  const facts = [...clues.values()].filter((c) => c.about === s.id);
  $("suspectFace").innerHTML = portraitSvg(s.id);
  $("suspectName").textContent = s.name;
  $("suspectRole").textContent = s.role;
  $("suspectFacts").replaceChildren(...(facts.length ? facts.map((c) => el("li", c.text)) : [el("li", "Aucun indice sur cette personne.")]));
  $("innocentBtn").textContent = innocents.has(s.id) ? "Remettre parmi les suspects" : "Innocent, je l'écarte";
  $("innocentBtn").hidden = $("accuseBtn").hidden = Boolean(outcome);
  open($("suspectCard"));
}

function showCard(tag, title, text, nothing) {
  $("clueTag").textContent = tag;
  $("clueTitle").textContent = title;
  $("clueText").textContent = text;
  $("clueCard").classList.toggle("nothing", nothing);
  open($("clueCard"));
}

function objectName(id) {
  for (const l of caseFile.locations) for (const o of l.objects) if (o.id === id) return o.name;
  return "";
}

/* ---------- Début et fin d'enquête ---------- */

function startCase(file) {
  lobby = null;
  outcome = null;
  caseFile = file;
  entries = [];
  touched = null;
  clues.clear();
  votes.clear();
  $("journal").replaceChildren();
  $("rooms").replaceChildren(...file.locations.map((l) => {
    const btn = picture("button", sceneSvg(l.id), el("span", l.name));
    btn.dataset.room = l.id;
    btn.onclick = () => goTo(l.id);
    return btn;
  }));

  const saved = load("sessionStorage", "enquete.progress");
  const same = Boolean(saved) && saved.number === file.number;
  innocents = new Set(same ? saved.innocents : []);
  empties = new Set(same ? saved.empties : []);
  view = "explore";
  room = file.locations[0].id;
  renderScene();

  if (!session || same) return;
  for (const d of document.querySelectorAll("dialog[open]")) d.close();
  $("introCover").innerHTML = sceneSvg(room);
  $("introTitle").textContent = file.title;
  $("introText").textContent = file.intro;
  $("introFaces").replaceChildren(...file.suspects.map((s) => picture("figure", portraitSvg(s.id), s.name)));
  open($("intro"));
  saveProgress();
}

let verdictTimer;
function showVerdict() {
  if (!session) return;
  for (const d of document.querySelectorAll("dialog[open]")) d.close();
  const figures = caseFile.suspects.map((s) => picture("figure", portraitSvg(s.id), s.name));
  const guilty = caseFile.suspects.findIndex((s) => s.id === outcome.culpritId);
  $("lineup").replaceChildren(...figures);
  $("verdictTitle").textContent = "Le voleur est...";
  $("verdictEnd").hidden = true;
  open($("verdict"));

  // La lumière passe sur chaque suspect, ralentit, puis s'arrête sur le coupable.
  const steps = calm.matches ? 0 : figures.length * 2 + guilty;
  let i = 0;
  clearTimeout(verdictTimer);
  (function next() {
    for (const f of figures) f.className = "";
    if (i >= steps) {
      figures[guilty].className = "guilty";
      $("verdictTitle").textContent = outcome.won ? `Bravo ! C'était ${outcome.culprit}.` : `Raté ! C'était ${outcome.culprit}.`;
      $("verdictText").textContent = outcome.explanation;
      $("verdictEnd").hidden = false;
      return;
    }
    figures[i % figures.length].className = "lit";
    i += 1;
    verdictTimer = setTimeout(next, 130 + i * 22);
  })();
}

/* ---------- Messages reçus ---------- */

function log(from, text) {
  const time = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  const line = `${time}  ${from ? `${from} : ` : ""}${text}`;
  entries.push(line);
  $("journal").append(el("p", line));
}

function onGameEvent(msg) {
  const payload = msg.payload || {};
  const text = payload.text || JSON.stringify(payload);
  const narrator = msg.fromId === "narrateur";

  if (payload.lobby) lobby = payload.lobby;
  if (payload.case) startCase(payload.case);
  if (payload.reset) {
    votes.clear();
    toast("Égalité ! Votez à nouveau.");
  }
  if (payload.clue) onClue(payload.clue, narrator ? "" : msg.from);
  if (payload.empty) {
    empties.add(payload.empty.id);
    saveProgress();
    if (touched === payload.empty.id) showCard("Rien d'important", objectName(touched), payload.empty.text, true);
    touched = null;
  }
  if (payload.target && payload.target.kind === "suspect" && msg.action === "vote") {
    votes.set(msg.fromId, { name: msg.from, target: payload.target.id });
    if (msg.fromId !== myId && roster.length > 1) toast(`${msg.from} accuse ${payload.target.name}.`);
  }
  if (!payload.silent) log(msg.from, text);
  if (msg.action === "chat" && !narrator) onChat(msg, text);
  if (payload.outcome) {
    outcome = { ...payload.outcome, text };
    showVerdict();
  }
  render();
}

function onClue(clue, from) {
  const isNew = !clues.has(clue.id);
  if (isNew) clues.set(clue.id, { text: clue.text, about: clue.about, from });
  if (touched === clue.id) {
    touched = null;
    showCard("Indice trouvé !", objectName(clue.id), clue.text, false);
  } else if (isNew && from) {
    toast(`${from} a trouvé un indice : ${objectName(clue.id)}.`);
  }
}

function onChat(msg, text) {
  const mine = msg.fromId === myId;
  const bubble = el("div", "", `bubble${mine ? " mine" : ""}`);
  if (!mine) bubble.append(el("small", msg.from));
  bubble.append(text);
  $("chat").append(bubble);
  $("chat").scrollTop = $("chat").scrollHeight;
  if (!mine && view !== "chat") {
    $("tabs").querySelector('[data-view="chat"]').classList.add("alert");
    toast(`${msg.from} : ${text}`);
  }
}

function onMessage(event) {
  const msg = JSON.parse(event.data);
  switch (msg.type) {
    case "welcome":
      myId = msg.clientId;
      break;
    case "roster":
      roster = msg.players;
      render();
      break;
    case "player_joined":
      if (joined) log("", `${msg.name} a rejoint la partie.`);
      if (joined && msg.id !== myId) toast(`${msg.name} arrive !`);
      break;
    case "player_left":
      votes.delete(msg.id);
      if (joined) {
        log("", `${msg.name} a quitté la partie.`);
        toast(`${msg.name} est parti.`);
      }
      break;
    case "game_event":
      onGameEvent(msg);
      break;
    case "error":
      touched = null;
      toast(msg.message);
      break;
  }
}

/* ---------- Connexion ---------- */

function connect() {
  clearTimeout(retryTimer);
  if (ws) {
    ws.onopen = ws.onclose = ws.onmessage = null;
    ws.close();
  }
  ws = new WebSocket((location.protocol === "https:" ? "wss://" : "ws://") + location.host);
  ws.onopen = () => {
    retry = 0;
    $("offline").hidden = true;
    if (session) join();
    render();
  };
  ws.onclose = onClose;
  ws.onmessage = onMessage;
}

function onClose(event) {
  if (leaving) return location.reload();
  joined = false;
  touched = null;
  $("offline").hidden = false;
  if (event.code === 4001) {
    $("offlineText").textContent = "Le jeu est ouvert dans un autre onglet.";
  } else {
    // Attente progressive : 1 s, 2 s, 4 s... jusqu'à 15 s.
    $("offlineText").textContent = "Connexion perdue, on réessaie...";
    retryTimer = setTimeout(connect, Math.min(1000 * 2 ** retry++, 15000));
  }
  render();
}

function join() {
  ws.send(JSON.stringify({ type: "join", name: session.name, token: session.token, resume: logKept, players: session.size }));
  joined = true;
  logKept = true;
}

function send(action, payload) {
  if (!joined || ws.readyState !== WebSocket.OPEN) {
    toast("Pas de connexion. Réessaie dans un instant.");
    return false;
  }
  ws.send(JSON.stringify({ type: "action", action, payload }));
  return true;
}

$("reconnectBtn").onclick = () => {
  retry = 0;
  connect();
};

/* ---------- Actions du joueur ---------- */

function touch(o) {
  const drawing = $("scene").querySelector(`[data-o="${o.id.split("-").pop()}"]`);
  if (drawing) {
    drawing.classList.remove("wobble");
    void drawing.getBoundingClientRect();
    drawing.classList.add("wobble");
  }
  if (clues.has(o.id)) return showCard("Indice", o.name, clues.get(o.id).text, false);
  if (outcome || touched) return;
  if (send("clue", { text: o.name, target: `object:${o.id}` })) touched = o.id;
}

$("joinBtn").onclick = () => {
  const name = $("nameInput").value.trim();
  if (!name) {
    $("nameInput").focus();
    $("homeStatus").textContent = "Écris d'abord ton pseudo.";
    return;
  }
  if (ws.readyState !== WebSocket.OPEN) return;
  session = { name, token: newToken(), size };
  store("sessionStorage", "enquete", session);
  // La page a pu suivre la partie depuis l'accueil : on repart d'un état propre.
  caseFile = null;
  join();
  render();
};
$("nameInput").onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) $("joinBtn").click(); };

for (const btn of $("tabs").children) {
  btn.onclick = () => {
    view = btn.dataset.view;
    renderGame();
    scrollTo(0, 0);
    if (view === "chat") $("chat").scrollTop = $("chat").scrollHeight;
  };
}

$("innocentBtn").onclick = () => {
  if (!innocents.delete(current.id)) innocents.add(current.id);
  saveProgress();
  $("suspectCard").close();
  renderGame();
};

$("accuseBtn").onclick = () => {
  $("suspectCard").close();
  $("confirmFace").innerHTML = portraitSvg(current.id);
  $("confirmTitle").textContent = `Accuser ${current.name} ?`;
  $("confirmText").textContent = roster.length > 1
    ? "Le verdict tombe quand tout le monde a voté."
    : "Ton choix est définitif.";
  open($("confirmCard"));
};

$("confirmYes").onclick = () => {
  $("confirmCard").close();
  send("vote", { text: current.name, target: `suspect:${current.id}` });
};

let sending = false;
$("chatForm").onsubmit = (event) => {
  event.preventDefault();
  const text = $("msgInput").value.trim();
  if (!text || sending || !send("chat", { text })) return;
  $("msgInput").value = "";
  sending = true; // anti double envoi
  setTimeout(() => { sending = false; }, 500);
};

$("startBtn").onclick = $("againBtn").onclick = () => send("lobby", { command: "start" });

for (const [btn, dialog] of [["introBtn", "intro"], ["clueBtn", "clueCard"], ["suspectClose", "suspectCard"],
  ["confirmNo", "confirmCard"], ["verdictClose", "verdict"], ["menuClose", "menu"]]) {
  $(btn).onclick = () => $(dialog).close();
}

/* ---------- Menu ---------- */

$("menuBtn").onclick = () => {
  $("menuInfo").textContent = `Joueurs : ${roster.map((p) => p.name + (p.id === myId ? " (toi)" : "")).join(", ")}`;
  open($("menu"));
};

for (const btn of document.querySelectorAll(".leaveBtn")) {
  btn.onclick = () => {
    if (!confirm("Quitter la partie ?")) return;
    leaving = true;
    try { sessionStorage.clear(); } catch {}
    if (!joined || !send("lobby", { command: "leave" })) location.reload();
  };
}

$("inviteBtn").onclick = $("menuInvite").onclick = async () => {
  const url = location.origin + location.pathname;
  let info = "";
  try {
    if (navigator.share) await navigator.share({ title: "Dossier d'Enquête", url });
    else {
      await navigator.clipboard.writeText(url);
      info = "Lien copié.";
    }
  } catch (err) {
    if (err.name !== "AbortError") info = `Lien à envoyer : ${url}`;
  }
  $("inviteStatus").textContent = info;
  if (info) $("menuInfo").textContent = info;
};

$("notes").value = load("localStorage", "enquete.notes") || "";
$("notes").oninput = () => store("localStorage", "enquete.notes", $("notes").value);

// Les notes privées ne sont volontairement pas incluses.
$("downloadBtn").onclick = () => {
  const text = [
    `RAPPORT D'ENQUÊTE n° ${caseFile.number}`,
    caseFile.title,
    `Conclusion : ${outcome ? outcome.text : "enquête en cours"}`,
    "",
    "INDICES",
    ...[...clues].map(([id, c]) => `- ${objectName(id)} : ${c.text}`),
    "",
    "JOURNAL",
    ...entries
  ].join("\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  link.download = `rapport-${caseFile.number}.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
};

/* ---------- Démarrage ---------- */

for (let n = 1; n <= MAX_SIZE; n++) {
  const btn = el("button", String(n));
  btn.onclick = () => {
    size = n;
    renderHome();
  };
  $("sizes").append(btn);
}
$("homeCover").innerHTML = sceneSvg("salon");
render();
connect();
