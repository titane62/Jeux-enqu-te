// Affichage et déroulement de « Minuit au manoir ». Règles : moteur.js. Illustrations : dossier img.
"use strict";
{
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const COLORS = ["#1c7a45", "#a3283a", "#1f5f94", "#94640c"]; // vert, rouge, bleu, or : comme les pions
// Dans la version en un seul fichier, IMAGES contient les illustrations.
const picture = (id, ext = "jpg") => (window.IMAGES && window.IMAGES[id]) || `img/${id}.${ext}`;
const img = (id, ext) => `<img src="${picture(id, ext)}" alt="" draggable="false">`;
const BOTS = ["Rose", "Basile", "Odile", "Gaspard"];

const NAMES = {
  helene: ["Hélène", "la gouvernante"], ines: ["Inès", "la nièce"], lea: ["Léa", "la comédienne"],
  paul: ["Paul", "le médecin"], victor: ["Victor", "l'antiquaire"], marc: ["Marc", "le journaliste"],
  poison: ["Potion", "avec la potion"], parapluie: ["Parapluie", "avec le parapluie"], statuette: ["Statuette", "avec la statuette"],
  poele: ["Poêle", "avec la poêle"], marteau: ["Marteau", "avec le marteau"], foulard: ["Foulard", "avec le foulard"],
  bibliotheque: ["Bibliothèque", "dans la bibliothèque"], salon: ["Salon", "dans le salon"], bureau: ["Bureau", "dans le bureau"],
  cuisine: ["Cuisine", "dans la cuisine"], hall: ["Entrée", "dans l'entrée"], jardin: ["Jardin", "dans le jardin"],
  scene: ["Théâtre", "dans le théâtre"], loges: ["Boudoir", "dans le boudoir"]
};
const TITLES = { who: "Qui ?", what: "Avec quoi ?", where: "Où ?" };
const nameOf = (c) => NAMES[c][0];
const sentence = (g) => `${nameOf(g.who)}, ${NAMES[g.what][1]}, ${NAMES[g.where][1]}`;

const art = (card) => `<div class="art ${kindOf(card)}">${img(card)}</div>`;

/* ---------- Ambiance : météo, feu et bougies ---------- */

// Positions en % de chaque illustration : [x, y, taille] pour une lueur, [x, y, l, h] pour une vitre.
const LIGHTS = {
  bibliotheque: [[69, 48, 34]], salon: [[50, 72, 46], [50, 14, 40]], bureau: [[51, 40, 30]],
  cuisine: [[50, 33, 36], [8, 40, 34]], escalier: [[50, 12, 44], [10, 52, 28], [90, 52, 28]],
  hall: [[23, 40, 28], [77, 40, 28]], jardin: [[28, 28, 40]], scene: [[50, 60, 80]], loges: [[11, 42, 26], [38, 42, 26]]
};
const PANES = { bureau: [68, 8, 26, 56], jardin: [0, 0, 100, 100] };
function weather(room) {
  const pane = PANES[room];
  const at = (l, t, w, h) => `left:${l}%;top:${t}%;width:${w}%;height:${h}%`;
  return `<span class="fx">${LIGHTS[room].map(([x, y, d], i) =>
    `<i class="glow${room === "salon" && !i ? " fire" : ""}" style="${at(x - d / 2, y - d / 2, d, d)};animation-delay:-${i * 0.7 + x / 40}s"></i>`).join("")}
    ${pane ? `<i class="pane" style="${at(...pane)}"><i class="rain"></i><i class="flash"></i></i>` : ""}
    ${room === "jardin" ? '<i class="mist"></i><i class="mist two"></i>' : ""}${room === "bibliotheque" ? '<i class="pane" style="inset:0"><i class="flash soft"></i></i>' : ""}</span>`;
}
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const buzz = (...ms) => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch {} };
const play3d = (node, frames, options) => { if (node && !calm.matches) node.animate(frames, options); };

const cardHtml = (card, { cls = "", note = "", tag = "div", attr = "" } = {}) =>
  `<${tag} class="card ${cls}" data-card="${card}" data-stamp="${stampOf(card)}" ${attr}>${art(card)}<b class="plate">${nameOf(card)}</b>${note ? `<small>${note}</small>` : ""}${
    cls.includes("flip") ? `<span class="back"><span>${img("blason", "webp")}</span></span>` : ""}</${tag}>`;
