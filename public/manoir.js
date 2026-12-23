// Affichage et déroulement de « Minuit au manoir ». Règles : moteur.js. Dessins : scenes.js.
"use strict";
{
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const COLORS = ["#45d0bd", "#ffb3a7", "#f6cf5a", "#a9b8ff"];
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

const THINGS = {
  poison: '<path d="M40 8h20v12l-4 4v14q24 10 24 32 0 22-30 22T20 70q0-22 24-32V24l-4-4z" fill="#d5f0ee"/><path d="M24 62q26-10 52 0 6 26-26 26T24 62z" fill="#7a4fc0"/><circle cx="42" cy="72" r="5" fill="#b795ee"/><circle cx="58" cy="66" r="3.5" fill="#b795ee"/><path d="M39 4h22v10H39z" fill="#a4603a"/><path d="M30 58q2-8 9-12" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>',
  parapluie: '<path d="M50 14v66q0 12-10 12t-10-10" stroke="#6b3a20" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M6 52Q12 12 50 12t44 40q-8-8-15 0-7-8-14 0-8-8-15 0-7-8-15 0-7-8-14 0-7-8-15 0z" fill="#3e7cb1"/><path d="M50 12q-16 14-15 40 7-8 15 0 8-8 15 0 1-26-15-40z" fill="#2d5c86"/><path d="M50 6v8" stroke="#6b3a20" stroke-width="5" stroke-linecap="round"/>',
  statuette: '<rect x="24" y="80" width="52" height="13" rx="2" fill="#5a3420"/><path d="M34 80q4-20 8-26-12 0-16-16 12 0 18 6-4-22 6-32 10 10 6 32 6-6 18-6-4 16-16 16 4 6 8 26z" fill="#e2a92e"/><path d="M50 12q10 10 6 32 6-6 18-6-4 16-16 16 4 6 8 26H50z" fill="#b97f14"/><circle cx="50" cy="26" r="3" fill="#fff2c4"/>',
  poele: '<path d="M60 58l30 32" stroke="#6b3a20" stroke-width="11" stroke-linecap="round"/><circle cx="40" cy="38" r="33" fill="#33343f"/><circle cx="40" cy="38" r="25" fill="#555868"/><path d="M24 30q8-12 22-10" stroke="#8b8fa3" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="85" cy="85" r="2.5" fill="#fdeee2"/>',
  marteau: '<path d="M44 34h12l4 60H40z" fill="#b8703c"/><path d="M50 34h6l4 60H50z" fill="#8f5228"/><path d="M22 12h40q18 0 26 20-12-7-24-4v10H22z" fill="#6c7186"/><path d="M14 10h12v30H14z" fill="#454a5c"/><path d="M28 16h32" stroke="#a9afc4" stroke-width="4" stroke-linecap="round"/>',
  foulard: '<path d="M14 30q36-24 72 0-6 18-28 18l20 40-18 6-14-40-18 34-16-8 24-34Q18 46 14 30z" fill="#c92a4b"/><path d="M58 48l20 40-18 6-14-40z" fill="#9b1a37"/><g fill="#ffd9c9"><circle cx="30" cy="31" r="4"/><circle cx="50" cy="27" r="4"/><circle cx="70" cy="32" r="4"/><circle cx="62" cy="70" r="4"/><circle cx="26" cy="72" r="4"/></g><circle cx="48" cy="46" r="9" fill="#e6567a"/>'
};
const STAIRS = '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" fill="#6d3a2c"/><path d="M30 100V24h40v76z" fill="#c92a4b"/><path d="M22 34h56M20 46h60M18 58h64M16 70h68M14 82h72M12 94h76" stroke="#3a0b1b" stroke-width="3"/><path d="M22 24v76M78 24v76" stroke="#e2a92e" stroke-width="5"/><circle cx="22" cy="24" r="6" fill="#e2a92e"/><circle cx="78" cy="24" r="6" fill="#e2a92e"/></svg>';

function art(card) {
  const k = kindOf(card);
  if (k === "who") return `<div class="art">${portraitSvg(card)}</div>`;
  if (k === "where") return `<div class="art">${sceneSvg(card)}</div>`;
  return `<div class="art thing"><svg viewBox="0 0 100 100" aria-hidden="true">${THINGS[card]}</svg></div>`;
}
const cardHtml = (card, { cls = "", note = "", tag = "div", attr = "" } = {}) =>
  `<${tag} class="card ${cls}" data-card="${card}" ${attr}>${art(card)}<b>${nameOf(card)}</b>${note ? `<small>${note}</small>` : ""}</${tag}>`;
const pawnSvg = (i) => `<svg viewBox="0 0 40 56" aria-hidden="true"><ellipse cx="20" cy="50" rx="17" ry="5" fill="#0006"/><path d="M6 48q2-20 10-26h8q8 6 10 26-14 7-28 0z" fill="${COLORS[i]}" stroke="#2c0f1a" stroke-width="3"/><circle cx="20" cy="14" r="11" fill="${COLORS[i]}" stroke="#2c0f1a" stroke-width="3"/></svg>`;
const DOTS = { 1: [[30, 30]], 2: [[18, 18], [42, 42]], 3: [[16, 16], [30, 30], [44, 44]] };
const dieSvg = (n) => `<svg viewBox="0 0 60 60" role="img" aria-label="Dé : ${n}"><rect x="3" y="3" width="54" height="54" rx="12" fill="#fdeee2"/>${DOTS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#c92a4b"/>`).join("")}</svg>`;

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

const SLOTS = [[-0.24, 0.02], [0.02, 0.02], [-0.24, 0.24], [0.02, 0.24]];
function buildBoard() {
  let doors = "";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = (c + 0.5) * 33.33, y = (r + 0.5) * 33.33;
    if (c < 2) doors += `<i class="door" style="left:${x + 14}%;top:${y - 4}%;width:6%;height:8%"></i>`;
    if (r < 2) doors += `<i class="door" style="left:${x - 4}%;top:${y + 14}%;width:8%;height:6%"></i>`;
  }
  $("board").innerHTML = doors + PLAN.map((r) => r === "escalier"
    ? `<button class="room stairs" disabled aria-label="Escalier">${STAIRS}<b>Départ</b></button>`
    : `<button class="room" data-room="${r}" disabled>${sceneSvg(r)}<b>${nameOf(r)}</b></button>`).join("") +
    game.players.map((_, i) => `<div class="pawn" data-pawn="${i}">${pawnSvg(i)}</div>`).join("");
  draw();
}

function draw() {
  $("seats").innerHTML = game.players.map((p, i) =>
    `<li class="${i === game.turn ? "on" : ""} ${p.out ? "out" : ""}" style="background:${COLORS[i]}" title="${esc(p.name)}">${esc(p.name[0].toUpperCase())}</li>`).join("");
  game.players.forEach((p, i) => {
    const at = PLAN.indexOf(p.room);
    const pawn = $("board").querySelector(`[data-pawn="${i}"]`);
    pawn.style.left = `${((at % 3) + 0.5 + SLOTS[i][0]) * 33.33}%`;
    pawn.style.top = `${(Math.floor(at / 3) + 0.5 + SLOTS[i][1]) * 33.33 - 2}%`;
  });
}

function panel(html) { $("panel").innerHTML = html; }
const talk = () => `<ul class="talk">${lines.slice(-5).map(([i, t]) =>
  `<li><i style="background:${COLORS[i]}">${esc(game.players[i].name[0].toUpperCase())}</i><span>${t}</span></li>`).join("")}</ul>`;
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
function open(html, canClose = false) {
  closable = canClose;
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
  open(`<h2>Carnet de ${label(me)}</h2>
    <p>Les cartes barrées sont hors de cause. Touche une carte pour la marquer d'un « ? ».</p>
    ${KINDS.map((k) => `<h3>${TITLES[k]}</h3><div class="cards">${CARDS[k].map((c) => cardHtml(c, { ...st(c), tag: "button" })).join("")}</div>`).join("")}
    <button class="wide" id="helpBtn">${p.help ? "Aide activée : retirer" : "Aide-moi à déduire"}</button>
    <details><summary>Tout ce qui s'est dit</summary><ul class="talk">${game.log.slice().reverse().map((l) => `<li>${esc(l)}</li>`).join("")}</ul></details>
    <div class="stick"><button class="go" data-go="1">Fermer</button></div>`, true);
  press(sheet).then(() => sheet.close());
  $("helpBtn").onclick = () => { p.help = !p.help; const y = sheet.scrollTop; notebook(); sheet.scrollTop = y; };
  sheet.querySelectorAll("button.card").forEach((b) => {
    b.onclick = () => {
      if (b.classList.contains("known")) return;
      p.notes[b.dataset.card] = !p.notes[b.dataset.card];
      b.classList.toggle("flag", p.notes[b.dataset.card]);
    };
  });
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

async function rollDie(i) {
  const n = 1 + rnd(3);
  for (let t = 0; t < 7; t++) {
    panel(`${talk()}<div class="die">${dieSvg(1 + rnd(3))}</div>`);
    await wait(80);
  }
  panel(`${talk()}<div class="die">${dieSvg(n)}</div>`);
  return n;
}

async function accuse(i, guess) {
  tell(i, `« <b>J'accuse ${sentence(guess)} !</b> »`);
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
    <div class="cards">${KINDS.map((k) => cardHtml(s[k], { cls: "flip" })).join("")}</div>
    <p class="center">C'était <b>${sentence(s)}</b>. Le comte s'en tire avec une belle bosse.</p>
    <button class="go" data-go="again">Rejouer</button><button class="wide" data-go="home">Accueil</button>`);
  if (go === "again") start(newGame(game.players.map(({ name, bot }) => ({ name, bot })), game.level));
  else home();
  throw new Stopped();
}

async function humanTurn(i) {
  const p = game.players[i];
  await passTo(i);
  const recap = lines.length ? talk() : `<p>${game.round === 1 ? "Lance le dé, puis choisis une pièce à fouiller." : ""}</p>`;
  panel(`<h2>À toi, ${label(i)} !</h2>${recap}<div class="row"><button class="go" data-go="roll">Lancer le dé</button></div><button class="wide danger" data-go="accuse">Je connais la solution</button>`);
  for (;;) {
    const go = await press($("panel"));
    if (go === "roll") break;
    if (await tryAccuse(i)) return;
  }
  lines = [];
  const n = await rollDie(i);
  const options = reachable(p.room, n);
  $("board").classList.add("choosing");
  panel(`<div class="die">${dieSvg(n)}</div><h2 class="center">Choisis une pièce éclairée</h2><p class="center">Tu peux avancer de ${n} pièce${n > 1 ? "s" : ""}.</p>`);
  p.room = await new Promise((ok) => {
    $("board").querySelectorAll("[data-room]").forEach((b) => {
      const can = options.includes(b.dataset.room);
      b.disabled = !can;
      b.classList.toggle("open", can);
      b.onclick = () => ok(b.dataset.room);
    });
  });
  $("board").classList.remove("choosing");
  $("board").querySelectorAll(".room").forEach((b) => { b.disabled = true; b.classList.remove("open"); });
  draw();
  panel(`<h2 class="center">${nameOf(p.room)}</h2>`);
  await wait(650);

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
    await ask(`<h2 class="center">${label(shower)} te montre</h2><div class="solo">${cardHtml(card, { cls: "flip" })}</div>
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
    p.room = botRoom(game, i, 1 + rnd(3));
    draw();
    await wait(900);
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
  $("home").innerHTML = `<div class="poster">${sceneSvg("salon")}<p>Le comte a été assommé ! Qui, avec quoi, et où ?</p></div>
    <h1>Minuit au manoir</h1>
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

$("bookBtn").onclick = () => { if (!sheet.open && viewer >= 0) notebook(); };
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