const FEMININE = ["helene", "ines", "lea", "poison", "statuette", "poele", "bibliotheque", "cuisine", "hall"];
const stampOf = (card) => (kindOf(card) === "who" ? "Innocent" : "Écart") + (FEMININE.includes(card) ? "ée" : "é");
const DOTS = { 1: [[31, 45]], 2: [[19, 33], [43, 57]], 3: [[17, 31], [31, 45], [45, 59]] };
const pip = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#2b1a10"/><ellipse cx="${x + 0.8}" cy="${y + 1}" rx="${rx * 0.62}" ry="${ry * 0.62}" fill="#5a3a22"/>`;
const dieSvg = (n) => `<svg viewBox="0 0 80 84" role="img" aria-label="Dé : ${n}"><defs>
  <linearGradient id="d1" x2="1" y2="1"><stop stop-color="#fff8e4"/><stop offset="1" stop-color="#dcc79c"/></linearGradient>
  <linearGradient id="d2" x2="1"><stop stop-color="#b89f70"/><stop offset="1" stop-color="#8d744a"/></linearGradient></defs>
  <ellipse cx="42" cy="78" rx="36" ry="5" fill="#0008"/>
  <path d="M6 20L20 7q2-2 5-2h45q5 0 4 4L60 22z" fill="#fffbec" stroke="#fffbec" stroke-width="3" stroke-linejoin="round"/>
  <path d="M58 20L74 6q3 1 3 4v45q0 3-2 5L59 74z" fill="url(#d2)" stroke="#a78d5d" stroke-width="2" stroke-linejoin="round"/>
  <rect x="3" y="17" width="57" height="58" rx="10" fill="url(#d1)" stroke="#c9b184"/>
  ${pip(28, 13, 5, 2)}${pip(52, 13, 5, 2)}${pip(68, 28, 2.6, 5)}${pip(68, 42, 2.6, 5)}${pip(68, 56, 2.6, 5)}
  ${DOTS[n].map(([x, y]) => pip(x, y, 6.2, 6.2)).join("")}</svg>`;

/* ---------- État ---------- */

let game = null;
let viewer = 0;   // joueur qui tient le téléphone
let run = 0;      // change quand on quitte : les anciennes attentes s'arrêtent
let lines = [];   // ce qui s'est passé depuis le dernier tour humain
const KEY = "minuit-au-manoir";
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(game)); } catch {} };
const forget = () => { try { localStorage.removeItem(KEY); } catch {} };
const restore = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

const humans = () => game.players.filter((p) => !p.bot).length;
const label = (i) => esc(game.players[i].name);

class Stopped extends Error {}
const wait = (ms) => {
  const id = run;
  return new Promise((ok, no) => setTimeout(() => (id === run ? ok() : no(new Stopped())), ms));
};

/* ---------- Plateau ---------- */

const SLOTS = [[-0.38, -0.12], [-0.19, -0.06], [0.0, -0.06], [0.19, -0.12]];
function buildBoard() {
  let doors = "";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = (c + 0.5) * 33.33, y = (r + 0.5) * 33.33;
    if (c < 2) doors += `<i class="door" style="left:${x + 14.2}%;top:${y - 7}%;width:4.9%;height:14%"></i>`;
    if (r < 2) doors += `<i class="door flat" style="left:${x - 7}%;top:${y + 14.2}%;width:14%;height:4.9%"></i>`;
  }
  $("board").innerHTML = doors + PLAN.map((r) => r === "escalier"
    ? `<button class="room stairs" disabled aria-label="Escalier">${img("escalier")}${weather("escalier")}<b class="plate">Départ</b></button>`
    : `<button class="room" data-room="${r}" disabled>${img(r)}${weather(r)}<b class="plate">${nameOf(r)}</b></button>`).join("") +
    game.players.map((_, i) => `<div class="pawn" data-pawn="${i}">${img(`pion${i}`, "webp")}</div>`).join("");
  draw();
}

function draw() {
  $("seats").innerHTML = game.players.map((p, i) =>
    `<li class="${i === game.turn ? "on" : ""} ${p.out ? "out" : ""}" style="--c:${COLORS[i]}" title="${esc(p.name)}">${esc(p.name[0].toUpperCase())}</li>`).join("");
  game.players.forEach((p, i) => {
    const at = PLAN.indexOf(p.room);
    const pawn = $("board").querySelector(`[data-pawn="${i}"]`);
    pawn.style.left = `${((at % 3) + 0.5 + SLOTS[i][0]) * 33.33}%`;
    pawn.style.top = `${(Math.floor(at / 3) + 0.5 + SLOTS[i][1]) * 33.33 - 2}%`;
  });
}

function panel(html) { $("panel").innerHTML = html; }
const talk = () => `<ul class="talk">${lines.slice(-5).map(([i, t]) =>
  `<li><i style="--c:${COLORS[i]}">${esc(game.players[i].name[0].toUpperCase())}</i><span>${t}</span></li>`).join("")}</ul>`;
function tell(i, text) {
  lines.push([i, text]);
  game.log.push(`${game.players[i].name} : ${text.replace(/<[^>]+>/g, "")}`);
}

// Attend un appui sur un des boutons [data-go] et renvoie sa valeur.
function press(root) {
  const id = run;
  return new Promise((ok) => {
    root.querySelectorAll("[data-go]").forEach((b) => {
      b.onclick = () => { if (id === run) ok(b.dataset.go); };
    });
  });
}

/* ---------- Fenêtres ---------- */

const sheet = $("sheet");
let closable = true;
sheet.addEventListener("cancel", (e) => { if (!closable) e.preventDefault(); });
function open(html, canClose = false, style = "") {
  closable = canClose;
  sheet.className = style;
  sheet.innerHTML = `<div class="stack">${html}</div>`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
async function ask(html) {
  open(html);
  const value = await press(sheet);
  sheet.close();
  return value;
}

// Le téléphone change de mains : rien de secret ne reste à l'écran.
async function passTo(i) {
  if (viewer === i) return;
  viewer = i;
  if (humans() < 2) return;
  await ask(`<h2 class="center">Passe le téléphone à ${label(i)}</h2><p class="center">Les autres ne regardent pas !</p><button class="go" data-go="1">C'est moi, ${label(i)}</button>`);
}

/* ---------- Carnet ---------- */

function status(me, view) {
  const p = game.players[me];
  return (c) => {
    if (p.hand.includes(c)) return { cls: "mine known", note: "Ma carte" };
    if (c in p.seen) return { cls: "known", note: `Vue : ${label(p.seen[c])}` };
    if (p.help && view.owner[c].includes(1)) return { cls: "known", note: `Déduit : ${label(view.owner[c].indexOf(1))}` };
    if (p.help && !view.candidates[kindOf(c)].includes(c)) return { cls: "known", note: "Innocentée" };
    return { cls: p.notes[c] ? "flag" : "", note: "" };
  };
}
const statusOf = (me) => status(me, deduce(game, me, Boolean(game.players[me].help)));

function notebook() {
  const me = viewer, p = game.players[me];
  const st = statusOf(me);
  open(`<div class="grip" id="grip" aria-hidden="true"></div><h2 class="center">Carnet de ${label(me)}</h2>
    <p class="center">Les cartes barrées sont hors de cause. Touche une carte pour la marquer d'un « ? ».</p>
    ${KINDS.map((k) => `<h3>${TITLES[k]}</h3><div class="cards">${CARDS[k].map((c) => cardHtml(c, { ...st(c), tag: "button" })).join("")}</div>`).join("")}
    <button class="wide" id="helpBtn">${p.help ? "Aide activée : retirer" : "Aide-moi à déduire"}</button>
    <details><summary>Tout ce qui s'est dit</summary><ul class="talk">${game.log.slice().reverse().map((l) => `<li>${esc(l)}</li>`).join("")}</ul></details>
    <div class="stick"><button class="go" data-go="1">Fermer</button></div>`, true, "book");
  press(sheet).then(putAway);
  pullDown($("grip"));
  $("helpBtn").onclick = () => { p.help = !p.help; const y = sheet.scrollTop; notebook(); sheet.scrollTop = y; };
  sheet.querySelectorAll("button.card").forEach((b) => {
    b.onclick = () => {
      if (b.classList.contains("known")) return;
      p.notes[b.dataset.card] = !p.notes[b.dataset.card];
      b.classList.toggle("flag", p.notes[b.dataset.card]);
      buzz(12);
    };
  });
}

// Le calepin se range en glissant vers le bas.
function putAway() {
  if (calm.matches) return sheet.close();
  const slide = sheet.animate([{ transform: getComputedStyle(sheet).transform }, { transform: "translateY(100%)" }], { duration: 220, easing: "ease-in" });
  slide.onfinish = () => { sheet.style.transform = ""; sheet.close(); };
}
function pullDown(grip) {
  let start = null;
  grip.onpointerdown = (e) => { start = e.clientY; grip.setPointerCapture(e.pointerId); };
  grip.onpointermove = (e) => { if (start !== null) sheet.style.transform = `translateY(${Math.max(0, e.clientY - start)}px)`; };
  grip.onpointerup = grip.onpointercancel = (e) => {
    if (start === null) return;
    const far = e.clientY - start > 70;
    start = null;
    if (far) putAway(); else sheet.style.transform = "";
  };
}
const showBook = () => { if (!sheet.open && viewer >= 0) notebook(); };
// L'onglet du bas : on le touche, ou on le tire vers le haut.
{
  let start = null;
  $("tab").onpointerdown = (e) => { start = e.clientY; $("tab").setPointerCapture(e.pointerId); };
  $("tab").onpointermove = (e) => { if (start !== null && start - e.clientY > 18) { start = null; showBook(); } };
  $("tab").onpointerup = () => { start = null; };
  $("tab").onclick = showBook;
}

/* ---------- Choix d'une hypothèse ou d'une accusation ---------- */

async function choose(me, kinds, title, text, action, danger) {
  const st = statusOf(me);
  const chosen = {};
  open(`<h2>${title}</h2><p>${text}</p>
    ${kinds.map((k) => `<h3>${TITLES[k]}</h3><div class="cards">${CARDS[k].map((c) => cardHtml(c, { ...st(c), tag: "button", attr: 'aria-pressed="false"' })).join("")}</div>`).join("")}
    <div class="stick row"><button data-go="">Annuler</button><button class="${danger ? "danger" : "go"}" data-go="ok" disabled>${action}</button></div>`);
  const ok = sheet.querySelector('[data-go="ok"]');
  sheet.querySelectorAll(".card").forEach((b) => {
    b.onclick = () => {
      const k = kindOf(b.dataset.card);
      chosen[k] = b.dataset.card;
      for (const c of CARDS[k]) sheet.querySelector(`[data-card="${c}"]`).setAttribute("aria-pressed", String(c === chosen[k]));
      ok.disabled = kinds.some((x) => !chosen[x]);
    };
  });
  const go = await press(sheet);
  sheet.close();
  return go ? chosen : null;
}

/* ---------- Déroulement ---------- */

// Interroge les autres joueurs et renvoie { shower, card }.
async function question(asker, guess) {
  const { passed, shower, match } = askOrder(game, asker, guess);
  tell(asker, `« Je pense à <b>${sentence(guess)}</b>. »`);
  if (passed.length) tell(passed[passed.length - 1], passed.length > 1 ? `${passed.map(label).join(", ")} : aucune de ces cartes.` : "« Je n'ai aucune de ces cartes. »");
  let card = null;
  if (shower !== null) {
    if (game.players[shower].bot) card = botShow(game, asker, match);
    else {
      await passTo(shower);
      card = await ask(`<h2>${label(asker)} t'interroge</h2><p>« ${sentence(guess)} ? »</p>
        <p><b>${match.length > 1 ? "Choisis la carte à lui montrer en secret." : "Tu dois lui montrer cette carte, en secret."}</b></p>
        <div class="cards">${match.map((c) => cardHtml(c, { tag: "button", attr: `data-go="${c}"` })).join("")}</div>`);
    }
    tell(shower, `montre une carte à ${label(asker)}.`);
  }
  record(game, asker, guess, passed, shower, card);
  return { shower, card };
}

// Dé à trois valeurs (1, 2, 3 en double). TURN amène la valeur tirée sur le dessus.
const FACES = { top: 1, bottom: 1, front: 2, back: 2, right: 3, left: 3 };
const TURN = { 1: "rotateX(0deg) rotateZ(0deg)", 2: "rotateX(90deg) rotateZ(0deg)", 3: "rotateX(0deg) rotateZ(-90deg)" };
const SPOTS_ON = { 1: [5], 2: [1, 9], 3: [1, 5, 9] };
const tray = (n) => `<div class="tray" role="img" aria-label="Dé : ${n}">${img("orage")}<i class="flash"></i>
  <div class="throw"><i class="shade"></i><div class="hop"><div class="tilt"><div class="cube" style="transform:${TURN[n]}">${Object.entries(FACES).map(([side, v]) =>
    `<span class="${side}">${SPOTS_ON[v].map((p) => `<i style="grid-area:${Math.ceil(p / 3)}/${((p - 1) % 3) + 1}"></i>`).join("")}</span>`).join("")}</div></div></div></div></div>`;

async function rollDie(i) {
  const n = 1 + rnd(3);
  panel(`${lines.length ? talk() : ""}${tray(n)}`);
  const box = $("panel");
  const time = { duration: 1700, easing: "cubic-bezier(.2,.65,.35,1)" };
  play3d(box.querySelector(".cube"), [{ transform: "rotateX(900deg) rotateZ(630deg)" }, { transform: TURN[n] }], time);
  play3d(box.querySelector(".throw"), [{ transform: "translate(-150px, 26px)" }, { transform: "translate(34px, -8px)", offset: 0.62 }, { transform: "none" }], time);
  play3d(box.querySelector(".hop"), [0, -74, 0, -36, 0, -12, 0].map((y, k) => ({ transform: `translateY(${y}px)`, offset: [0, 0.16, 0.36, 0.52, 0.68, 0.78, 0.88][k], easing: k % 2 ? "ease-in" : "ease-out" })).concat({ transform: "none", offset: 1 }), { duration: 1700 });
  buzz(25, 260, 18, 300, 12);
  await wait(calm.matches ? 500 : 1950);
  return n;
}

/* ---------- Déplacement ---------- */

const center = (room) => { const at = PLAN.indexOf(room); return [((at % 3) + 0.5) * 33.33, (Math.floor(at / 3) + 0.5) * 33.33]; };

// Le pion suit les portes : d'abord en ligne, puis en colonne, avec une trace dorée.
async function walk(i, to) {
  const p = game.players[i], from = p.room;
  const [x0, y0] = center(from), [x1, y1] = center(to);
  const board = $("board"), pawn = board.querySelector(`[data-pawn="${i}"]`);
  board.insertAdjacentHTML("beforeend", `<svg class="trail" viewBox="0 0 100 100" aria-hidden="true"><path d="M${x0} ${y0}H${x1}V${y1}"/></svg>`);
  const trail = board.lastElementChild;
  p.room = to;
  if (x0 !== x1 && y0 !== y1) {
    pawn.style.left = `${x1 + SLOTS[i][0] * 33.33}%`;
    await wait(620);
  }
  draw();
  await wait(700);
  buzz(15);
  trail.remove();
}

// La pièce s'agrandit et s'éclaire quand on y entre.
async function enter(room) {
  const tile = $("board").querySelector(`[data-room="${room}"]`);
  $("board").insertAdjacentHTML("beforeend", `<div class="closeup">${img(room)}${weather(room)}<b class="plate">Arrivée ${NAMES[room][1]}</b></div>`);
  const big = $("board").lastElementChild;
  const a = tile.getBoundingClientRect(), b = big.getBoundingClientRect();
  play3d(big, [{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width}, ${a.height / b.height})`, opacity: 0.5 }, { transform: "none", opacity: 1 }], { duration: 550, easing: "cubic-bezier(.2,.8,.3,1)" });
  await wait(1700);
  big.remove();
}

/* ---------- Mise en scène de l'accusation ---------- */

async function climax(i, guess, right) {
  open(`<div class="stage">${img("accuse")}</div><p class="center">${label(i)} accuse...</p>
    <div class="velvet">${KINDS.map((k) => cardHtml(guess[k], { cls: "flip" })).join("")}</div>`, false, "climax");
  buzz(40);
  await wait(calm.matches ? 900 : 4300);
  sheet.classList.add(right ? "gold" : "wrong");
  sheet.querySelector(".velvet").insertAdjacentHTML("beforeend", right
    ? `<b class="verdict">Coupable !</b>${Array.from({ length: 26 }, (_, k) => `<i class="spark" style="--a:${k * 14}deg;--d:${90 + (k * 37) % 110}px;animation-delay:${(k % 5) * 0.06}s"></i>`).join("")}`
    : '<b class="verdict">Erreur</b>');
  buzz(...(right ? [60, 60, 60, 60, 160] : [180]));
  await wait(calm.matches ? 900 : 2300);
  sheet.close();
}

async function accuse(i, guess) {
  tell(i, `« <b>J'accuse ${sentence(guess)} !</b> »`);
  await climax(i, guess, isRight(game, guess));
  if (isRight(game, guess)) return finish(i);
  game.players[i].out = true;
  tell(i, "s'est trompé et ne peut plus enquêter.");
  draw();
  if (!game.players[i].bot) {
    await ask(`<h2>Raté !</h2><p>Ce n'est pas la bonne solution. Tu continues à montrer tes cartes, mais tu ne joues plus.</p><button class="go" data-go="1">Continuer</button>`);
  }
  if (game.players.every((p) => p.out || p.bot)) return finish(null);
}

async function finish(winner) {
  game.over = true;
  forget();
  const s = game.solution;
  const w = winner === null ? null : game.players[winner];
  const title = !w ? "L'affaire reste sans coupable" : w.bot ? `${esc(w.name)} a trouvé avant toi !` : humans() > 1 ? `Bravo ${esc(w.name)} !` : "Bravo, affaire résolue !";
  const go = await ask(`<h2 class="center">${title}</h2>
    <div class="cards">${KINDS.map((k) => cardHtml(s[k], { cls: winner === null ? "flip" : "" })).join("")}</div>
    <p class="center">C'était <b>${sentence(s)}</b>. Le comte s'en tire avec une belle bosse.</p>
    <button class="go" data-go="again">Rejouer</button><button class="wide" data-go="home">Accueil</button>`);
  if (go === "again") start(newGame(game.players.map(({ name, bot }) => ({ name, bot })), game.level));
  else home();
  throw new Stopped();
}

async function humanTurn(i) {
  const p = game.players[i];
  await passTo(i);
  const recap = lines.length ? talk() : `<p class="center">${game.round === 1 ? "Lance le dé, puis choisis une pièce à fouiller." : ""}</p>`;
  panel(`<h2 class="center">À toi, ${label(i)} !</h2>${recap}<div class="turn"><div class="die still">${dieSvg(3)}</div><div><button class="go" data-go="roll">Lancer le dé</button><button class="wide danger" data-go="accuse">Je connais la solution</button></div></div>`);
  for (;;) {
    const go = await press($("panel"));
    if (go === "roll") break;
    if (await tryAccuse(i)) return;
  }
  lines = [];
  const n = await rollDie(i);
  const options = reachable(p.room, n);
  $("board").classList.add("choosing");
  panel(`${tray(n)}<h2 class="center">Choisis une pièce éclairée</h2><p class="center">Tu peux avancer de ${n} pièce${n > 1 ? "s" : ""}.</p>`);
  const target = await new Promise((ok) => {
    $("board").querySelectorAll("[data-room]").forEach((b) => {
      const can = options.includes(b.dataset.room);
      b.disabled = !can;
      b.classList.toggle("open", can);
      b.onclick = () => ok(b.dataset.room);
    });
  });
  $("board").classList.remove("choosing");
  $("board").querySelectorAll(".room").forEach((b) => { b.disabled = true; b.classList.remove("open"); });
  panel('<h2 class="center">En route...</h2>');
  await walk(i, target);
  panel(`<h2 class="center">${nameOf(p.room)}</h2><p class="center">Tu inspectes les lieux...</p>`);
  await enter(p.room);

  let guess = null;
  while (!guess) {
    guess = await choose(i, ["who", "what"], `Que s'est-il passé ${NAMES[p.room][1]}&nbsp;?`, "Choisis un suspect et un objet. Les autres devront te montrer une carte s'ils en ont une.", "Interroger");
    if (!guess) {
      panel(`<h2>${nameOf(p.room)}</h2><p>Tu dois interroger les autres joueurs.</p><div class="row"><button class="go" data-go="1">Interroger</button></div>`);
      await press($("panel"));
    }
  }
  const { shower, card } = await question(i, { ...guess, where: p.room });
  await passTo(i);
  if (card) {
    await ask(`<h2 class="center">${label(shower)} te montre</h2><div class="solo">${cardHtml(card, { cls: "flip stamped" })}</div>
      <p class="center">${nameOf(card)} est donc hors de cause. C'est noté dans ton carnet.</p><button class="go" data-go="1">Compris</button>`);
  } else {
    await ask(`<h2 class="center">Personne n'a ces cartes !</h2><p class="center">Celles que tu n'as pas en main sont donc la solution. Regarde bien ton carnet.</p><button class="go" data-go="1">Compris</button>`);
  }
  panel(`${talk()}<div class="row"><button class="go" data-go="end">Finir mon tour</button></div><button class="wide danger" data-go="accuse">Je connais la solution</button>`);
  for (;;) {
    if ((await press($("panel"))) === "end" || (await tryAccuse(i))) break;
  }
  lines = [];
}

async function tryAccuse(i) {
  const guess = await choose(i, KINDS, "J'accuse...", "Attention : si tu te trompes, tu ne joues plus.", "J'accuse !", true);
  if (guess) await accuse(i, guess);
  return Boolean(guess);
}

async function botTurn(i) {
  const p = game.players[i];
  const show = () => panel(`<h2>${label(i)} joue</h2>${talk()}`);
  show();
  await wait(700);
  let final = botAccusation(game, i);
  if (!final) {
    await walk(i, botRoom(game, i, 1 + rnd(3)));
    await question(i, botGuess(game, i));
    show();
    await wait(2600);
    final = botAccusation(game, i);
  }
  if (final) {
    show();
    await wait(600);
    await accuse(i, final);
  }
}

async function play() {
  const id = run;
  try {
    while (id === run) {
      const p = game.players[game.turn];
      if (!p.out) {
        store();
        draw();
        await (p.bot ? botTurn(game.turn) : humanTurn(game.turn));
      }
      game.turn = (game.turn + 1) % game.players.length;
      if (game.turn === 0) game.round += 1;
    }
  } catch (e) {
    if (!(e instanceof Stopped)) throw e;
  }
}

async function start(g, resumed) {
  run += 1;
  game = g;
  lines = [];
  viewer = humans() < 2 ? game.players.findIndex((p) => !p.bot) : -1;
  $("home").hidden = true;
  $("table").hidden = false;
  buildBoard();
  panel("");
  scrollTo(0, 0);
  if (!resumed) {
    // Chacun découvre ses cartes en secret.
    for (let i = 0; i < game.players.length; i++) {
      if (game.players[i].bot) continue;
      await passTo(i);
      await ask(`<h2>${humans() > 1 ? `Les cartes de ${label(i)}` : "Tes cartes"}</h2><p>Elles sont innocentes : la solution est ailleurs. Garde-les secrètes.</p>
        <div class="cards">${game.players[i].hand.map((c) => cardHtml(c, { cls: "flip" })).join("")}</div><button class="go" data-go="1">J'ai vu</button>`);
    }
  }
  play();
}

/* ---------- Accueil ---------- */

let setup = { n: 1, level: "facile", names: ["", "", "", ""] };
let hasServer = false;

function home() {
  run += 1;
  if (sheet.open) sheet.close();
  $("table").hidden = true;
  $("home").hidden = false;
  const old = restore();
  $("home").innerHTML = `<div class="crest">${img("blason", "webp")}</div><h1>Minuit au manoir</h1><div class="frieze"></div>
    <div class="poster"><div>${img("salon")}${weather("salon")}</div></div><p class="center lead">Le comte a été assommé !<br>Qui, avec quoi, et où ?</p>
    ${old ? '<button class="go" id="resume">Reprendre la partie</button>' : ""}
    <div><h3 id="l1">Combien êtes-vous autour du téléphone ?</h3><div class="choice" role="group" aria-labelledby="l1">${[1, 2, 3, 4].map((n) => `<button data-n="${n}" aria-pressed="${n === setup.n}">${n}</button>`).join("")}</div></div>
    <div class="names">${Array.from({ length: setup.n }, (_, i) => `<input id="name${i}" maxlength="14" value="${esc(setup.names[i])}" placeholder="${setup.n > 1 ? `Prénom du joueur ${i + 1}` : "Ton prénom"}" aria-label="Prénom du joueur ${i + 1}">`).join("")}</div>
    ${setup.n < 4 ? `<div><h3 id="l2">Force de l'ordinateur</h3><div class="choice" role="group" aria-labelledby="l2">${["facile", "normal"].map((l) => `<button data-l="${l}" aria-pressed="${l === setup.level}">${l === "facile" ? "Facile" : "Difficile"}</button>`).join("")}</div></div>` : ""}
    <button class="go" id="startBtn">${old ? "Nouvelle partie" : "Jouer"}</button>
    <button class="wide" id="rulesBtn">Comment jouer</button>
    <nav class="links" ${hasServer ? "" : "hidden"}><a href="petits.html">Le jeu des petits</a><a href="grande.html">Enquête à plusieurs téléphones</a></nav>`;
  const keep = () => { for (let i = 0; i < setup.n; i++) setup.names[i] = $(`name${i}`).value; };
  $("home").querySelectorAll("[data-n]").forEach((b) => { b.onclick = () => { keep(); setup.n = Number(b.dataset.n); home(); }; });
  $("home").querySelectorAll("[data-l]").forEach((b) => { b.onclick = () => { keep(); setup.level = b.dataset.l; home(); }; });
  if (old) $("resume").onclick = () => start(old, true);
  $("rulesBtn").onclick = rules;
  $("startBtn").onclick = () => {
    keep();
    const people = Array.from({ length: setup.n }, (_, i) => ({ name: setup.names[i].trim() || (setup.n > 1 ? `Joueur ${i + 1}` : "Détective"), bot: false }));
    const bots = BOTS.filter((b) => !people.some((p) => p.name.toLowerCase() === b.toLowerCase()));
    while (people.length < 4) people.push({ name: bots.shift(), bot: true });
    start(newGame(people, setup.level));
  };
}

function rules() {
  open(`<h2>Comment jouer</h2><p>Trois cartes sont cachées : <b>un suspect, un objet et un lieu</b>. C'est la solution. Les autres sont partagées entre les joueurs.</p>
    <ol class="rules"><li><span><b>Avance.</b> Lance le dé et touche une pièce éclairée.</span></li>
    <li><span><b>Interroge.</b> Choisis un suspect et un objet. Le premier joueur qui a une de ces cartes te la montre en secret.</span></li>
    <li><span><b>Élimine.</b> Une carte montrée est hors de cause. Ton carnet la barre pour toi.</span></li>
    <li><span><b>Accuse.</b> Quand il ne reste qu'une possibilité, touche « Je connais la solution ». Une erreur, et tu ne joues plus !</span></li></ol>
    <button class="go" data-go="1">Compris</button>`, true);
  press(sheet).then(() => sheet.close());
}

$("bookBtn").onclick = showBook;
$("quit").onclick = async () => {
  if (sheet.open) return;
  open(`<h2>Menu</h2><button class="go" data-go="stay">Continuer la partie</button><button class="wide" data-go="rules">Comment jouer</button><button class="wide" data-go="home">Quitter (la partie est gardée)</button>`, true);
  const go = await press(sheet);
  sheet.close();
  if (go === "rules") rules();
  if (go === "home") home();
};

home();
// Les autres jeux ne sont proposés que si le serveur du projet répond.
fetch("health").then((r) => r.json()).then((d) => {
  hasServer = d.ok === true;
  const links = document.querySelector(".links");
  if (hasServer && links) links.hidden = false;
}).catch(() => {});
}
