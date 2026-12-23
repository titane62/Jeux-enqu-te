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
const TRAITS = {
  Rose: ["impulsif", "impulsive, elle accuse parfois trop vite"], Basile: ["bavard", "bavard, il montre ses cartes sans réfléchir"],
  Odile: ["secret", "secrète, elle remontre la même carte"], Gaspard: ["bluffeur", "bluffeur, il interroge sur ses propres cartes"]
};
// Un pouvoir par personnage. when : au début du tour, après une question, ou automatique.
const POWERS = {
  helene: { name: "Clefs du manoir", text: "Un passage secret te mène où tu veux, une fois.", when: "start" },
  ines: { name: "Intuition", text: "Quand un joueur n'a rien à montrer, découvre une carte en bonus, une fois.", when: "after" },
  lea: { name: "Coup de théâtre", text: "Pose une deuxième question dans la même pièce, une fois.", when: "after" },
  paul: { name: "Diagnostic", text: "Un joueur doit te montrer un de ses suspects, une fois.", when: "start" },
  victor: { name: "Expertise", text: "Si tu fais 1, le dé est relancé. À chaque tour !", when: "auto" },
  marc: { name: "Carnet indiscret", text: "Regarde la dernière carte montrée entre deux autres joueurs, une fois.", when: "start" }
};
// Cartes événement : tirées au début d'une manche, elles durent toute la manche.
const EVENTS = {
  panne: { title: "Panne d'électricité", text: "Tout le monde avance d'une seule pièce.", image: "bibliotheque" },
  tempete: { title: "Tempête", text: "Le jardin est inaccessible.", image: "orage" },
  cri: { title: "Un cri dans la nuit", text: "Les joueurs au théâtre ou au salon dévoilent un objet à tous.", image: "scene" },
  rumeur: { title: "Rumeur indiscrète", text: "Chacun découvre en secret une carte de son voisin. Regarde ton carnet.", image: "loges" },
  lune: { title: "Clair de lune", text: "On y voit mieux : tout le monde avance d'une pièce de plus.", image: "jardin" },
  courant: { title: "Courant d'air", text: "Une carte s'envole et tombe face visible.", image: "hall" }
};
const LIMIT = 60; // mode coopératif : le coupable s'enfuit à 1 h
// Trois détails à examiner par pièce : [x, y en % de l'illustration, nom, anecdote].
const DETAILS = {
  bibliotheque: [[33, 45, "L'échelle", "Un barreau est plus propre que les autres. Quelqu'un y grimpe souvent."], [69, 50, "La lampe", "Elle est encore chaude. On lisait ici il y a peu."], [85, 70, "Le globe", "Il s'ouvre ! Dedans : deux verres et une bouteille de porto."]],
  salon: [[24, 42, "L'horloge", "Elle avance de cinq minutes. Le comte détestait être en retard."], [50, 74, "La cheminée", "Un coin de papier brûlé : « ...ce soir, à minuit... »"], [73, 58, "Le gramophone", "Le disque tourne encore, mais la musique s'est arrêtée."]],
  bureau: [[17, 80, "Le coffre", "Trois rayures toutes fraîches autour de la serrure."], [15, 32, "Le portrait", "L'arrière-grand-père du comte. Son regard te suit dans la pièce."], [52, 38, "La lampe", "Sous l'abat-jour, une minuscule clef est collée."]],
  cuisine: [[87, 62, "Le gâteau", "Une part a disparu. La cuisinière est furieuse."], [70, 42, "Les casseroles", "Elles se balancent doucement... sans courant d'air."], [25, 74, "Le fourneau", "Encore brûlant. Qui cuisine à cette heure ?"]],
  hall: [[21, 80, "Le porte-parapluies", "Il est trempé. Quelqu'un est sorti sous l'orage."], [50, 22, "Le vitrail", "À chaque éclair, il dessine un corbeau sur le sol."], [84, 86, "Le billet", "Un aller simple pour Venise, daté de demain."]],
  jardin: [[28, 28, "La lanterne", "Des papillons de nuit y dansent en rond."], [56, 80, "Les empreintes", "Elles vont vers le manoir... et n'en reviennent pas."], [83, 72, "Le chat", "Il a tout vu. Il ne dira rien sans une sardine."]],
  scene: [[28, 22, "Le projecteur", "Il est réglé sur une place vide du premier rang."], [50, 50, "Le rideau", "Il a bougé. Non ? Tu en es sûr ?"], [62, 88, "La rampe", "Une perle a roulé entre deux ampoules."]],
  loges: [[25, 38, "Le miroir", "Un message au rouge à lèvres, effacé trop vite."], [68, 58, "Les costumes", "Un cintre est vide. Il manque une cape noire."], [84, 86, "La lettre", "« Mon cœur, brûle cette lettre. » Personne ne l'a brûlée."]]
};
const CONFESS = {
  helene: "« Trente ans que j'astique son argenterie sans un merci ! » s'écrie-t-elle en jetant son tablier.",
  ines: "« Il voulait me déshériter... J'ai perdu la tête. » Ses bijoux tremblent à son cou.",
  lea: "Elle salue, comme à la fin d'une pièce : « Mon plus beau rôle, avouez-le ! »",
  paul: "Il essuie ses lunettes en soupirant : « Le comte allait révéler mon erreur de diagnostic. »",
  victor: "Son lorgnon tombe à terre. « Cette collection aurait dû me revenir ! »",
  marc: "Il referme son carnet : « Il me fallait un scoop. Je l'ai fabriqué. »"
};
const PROOF = {
  poison: "La potion n'était qu'un puissant somnifère.", parapluie: "Le parapluie était encore humide.", statuette: "La statuette portait encore ses empreintes.",
  poele: "La poêle a gardé la forme du crâne du comte.", marteau: "Le marteau était caché sous un tapis.", foulard: "Le foulard tendu dans le noir a fait trébucher le comte."
};
const CASES = {
  libre: { title: "Partie libre", story: "Le comte a été assommé ! Qui, avec quoi, et où ?", image: "salon", clue: "Aucun indice au départ." },
  express: { title: "Partie express", story: "Le train du comte part dans dix minutes. Il faut faire vite !", image: "hall", reveal: [["who", 2], ["what", 2], ["where", 3]], clue: "Environ 10 minutes, 7 cartes déjà écartées." },
  bal: { title: "Le bal masqué", story: "Minuit sonne, les masques tombent... et le comte aussi. Deux invités dansaient devant tout le monde.", image: "scene", reveal: [["who", 2]], clue: "2 suspects déjà innocentés.", level: "facile" },
  testament: { title: "Le testament volé", story: "Le testament a disparu et le comte gît à terre. Les domestiques ont déjà fouillé deux pièces.", image: "bureau", reveal: [["where", 2]], clue: "2 lieux déjà écartés.", level: "normal" },
  boudoir: { title: "Le secret du boudoir", story: "Une lettre parfumée, un cœur de cire, un comte assommé. Un seul objet a été écarté.", image: "loges", reveal: [["what", 1]], clue: "1 objet écarté, adversaires redoutables.", level: "normal" }
};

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

const cardHtml = (card, { cls = "", note = "", stamp = "", tag = "div", attr = "" } = {}) =>
  `<${tag} class="card ${cls}" data-card="${card}" data-stamp="${stamp || stampOf(card)}" ${attr}>${art(card)}<b class="plate">${nameOf(card)}</b>${note ? `<small>${note}</small>` : ""}${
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
const SOLVED = "minuit-affaires";
const STATS = "minuit-palmares";
const stats = () => { try { return { games: 0, wins: 0, tries: 0, right: 0, rooms: {}, badges: [], ...JSON.parse(localStorage.getItem(STATS)) }; } catch { return { games: 0, wins: 0, tries: 0, right: 0, rooms: {}, badges: [] }; } };
const keepStats = (change) => { const s = stats(); change(s); try { localStorage.setItem(STATS, JSON.stringify(s)); } catch {} return s; };
const BADGES = {
  lame: ["Fine lame", "Gagner sans aucune erreur"], bluff: ["Coup de bluff", "Gagner avant la 5e manche"],
  lieux: ["Maître des lieux", "Visiter les 8 pièces"], horloge: ["Plus vite que minuit", "Gagner contre l'horloge"], dossiers: ["Affaires classées", "Résoudre toutes les affaires"]
};
const solved = () => { try { return JSON.parse(localStorage.getItem(SOLVED)) || []; } catch { return []; } };
const restore = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } };

const humans = () => game.players.filter((p) => !p.bot).length;
const label = (i) => esc(game.players[i].name);
const of = (name) => (/^[aeiouyhàâéèêëîïôûù]/i.test(name) ? "d'" : "de ") + esc(name);

class Stopped extends Error {}
const wait = (ms) => {
  const id = run;
  return new Promise((ok, no) => {
    const done = () => { if (hurry === done) hurry = null; clearTimeout(timer); if (id === run) ok(); else no(new Stopped()); };
    const timer = setTimeout(done, ms);
    hurry = done;
  });
};
let hurry = null; // un appui sur la table abrège l'attente quand l'ordinateur joue

/* ---------- Plateau ---------- */

const SLOTS = [[-0.38, -0.12], [-0.19, -0.06], [0.0, -0.06], [0.19, -0.12]];
// Porte dérobée dorée, dans les quatre pièces d'angle
const TRAPDOOR = '<svg class="secret" viewBox="0 0 30 34" role="img" aria-label="Passage secret"><path d="M3 32V14Q3 2 15 2t12 12v18z" fill="#2a1108" stroke="#f0cf85" stroke-width="3"/><path d="M8 32V15q0-8 7-8t7 8v17z" fill="#ffd36a"/><path d="M11 32l4-14 4 14z" fill="#7a4312"/><circle cx="15" cy="13" r="2.6" fill="#7a4312"/></svg>';
function buildBoard() {
  let doors = "";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const x = (c + 0.5) * 33.33, y = (r + 0.5) * 33.33;
    if (c < 2) doors += `<i class="door" style="left:${x + 14.2}%;top:${y - 7}%;width:4.9%;height:14%"></i>`;
    if (r < 2) doors += `<i class="door flat" style="left:${x - 7}%;top:${y + 14.2}%;width:14%;height:4.9%"></i>`;
  }
  $("board").innerHTML = doors + PLAN.map((r) => r === "escalier"
    ? `<button class="room stairs" disabled aria-label="Escalier">${img("escalier")}${weather("escalier")}<b class="plate">Départ</b></button>`
    : `<button class="room" data-room="${r}" disabled>${img(r)}${weather(r)}${SECRETS.flat().includes(r) ? TRAPDOOR : ""}<b class="plate">${nameOf(r)}</b></button>`).join("") +
    game.players.map((_, i) => `<div class="pawn" data-pawn="${i}">${img(`pion${i}`, "webp")}</div>`).join("");
  draw();
}

function draw() {
  drawClock();
  $("seats").innerHTML = game.players.map((p, i) =>
    `<li class="${i === game.turn ? "on" : ""} ${p.out ? "out" : ""}" style="--c:${COLORS[i]}" title="${esc(p.name)}">${esc(p.name[0].toUpperCase())}</li>`).join("");
  game.players.forEach((p, i) => {
    const at = PLAN.indexOf(p.room);
    const pawn = $("board").querySelector(`[data-pawn="${i}"]`);
    pawn.style.left = `${((at % 3) + 0.5 + SLOTS[i][0]) * 33.33}%`;
    pawn.style.top = `${(Math.floor(at / 3) + 0.5 + SLOTS[i][1]) * 33.33 - 2}%`;
  });
}

function drawClock() {
  $("clock").hidden = !game.coop;
  if (!game.coop) return;
  const m = Math.min(game.minutes, LIMIT), turn = (deg) => `style="transform:rotate(${deg}deg)"`;
  $("clock").innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#fff3d3" stroke="#b98a3a" stroke-width="3"/><path d="M20 5v3M20 32v3M5 20h3M32 20h3" stroke="#5b3410" stroke-width="2"/><path class="hand" ${turn(m / 2)} d="M20 20V11" stroke="#2f1a0e" stroke-width="3"/><path class="hand" ${turn(m * 6)} d="M20 20V6" stroke="#a3122a" stroke-width="2"/></svg>
    <span><b>${m >= 60 ? "1 h" : `Minuit ${m || ""}`}</b> · le coupable s'enfuit à 1 h<i><u style="width:${(m / LIMIT) * 100}%"></u></i></span>`;
}

function panel(html) { $("panel").innerHTML = html; }
const talk = () => `<ul class="talk">${lines.slice(-5).map(([i, t]) =>
  `<li><i style="--c:${COLORS[i]}">${esc(game.players[i].name[0].toUpperCase())}</i><span>${t}</span></li>`).join("")}</ul>`;
function tell(i, text) {
  lines.push([i, text]);
}
// La chronique : une phrase par fait marquant, à l'heure du récit (4 minutes par tour de joueur).
function chronicle(text) {
  const min = game.coop ? game.minutes : ((game.round - 1) * game.players.length + game.turn) * 4 + (game.log.length % 4);
  game.log.push(`${String(Math.floor(min / 60) % 24).padStart(2, "0")} h ${String(min % 60).padStart(2, "0")} — ${text}`);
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
  if (html.includes("flip")) Sound.play("card");
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}
async function ask(html) {
  open(html);
  const value = await press(sheet);
  sheet.close();
  return value;
}

// À plusieurs, les cartes secrètes ne se montrent que tant que le doigt reste appuyé.
async function secret(before, cardsHtml, after, action) {
  if (humans() < 2) return ask(`${before}${cardsHtml}${after}<button class="go" data-go="1">${action}</button>`);
  open(`${before}<div class="hold">${cardsHtml.replace(/ flip/g, " held")}</div><button class="wide danger" id="hold">Maintiens pour voir</button><div class="after" hidden>${after}<button class="go" data-go="1">${action}</button></div>`);
  const zone = sheet.querySelector(".hold"), btn = $("hold");
  const show = (e) => { if (e) e.preventDefault(); zone.classList.add("peek"); sheet.querySelector(".after").hidden = false; Sound.play("card"); };
  const hide = () => zone.classList.remove("peek");
  btn.onpointerdown = (e) => { btn.setPointerCapture(e.pointerId); show(e); };
  btn.onpointerup = btn.onpointercancel = btn.onblur = hide;
  btn.oncontextmenu = (e) => e.preventDefault();
  btn.onkeydown = (e) => { if (e.key === " " && !e.repeat) show(e); };
  btn.onkeyup = hide;
  await press(sheet);
  sheet.close();
}

// Le téléphone change de mains : rien de secret ne reste à l'écran.
async function passTo(i) {
  if (viewer === i) return;
  viewer = i;
  if (humans() < 2) return;
  await ask(`<h2 class="center">Passe le téléphone à ${label(i)}</h2><p class="center">${pick([`L'heure est venue pour ${label(i)} de mener l'enquête... Les autres, fermez les yeux !`, `Chut ! Le manoir ne parle qu'à ${label(i)}.`, `Un secret attend ${label(i)}. Que personne ne se penche !`, `Les murs ont des oreilles, et les voisins des yeux. À ${label(i)} seulement !`])}</p><button class="go" data-go="1">C'est moi, ${label(i)}</button>`);
}

/* ---------- Carnet ---------- */

const STAMPS = { clear: "Innocenté", alibi: "Alibi vérifié", suspect: "Suspect !" };
const markOf = (v) => (v === true ? "suspect" : v || ""); // true : anciennes parties enregistrées
const markCls = (v) => (markOf(v) ? `mark ${markOf(v)}` : "");
const markStamp = (card, v) => (markOf(v) === "clear" ? stampOf(card) : STAMPS[markOf(v)] || "");

function status(me, view) {
  const p = game.players[me];
  return (c) => {
    if (p.hand.includes(c)) return { cls: "mine known", stamp: "Ma carte" };
    if (c in p.seen) return { cls: "known alibi", stamp: STAMPS.alibi, note: `Vu : ${label(p.seen[c])}` };
    if (p.help && view.owner[c].includes(1)) return { cls: "known", note: `Déduit : ${label(view.owner[c].indexOf(1))}` };
    if (p.help && !view.candidates[kindOf(c)].includes(c)) return { cls: "known", note: "Déduit" };
    return { cls: markCls(p.notes[c]), stamp: markStamp(c, p.notes[c]), note: "" };
  };
}
const statusOf = (me) => status(me, deduce(game, me, Boolean(game.players[me].help)));

// Une pastille par carte encore possible : moins il y en a, plus on brûle.
function heading(k, st) {
  const left = CARDS[k].filter((c) => !st(c).cls.includes("known")).length;
  const heat = left === 1 ? "found" : left <= 3 ? "hot" : "";
  return `<h3 class="left ${heat}">${TITLES[k]}<span>${left === 1 ? "Trouvé !" : `Il en reste ${left}`}</span><i>${"<u></u>".repeat(left)}</i></h3>`;
}
let ink = "suspect"; // tampon choisi
let bookPage = "cards"; // dernière vue ouverte
const MARKS = ["", "✓", "✗", "?"];
const CELL = { "✓": "oui", "✗": "non", "?": "peut-être", "": "vide" };

// Grille classique : une ligne par carte, une colonne par joueur. Les cases sûres sont remplies d'office.
function gridHtml(me, st) {
  const p = game.players[me], view = deduce(game, me, Boolean(p.help));
  p.grid = p.grid || {};
  return `<p class="center">✓ il l'a, ✗ il ne l'a pas. Touche une case vide pour la remplir.</p>
    <table class="grid"><thead><tr><th scope="col"><span class="sr">Carte</span></th>${game.players.map((q, i) => `<th scope="col"><i style="--c:${COLORS[i]}" title="${esc(q.name)}">${esc(q.name[0].toUpperCase())}</i></th>`).join("")}</tr></thead>
    ${KINDS.map((k) => `<tbody><tr><th colspan="${game.players.length + 1}" scope="rowgroup">${heading(k, st)}</th></tr>${CARDS[k].map((c) =>
      `<tr class="${st(c).cls.includes("known") ? "known" : ""}"><th scope="row">${nameOf(c)}</th>${game.players.map((q, i) => {
        const sure = view.owner[c][i], v = sure ? (sure === 1 ? "✓" : "✗") : p.grid[`${c}-${i}`] || "";
        return `<td><button class="cell" data-cell="${c}-${i}" data-v="${v}" ${sure ? "disabled" : ""} aria-label="${nameOf(c)}, ${esc(q.name)} : ${CELL[v]}">${v}</button></td>`;
      }).join("")}</tr>`).join("")}</tbody>`).join("")}</table>`;
}

function notebook(page = bookPage) {
  bookPage = page;
  const me = viewer, p = game.players[me];
  const st = statusOf(me);
  const tabs = `<div class="grip" id="grip" aria-hidden="true"></div>
    <div class="choice pages"><button data-page="cards" aria-pressed="${page === "cards"}">Cartes</button><button data-page="grid" aria-pressed="${page === "grid"}">Grille</button><button data-page="story" aria-pressed="${page === "story"}">Chronique</button></div>`;
  if (page === "story") {
    open(`${tabs}<div class="report"><h2>Rapport d'enquête</h2><p>Dossier : ${CASES[game.scenario || "libre"].title}</p>
      ${game.log.length ? game.log.map((l) => `<p>${esc(l)}</p>`).join("") : "<p>L'enquête commence à peine...</p>"}</div>
      <div class="stick"><button class="go" data-go="1">Fermer</button></div>`, true, "book");
    sheet.scrollTop = sheet.scrollHeight;
  } else {
    const helpBtn = `<button class="wide" id="helpBtn">${p.help ? "Aide activée : retirer" : "Aide-moi à déduire"}</button>`;
    if (page === "grid") open(`${tabs}<h2 class="center">Grille ${of(p.name)}</h2>${gridHtml(me, st)}${helpBtn}<div class="stick"><button class="go" data-go="1">Fermer</button></div>`, true, "book");
    else open(`${tabs}<h2 class="center">Carnet ${of(p.name)}</h2>
      <p class="center">Choisis un tampon et touche une carte, ou fais-le glisser dessus.</p>
      ${KINDS.map((k) => `${heading(k, st)}<div class="cards">${CARDS[k].map((c) => cardHtml(c, { ...st(c), tag: "button" })).join("")}</div>`).join("")}
      ${helpBtn}
      <div class="stick pads">${Object.entries(STAMPS).map(([k, t]) => `<button class="pad ${k}" data-ink="${k}" aria-pressed="${k === ink}">${t}</button>`).join("")}<button class="go" data-go="1">Fermer</button></div>`, true, "book");
    $("helpBtn").onclick = () => { p.help = !p.help; const y = sheet.scrollTop; notebook(); sheet.scrollTop = y; };
    sheet.querySelectorAll("button.card").forEach((b) => { b.onclick = () => mark(p, b, ink); });
    sheet.querySelectorAll(".cell").forEach((b) => {
      b.onclick = () => {
        const v = MARKS[(MARKS.indexOf(b.dataset.v) + 1) % MARKS.length];
        p.grid[b.dataset.cell] = b.dataset.v = b.textContent = v;
        b.setAttribute("aria-label", b.getAttribute("aria-label").replace(/:.*/, `: ${CELL[v]}`));
        buzz(8);
      };
    });
    sheet.querySelectorAll(".pad").forEach((pad) => dragStamp(pad, p));
  }
  press(sheet).then(putAway);
  pullDown($("grip"));
  sheet.querySelectorAll("[data-page]").forEach((b) => { b.onclick = () => notebook(b.dataset.page); });
}

// Pose le tampon, ou l'efface si la carte porte déjà le même.
function mark(p, node, kind) {
  if (node.classList.contains("known")) return;
  const card = node.dataset.card;
  p.notes[card] = markOf(p.notes[card]) === kind ? "" : kind;
  node.classList.remove("mark", ...Object.keys(STAMPS));
  if (p.notes[card]) {
    void node.offsetWidth; // relance l'animation du tampon
    node.classList.add("mark", kind);
    node.dataset.stamp = markStamp(card, kind);
    Sound.play("stamp");
  }
  buzz(12);
}

function dragStamp(pad, p) {
  let from = null, ghost = null;
  const choose = () => {
    ink = pad.dataset.ink;
    sheet.querySelectorAll(".pad").forEach((b) => b.setAttribute("aria-pressed", String(b === pad)));
  };
  pad.onclick = choose;
  pad.onpointerdown = (e) => { from = [e.clientX, e.clientY]; pad.setPointerCapture(e.pointerId); };
  pad.onpointermove = (e) => {
    if (!from) return;
    if (!ghost && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) {
      choose();
      ghost = document.createElement("b");
      ghost.className = `ghost ${ink}`;
      ghost.textContent = STAMPS[ink];
      sheet.append(ghost);
    }
    if (ghost) { ghost.style.left = `${e.clientX}px`; ghost.style.top = `${e.clientY}px`; }
  };
  pad.onpointerup = pad.onpointercancel = (e) => {
    from = null;
    if (!ghost) return;
    ghost.remove();
    ghost = null;
    const target = document.elementFromPoint(e.clientX, e.clientY - 30) || document.elementFromPoint(e.clientX, e.clientY);
    const card = target && target.closest("button.card");
    if (e.type === "pointerup" && card) { p.notes[card.dataset.card] = ""; mark(p, card, ink); }
  };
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

// Choix d'une carte à montrer : on peut changer d'avis avant de valider.
async function pickCard(match, text) {
  let chosen = match.length === 1 ? match[0] : null;
  open(`${text}<div class="cards">${match.map((c) => cardHtml(c, { tag: "button", attr: `aria-pressed="${c === chosen}"` })).join("")}</div>
    <button class="go" data-go="ok" ${chosen ? "" : "disabled"}>Montrer cette carte</button>`);
  sheet.querySelectorAll(".card").forEach((b) => {
    b.onclick = () => {
      chosen = b.dataset.card;
      sheet.querySelectorAll(".card").forEach((o) => o.setAttribute("aria-pressed", String(o === b)));
      sheet.querySelector('[data-go="ok"]').disabled = false;
    };
  });
  await press(sheet);
  sheet.close();
  return chosen;
}

// Interroge les autres joueurs et renvoie { shower, card }.
async function question(asker, guess) {
  const { passed, shower, match } = askOrder(game, asker, guess);
  tell(asker, `« Je pense à <b>${sentence(guess)}</b>. »`);
  const plain = (i) => game.players[i].name;
  chronicle(`${plain(asker)} se rend ${NAMES[guess.where][1]} et soupçonne ${nameOf(guess.who)}, ${NAMES[guess.what][1]}.`);
  await interrogate(guess);
  if (passed.length) tell(passed[passed.length - 1], passed.length > 1 ? `${passed.map(label).join(", ")} : aucune de ces cartes.` : "« Je n'ai aucune de ces cartes. »");
  let card = null;
  if (shower !== null) {
    if (game.players[shower].bot) card = botShow(game, asker, match, game.players[shower].trait);
    else {
      await passTo(shower);
      card = await pickCard(match, `<h2>${label(asker)} t'interroge</h2><p>« ${sentence(guess)} ? »</p>
        <p><b>${match.length > 1 ? "Choisis la carte à lui montrer en secret." : "Tu dois lui montrer cette carte, en secret."}</b></p>`);
    }
    tell(shower, `montre une carte à ${label(asker)}.`);
    chronicle(`${plain(shower)} montre une carte en secret à ${plain(asker)}.`);
  } else chronicle("Silence dans la pièce : personne ne peut répondre.");
  record(game, asker, guess, passed, shower, card);
  if (card) game.last = { asker, shower, card };
  return { shower, card, passed };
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
  Sound.play("dice");
  await wait(calm.matches ? 500 : 1950);
  return n;
}

/* ---------- Déplacement ---------- */

const center = (room) => { const at = PLAN.indexOf(room); return [((at % 3) + 0.5) * 33.33, (Math.floor(at / 3) + 0.5) * 33.33]; };

// Étapes du trajet : en ligne puis en colonne, et en diagonale par un passage secret.
function route(from, to) {
  const doors = (a, b) => { const [x0, y0] = center(a), [x1, y1] = center(b); return x0 !== x1 && y0 !== y1 ? [[x1, y0], [x1, y1]] : a === b ? [] : [[x1, y1]]; };
  const s = shortcut(from, to);
  return s ? [...doors(from, s[0]), center(s[1]), ...doors(s[1], to)] : doors(from, to);
}
async function walk(i, to) {
  const p = game.players[i], start = center(p.room), path = route(p.room, to);
  const board = $("board"), pawn = board.querySelector(`[data-pawn="${i}"]`);
  board.insertAdjacentHTML("beforeend", `<svg class="trail" viewBox="0 0 100 100" aria-hidden="true"><path d="M${start.join(" ")}${path.map((q) => `L${q.join(" ")}`).join("")}"/></svg>`);
  const trail = board.lastElementChild;
  Sound.play("step", (path[path.length - 1][0] - 50) / 45);
  if (shortcut(p.room, to)) tell(i, "disparaît par un <b>passage secret</b>.");
  p.room = to;
  for (const [x, y] of path.slice(0, -1)) {
    pawn.style.left = `${x + SLOTS[i][0] * 33.33}%`;
    pawn.style.top = `${y + SLOTS[i][1] * 33.33 - 2}%`;
    await wait(560);
  }
  draw();
  await wait(700);
  buzz(15);
  trail.remove();
}

// Gros plan sur la pièce, avec le suspect et l'objet soupçonnés.
async function interrogate(guess) {
  $("board").insertAdjacentHTML("beforeend", `<div class="closeup inquiry">${img(guess.where)}${weather(guess.where)}<div class="pair">${cardHtml(guess.who)}${cardHtml(guess.what)}</div></div>`);
  const big = $("board").lastElementChild;
  Sound.play("card");
  await wait(calm.matches ? 900 : 1900);
  big.remove();
}

// La pièce s'agrandit : on peut examiner trois détails à la loupe avant d'interroger.
async function enter(room) {
  const tile = $("board").querySelector(`[data-room="${room}"]`);
  $("board").insertAdjacentHTML("beforeend", `<div class="closeup search">${img(room)}${weather(room)}<div class="spots">${DETAILS[room].map(([x, y, name], k) =>
    `<button class="room spot" data-detail="${k}" style="left:${x}%;top:${y}%" aria-label="${name}"></button>`).join("")}</div><i class="lens" hidden></i><b class="plate">${nameOf(room)}</b></div>`);
  const big = $("board").lastElementChild;
  const a = tile.getBoundingClientRect(), b = big.getBoundingClientRect();
  play3d(big, [{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width}, ${a.height / b.height})`, opacity: 0.5 }, { transform: "none", opacity: 1 }], { duration: 550, easing: "cubic-bezier(.2,.8,.3,1)" });
  keepStats((s) => {
    s.rooms[room] = (s.rooms[room] || 0) + 1;
    if (Object.keys(s.rooms).length === CARDS.where.length && !s.badges.includes("lieux")) s.badges.push("lieux");
  });
  const lens = big.querySelector(".lens"), spots = big.querySelector(".spots");
  lens.style.backgroundImage = `url("${picture(room)}")`;
  const look = (e) => {
    const box = big.getBoundingClientRect(), pic = spots.getBoundingClientRect(), zoom = 2.4;
    lens.hidden = false;
    lens.style.left = `${e.clientX - box.left}px`;
    lens.style.top = `${e.clientY - box.top}px`;
    lens.style.backgroundSize = `${pic.width * zoom}px ${pic.height * zoom}px`;
    lens.style.backgroundPosition = `${60 - (e.clientX - pic.left) * zoom}px ${60 - (e.clientY - pic.top) * zoom}px`;
  };
  big.onpointerdown = big.onpointermove = (e) => { if (e.buttons || e.pointerType === "mouse") look(e); };
  big.onpointerup = big.onpointerleave = big.onpointercancel = () => { lens.hidden = true; };
  panel(`<h2 class="center">${nameOf(room)}</h2><p class="center" id="detail">Glisse ton doigt pour sortir la loupe, ou touche un détail qui brille.</p><div class="row"><button class="go" data-go="1">Interroger</button></div>`);
  big.querySelectorAll(".spot").forEach((btn) => {
    btn.onclick = () => {
      const [, , name, text] = DETAILS[room][btn.dataset.detail];
      btn.classList.add("seen");
      $("detail").innerHTML = `<b>${name}.</b> ${text}`;
      Sound.play("card");
      buzz(10);
    };
  });
  await press($("panel"));
  big.remove();
}

/* ---------- Mise en scène de l'accusation ---------- */

async function climax(i, guess, right) {
  open(`<div class="stage">${img("accuse")}</div><p class="center">${label(i)} accuse...</p>
    <div class="velvet">${KINDS.map((k) => cardHtml(guess[k], { cls: "flip" })).join("")}</div>`, false, "climax");
  buzz(40);
  Sound.play("accuse");
  await wait(calm.matches ? 900 : 4300);
  sheet.classList.add(right ? "gold" : "wrong");
  sheet.querySelector(".velvet").insertAdjacentHTML("beforeend", right
    ? `<b class="verdict">Coupable !</b>${Array.from({ length: 26 }, (_, k) => `<i class="spark" style="--a:${k * 14}deg;--d:${90 + (k * 37) % 110}px;animation-delay:${(k % 5) * 0.06}s"></i>`).join("")}`
    : '<b class="verdict">Erreur</b>');
  Sound.play(right ? "right" : "wrong");
  buzz(...(right ? [60, 60, 60, 60, 160] : [180]));
  await wait(calm.matches ? 900 : 2300);
  sheet.close();
}

async function accuse(i, guess) {
  tell(i, `« <b>J'accuse ${sentence(guess)} !</b> »`);
  chronicle(`${game.players[i].name} se lève et accuse ${sentence(guess)} !`);
  await climax(i, guess, isRight(game, guess));
  if (!game.players[i].bot) keepStats((t) => { t.tries += 1; if (isRight(game, guess)) t.right += 1; });
  if (isRight(game, guess)) return finish(i);
  game.errors = (game.errors || 0) + (game.players[i].bot ? 0 : 1);
  if (game.coop) {
    game.minutes += 15;
    chronicle("Fausse piste ! L'équipe perd un quart d'heure.");
    draw();
    await ask(`<h2>Fausse piste !</h2><p>L'horloge avance de <b>15 minutes</b>. Reprenez vos notes.</p><button class="go" data-go="1">Continuer</button>`);
    return;
  }
  game.players[i].out = true;
  tell(i, "s'est trompé et ne peut plus enquêter.");
  chronicle(`Fausse piste ! ${game.players[i].name} quitte l'enquête.`);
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
  const title = !w ? (game.coop ? "Le coupable s'est enfui !" : "L'affaire reste sans coupable") : w.bot ? `${esc(w.name)} a trouvé avant toi !` : humans() > 1 ? `Bravo ${esc(w.name)} !` : "Bravo, affaire résolue !";
  if (w && !w.bot) {
    try { localStorage.setItem(SOLVED, JSON.stringify([...new Set([...solved(), game.scenario])])); } catch {}
  }
  const she = FEMININE.includes(s.who), where = NAMES[s.where][1];
  const story = w
    ? `${game.coop ? "L'équipe" : esc(w.name)} réunit tout le monde ${where} et pointe ${nameOf(s.who)} du doigt. ${CONFESS[s.who]} ${PROOF[s.what]} Le comte se réveille avec une belle bosse... et réclame son petit déjeuner.`
    : `Une heure sonne. Une calèche s'éloigne dans la nuit : ${nameOf(s.who)}, ${NAMES[s.who][1]}, ${she ? "s'est enfuie" : "s'est enfui"}. ${PROOF[s.what]} Tout s'était joué ${where}...`;
  const before = stats().badges;
  const after = keepStats((t) => {
    t.games += 1;
    if (!w || w.bot) return;
    t.wins += 1;
    const earn = (id, ok) => { if (ok && !t.badges.includes(id)) t.badges.push(id); };
    earn("lame", !game.errors);
    earn("bluff", game.round < 5);
    earn("horloge", game.coop);
    earn("dossiers", Object.keys(CASES).every((c) => solved().includes(c)));
  }).badges.filter((id) => !before.includes(id));
  chronicle(w ? `${nameOf(s.who)} passe aux aveux. Affaire classée.` : "Le dossier reste ouvert.");
  const turns = game.round, fast = game.coop ? 13 : 6;
  const rank = !w ? "Détective à la retraite" : w.bot ? "Second rôle" : game.errors ? "Accusateur hâtif" : turns <= fast ? "Sherlock en herbe" : turns <= fast * 1.6 ? "Inspecteur de choc" : "Détective du dimanche";
  const summary = [`🕯️ Minuit au manoir (${CASES[game.scenario || "libre"].title})`,
    !w ? (game.coop ? "🐎 Le coupable s'est enfui à 1 h..." : "❌ L'affaire nous a échappé...") : w.bot ? `🥈 ${w.name} a trouvé avant nous !` : `🔎 Affaire résolue en ${turns} tour${turns > 1 ? "s" : ""}${game.coop ? `, à minuit ${game.minutes || "pile"}` : ""} !`,
    `Coupable : ${sentence(s)}.`, `🎖️ ${rank}`].join("\n");
  const answer = ask(`<h2 class="center">${title}</h2>
    <div class="epilogue">${img(s.where)}${weather(s.where)}<div class="pair">${cardHtml(s.who, { cls: winner === null ? "flip" : "" })}${cardHtml(s.what, { cls: winner === null ? "flip" : "" })}</div><b class="plate">${nameOf(s.where)}</b></div>
    <p class="story">${story}</p>
    <p class="rank"><b>${rank}</b>${turns} manche${turns > 1 ? "s" : ""}, ${game.errors || 0} erreur${game.errors > 1 ? "s" : ""}</p>
    ${after.length ? `<p class="center new-badge">Nouveau badge : <b>${after.map((id) => BADGES[id][0]).join(", ")}</b></p>` : ""}
    <button class="go" data-go="again">Rejouer</button><button class="wide" id="share">Copier le résultat</button><button class="wide" data-go="home">Accueil</button>`);
  $("share").onclick = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      $("share").textContent = "Copié ! Colle-le dans ton groupe";
    } catch {
      // Copie refusée par le navigateur : on affiche le texte, prêt à être sélectionné.
      const box = document.createElement("textarea");
      box.value = summary;
      box.readOnly = true;
      box.rows = 5;
      $("share").replaceWith(box);
      box.select();
    }
  };
  const go = await answer;
  if (go === "again") launch(game.options);
  else home();
  throw new Stopped();
}

/* ---------- Événements et pouvoirs ---------- */

const event = () => (game.event && game.event.round === game.round ? game.event.id : null);
const closed = () => (event() === "tempete" ? "jardin" : undefined);
const steps = (n) => (event() === "panne" ? 1 : event() === "lune" ? n + 1 : n);

async function drawEvent() {
  if (!game.options.events || game.drawn === game.round) return;
  game.drawn = game.round;
  if (game.round < 2 || Math.random() < (game.coop ? 0.6 : 0.35)) return;
  const id = pick(Object.keys(EVENTS).filter((k) => !game.event || k !== game.event.id));
  game.event = { id, round: game.round };
  const all = game.players.map((_, i) => i);
  let result = "", card = null;
  const show = (c, owner) => { for (const i of all) if (i !== owner) game.players[i].seen[c] = owner; };
  const hidden = (owner, viewers) => game.players[owner].hand.filter((c) => viewers.some((v) => v !== owner && !(c in game.players[v].seen)));
  if (id === "cri") {
    const there = all.filter((i) => ["scene", "salon"].includes(game.players[i].room));
    result = there.map((i) => {
      const c = pick(hidden(i, all).filter((x) => kindOf(x) === "what"));
      if (!c) return `${label(i)} n'a pas d'objet nouveau à montrer.`;
      show(c, i);
      card = c;
      return `${label(i)} dévoile : <b>${nameOf(c)}</b>.`;
    }).join(" ") || "Personne n'y était. Le mystère reste entier.";
  } else if (id === "rumeur") {
    for (const i of all) {
      const next = (i + 1) % all.length, c = pick(hidden(next, [i]));
      if (c) game.players[i].seen[c] = next;
      if (c && !game.players[i].bot && humans() < 2) { card = c; result = `${label(next)} te murmure : « <b>${nameOf(c)}</b>, c'est moi qui l'ai. »`; }
    }
  } else if (id === "courant") {
    const owner = pick(all.filter((i) => hidden(i, all).length));
    if (owner !== undefined) {
      card = pick(hidden(owner, all));
      show(card, owner);
      result = `C'est une carte de ${label(owner)} : <b>${nameOf(card)}</b>.`;
    }
  }
  const e = EVENTS[id];
  chronicle(`${e.title}. ${result.replace(/<[^>]+>/g, "") || e.text}`);
  Sound.play("thunder", 0);
  await ask(`<p class="tag center">Événement</p><h2 class="center">${e.title}</h2><div class="scene-event">${img(e.image)}<i class="flash"></i></div>
    <p class="center">${e.text}</p>${card ? `<div class="solo small">${cardHtml(card, { cls: "flip stamped" })}</div>` : ""}${result ? `<p class="center">${result}</p>` : ""}<button class="go" data-go="1">Continuer</button>`);
}

const ready = (i, when) => {
  const p = game.players[i];
  if (!game.options.powers || !p.hero || p.used || POWERS[p.hero].when !== when) return false;
  if (p.hero === "marc") return Boolean(game.last) && game.last.asker !== i && game.last.shower !== i && !(game.last.card in p.seen);
  return true;
};
const powerButton = (i) => `<button class="wide power" data-go="power">${img(game.players[i].hero)}<span>${POWERS[game.players[i].hero].name}</span></button>`;
function spend(i) {
  const p = game.players[i];
  p.used = true;
  tell(i, `utilise son pouvoir : <b>${POWERS[p.hero].name}</b>.`);
  chronicle(`${p.name} utilise « ${POWERS[p.hero].name} ».`);
}
// Une carte innocente apprise grâce à un pouvoir.
function learn(i, c, owner) { game.players[i].seen[c] = owner; }
function diagnose(i, target) {
  const card = pick(game.players[target].hand.filter((c) => kindOf(c) === "who" && !(c in game.players[i].seen))) || null;
  if (card) learn(i, card, target);
  else if (!game.players[target].hand.some((c) => kindOf(c) === "who")) game.players[i].facts.push({ passed: [target], shower: null, cards: CARDS.who, card: null });
  return card;
}
function intuition(i) {
  const pool = game.players.flatMap((p, j) => (j === i ? [] : p.hand.filter((c) => !(c in game.players[i].seen)).map((c) => [c, j])));
  const found = pick(pool);
  if (found) learn(i, ...found);
  return found && found[0];
}
const showSecret = (title, card, text) => (card
  ? secret(`<h2 class="center">${title}</h2>`, `<div class="solo">${cardHtml(card, { cls: " flip stamped" })}</div>`, `<p class="center">${text}</p>`, "Compris")
  : ask(`<h2 class="center">${title}</h2><p class="center">${text}</p><button class="go" data-go="1">Compris</button>`));

const confirmPower = (i) => {
  const power = POWERS[game.players[i].hero];
  return ask(`<h2 class="center">${power.name}</h2><p class="center">${power.text}</p><p class="center"><b>Tu ne pourras t'en servir qu'une fois.</b></p><button class="go" data-go="yes">Utiliser maintenant</button><button class="wide" data-go="">Retour</button>`);
};
async function startPower(i) {
  const hero = game.players[i].hero;
  if (hero !== "paul" && !(await confirmPower(i))) return null; // Paul a déjà un bouton Annuler
  if (hero === "helene") { spend(i); return "keys"; }
  if (hero === "marc") {
    spend(i);
    const { asker, shower, card } = game.last;
    learn(i, card, shower);
    await showSecret("Tu as tout vu !", card, `${label(shower)} a montré cette carte à ${label(asker)}.`);
  }
  if (hero === "paul") {
    const who = await ask(`<h2>Diagnostic</h2><p>Qui veux-tu examiner ?</p>${game.players.map((p, j) => (j === i ? "" : `<button class="wide" data-go="${j}">${label(j)}</button>`)).join("")}<button class="wide" data-go="">Annuler</button>`);
    if (who === "") return null;
    spend(i);
    const card = diagnose(i, Number(who));
    await showSecret(`${label(Number(who))}, au rapport !`, card, card ? "Ce suspect est hors de cause." : "Ce joueur n'a aucun nouveau suspect à te montrer.");
  }
  return null;
}

/* ---------- Tours de jeu ---------- */

async function humanTurn(i) {
  const p = game.players[i];
  await passTo(i);
  let keys = false;
  for (;;) {
    const recap = lines.length ? talk() : `<p class="center">${game.round === 1 ? "Lance le dé, puis choisis une pièce à fouiller." : ""}</p>`;
    panel(`<h2 class="center">À toi, ${label(i)} !</h2>${recap}<div class="turn"><div class="die still">${dieSvg(3)}</div><div><button class="go" data-go="roll">Lancer le dé</button>${ready(i, "start") ? powerButton(i) : ""}<button class="wide danger" data-go="accuse">Je connais la solution</button></div></div>`);
    const go = await press($("panel"));
    if (go === "roll") break;
    if (go === "power") {
      if ((await startPower(i)) === "keys") { keys = true; break; }
    } else if (await tryAccuse(i)) return;
  }
  lines = [];
  let die = 0;
  if (!keys) {
    die = await rollDie(i);
    if (die === 1 && p.hero === "victor" && game.options.powers) {
      panel(`${tray(1)}<h2 class="center">Expertise de Victor : on relance !</h2>`);
      await wait(1200);
      die = await rollDie(i);
    }
  }
  const n = keys ? 9 : steps(die);
  const options = reachable(p.room, n, closed());
  $("board").classList.add("choosing");
  panel(`${keys ? "" : tray(die)}<h2 class="center">Choisis une pièce éclairée</h2><p class="center">${keys ? "Le passage secret mène partout." : `Tu peux avancer de ${n} pièce${n > 1 ? "s" : ""}.`}${event() && ["panne", "lune", "tempete"].includes(event()) ? ` <b>${EVENTS[event()].title}</b>` : ""}</p>`);
  const target = await new Promise((ok) => {
    $("board").querySelectorAll("[data-room]").forEach((b) => {
      const can = options.includes(b.dataset.room);
      b.disabled = !can;
      b.classList.toggle("open", can);
      // Un premier appui choisit, un second (ou le bouton) confirme.
      b.onclick = () => {
        if (b.classList.contains("picked")) return ok(b.dataset.room);
        $("board").querySelectorAll(".picked").forEach((o) => o.classList.remove("picked"));
        b.classList.add("picked");
        buzz(10);
        panel(`<h2 class="center">${nameOf(b.dataset.room)}&nbsp;?</h2><p class="center">Tu peux encore toucher une autre pièce éclairée.</p><div class="row"><button class="go" id="goThere">Y aller</button></div>`);
        $("goThere").onclick = () => ok(b.dataset.room);
      };
    });
  });
  $("board").classList.remove("choosing");
  $("board").querySelectorAll(".room").forEach((b) => { b.disabled = true; b.classList.remove("open", "picked"); });
  panel('<h2 class="center">En route...</h2>');
  await walk(i, target);
  await enter(p.room);

  let passed = await inquire(i);
  for (;;) {
    const bonus = ready(i, "after") && (p.hero !== "ines" || passed.length > 0);
    panel(`${talk()}<div class="row"><button class="go" data-go="end">Finir mon tour</button></div>${bonus ? powerButton(i) : ""}<button class="wide danger" data-go="accuse">Je connais la solution</button>`);
    const go = await press($("panel"));
    if (go === "power") {
      if (!(await confirmPower(i))) continue;
      spend(i);
      if (p.hero === "lea") passed = await inquire(i);
      else {
        const card = intuition(i);
        await showSecret("Ton intuition te souffle...", card, card ? "Cette carte est hors de cause." : "Tu connais déjà toutes les cartes !");
      }
    } else if (go === "end" || (await tryAccuse(i))) break;
  }
  lines = [];
}

// Une question complète : choix, réponse, carte montrée. Renvoie les joueurs qui n'avaient rien.
async function inquire(i) {
  const p = game.players[i];
  let guess = null;
  while (!guess) {
    guess = await choose(i, ["who", "what"], `Que s'est-il passé ${NAMES[p.room][1]}&nbsp;?`, "Choisis un suspect et un objet. Les autres devront te montrer une carte s'ils en ont une.", "Interroger");
    if (!guess) {
      panel(`<h2>${nameOf(p.room)}</h2><p>Tu dois interroger les autres joueurs.</p><div class="row"><button class="go" data-go="1">Interroger</button></div>`);
      await press($("panel"));
    }
  }
  const { shower, card, passed } = await question(i, { ...guess, where: p.room });
  await passTo(i);
  if (card) await showSecret(`${label(shower)} te montre`, card, "Cette carte est donc hors de cause. C'est noté dans ton carnet.");
  else await showSecret("Personne n'a ces cartes !", null, "Celles que tu n'as pas en main sont donc la solution. Regarde bien ton carnet.");
  return passed;
}

async function tryAccuse(i) {
  const guess = await choose(i, KINDS, "J'accuse...", game.coop ? "Attention : une erreur coûte 15 minutes." : "Attention : si tu te trompes, tu ne joues plus.", "J'accuse !", true);
  if (guess) await accuse(i, guess);
  return Boolean(guess);
}

async function botTurn(i) {
  const p = game.players[i];
  const show = () => panel(`<h2>${label(i)} joue</h2>${talk()}<p class="skip">Touche l'écran pour accélérer</p>`);
  show();
  await wait(700);
  let final = botAccusation(game, i);
  if (!final) {
    let keys = false;
    if (ready(i, "start") && game.round > 1) {
      spend(i);
      if (p.hero === "helene") keys = true;
      if (p.hero === "paul") diagnose(i, pick(game.players.map((_, j) => j).filter((j) => j !== i)));
      if (p.hero === "marc") learn(i, game.last.card, game.last.shower);
      show();
      await wait(1300);
    }
    let die = 1 + rnd(3);
    if (die === 1 && p.hero === "victor" && game.options.powers) die = 1 + rnd(3);
    await walk(i, botRoom(game, i, keys ? 9 : steps(die), closed()));
    let { passed } = await question(i, botGuess(game, i));
    if (ready(i, "after") && game.round > 1 && !botAccusation(game, i) && (p.hero !== "ines" || passed.length)) {
      spend(i);
      if (p.hero === "lea") await question(i, botGuess(game, i));
      else intuition(i);
    }
    show();
    await wait(2400);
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
      if (game.turn === 0) {
        if (game.coop) {
          p.name = game.options.team[(game.round - 1) % game.options.team.length];
          game.minutes = Math.max(game.minutes, 0);
          draw();
          if (game.minutes >= LIMIT) await finish(null);
        }
        await drawEvent();
      }
      // En coopératif, seule l'équipe joue : les autres sont des témoins.
      if (!p.out && !(game.coop && p.bot)) {
        store();
        draw();
        await (p.bot ? botTurn(game.turn) : humanTurn(game.turn));
      }
      if (game.coop && game.turn === 0) game.minutes += game.level === "facile" ? 3 : 4;
      game.turn = (game.turn + 1) % game.players.length;
      if (game.turn === 0) game.round += 1;
    }
  } catch (e) {
    if (!(e instanceof Stopped)) throw e;
  }
}

// options : { people, team, level, scenario, coop, powers, events }
async function launch(options) {
  const { people, scenario } = options;
  if (options.powers && !options.chosen) {
    const taken = [];
    for (const p of people) {
      p.hero = p.bot ? null : await ask(`<h2 class="center">${options.coop ? "Quel héros guide l'équipe ?" : people.filter((x) => !x.bot).length > 1 ? `${esc(p.name)}, choisis ton héros` : "Choisis ton héros"}</h2>
        <div class="heroes">${CARDS.who.filter((c) => !taken.includes(c)).map((c) => `<button class="hero" data-go="${c}">${img(c)}<span><b>${nameOf(c)} · ${POWERS[c].name}</b>${POWERS[c].text}</span></button>`).join("")}</div>`);
      if (p.hero) taken.push(p.hero);
    }
    if (!options.coop) for (const p of people) if (p.bot) { p.hero = pick(CARDS.who.filter((c) => !taken.includes(c))); taken.push(p.hero); }
    options.chosen = true;
  }
  const g = newGame(people, CASES[scenario].level || options.level);
  Object.assign(g, { scenario, options, coop: options.coop, minutes: 0 });
  if (CASES[scenario].reveal) g.revealed = CASES[scenario].reveal.flatMap(([kind, count]) => reveal(g, kind, count));
  start(g);
}

async function start(g, resumed) {
  run += 1;
  game = g;
  game.options = game.options || {}; // parties enregistrées par une version plus ancienne
  lines = [];
  viewer = humans() < 2 ? game.players.findIndex((p) => !p.bot) : -1;
  $("home").hidden = true;
  $("table").hidden = false;
  buildBoard();
  Sound.ambience(true);
  panel("");
  scrollTo(0, 0);
  if (!resumed) {
    // Chacun découvre ses cartes en secret.
    const plot = CASES[game.scenario];
    if (game.coop) await ask(`<h2 class="center">Contre l'horloge</h2><p class="center">Vous formez <b>une seule équipe</b>. Interrogez les trois témoins et trouvez la solution avant 1 h du matin !</p><p class="center">Chaque tour prend ${game.level === "facile" ? 3 : 4} minutes. Une fausse accusation en coûte 15.</p><button class="go" data-go="1">Minuit sonne...</button>`);
    if (plot.reveal) {
      await ask(`<h2 class="center">${plot.title}</h2><p class="center">${plot.story}</p><div class="cards${game.revealed.length < 3 ? " two" : ""}">${game.revealed.map(({ card }) => cardHtml(card, { cls: "flip stamped" })).join("")}</div>
        <p class="center">Tout le monde le sait : c'est noté dans ton carnet.</p><button class="go" data-go="1">Mener l'enquête</button>`);
      for (const { card } of game.revealed) chronicle(`${nameOf(card)} est mis hors de cause d'entrée de jeu.`);
    }
    for (let i = 0; i < game.players.length; i++) {
      if (game.players[i].bot) continue;
      await passTo(i);
      await secret(`<h2>${game.coop ? "Les cartes de l'équipe" : humans() > 1 ? `Les cartes ${of(game.players[i].name)}` : "Tes cartes"}</h2><p>Elles sont innocentes : la solution est ailleurs. Garde-les secrètes.</p>`,
        `<div class="cards">${game.players[i].hand.map((c) => cardHtml(c, { cls: " flip" })).join("")}</div>`, "", "J'ai vu");
    }
  }
  play();
}

/* ---------- Accueil ---------- */

let setup = { scenario: "libre", coop: false, powers: true, events: true, n: 1, level: "facile", names: ["", "", "", ""] };
let hasServer = false;

function home() {
  run += 1;
  if (sheet.open) sheet.close();
  Sound.ambience(false);
  $("table").hidden = true;
  $("home").hidden = false;
  const old = restore(), done = solved(), plot = CASES[setup.scenario];
  $("home").innerHTML = `<div class="crest">${img("blason", "webp")}</div><h1>Minuit au manoir</h1><div class="frieze"></div>
    <div class="poster"><div>${img(plot.image)}${weather(plot.image)}</div></div><p class="center lead">${plot.story}</p>
    ${old ? '<button class="go" id="resume">Reprendre la partie</button>' : ""}
    <div><h3 id="l0">Quelle affaire ?</h3><div class="cases" role="group" aria-labelledby="l0">${Object.entries(CASES).map(([k, c]) => `<button data-case="${k}" aria-pressed="${k === setup.scenario}">${c.title}${done.includes(k) ? " ✓" : ""}<small>${c.clue}</small></button>`).join("")}</div></div>
    <div><h3 id="l3">Mode de jeu</h3><div class="cases" role="group" aria-labelledby="l3">${[[false, "Chacun pour soi", "Trouve avant les autres."], [true, "Contre l'horloge", "Tous ensemble, avant 1 h&nbsp;!"]].map(([v, t, d]) => `<button data-coop="${v}" aria-pressed="${v === setup.coop}">${t}<small>${d}</small></button>`).join("")}</div></div>
    <div><h3 id="l1">Combien êtes-vous autour du téléphone ?</h3><div class="choice" role="group" aria-labelledby="l1">${[1, 2, 3, 4].map((n) => `<button data-n="${n}" aria-pressed="${n === setup.n}">${n}</button>`).join("")}</div></div>
    <div class="names">${Array.from({ length: setup.n }, (_, i) => `<input id="name${i}" maxlength="14" value="${esc(setup.names[i])}" placeholder="${setup.n > 1 ? `Prénom du joueur ${i + 1}` : "Ton prénom"}" aria-label="Prénom du joueur ${i + 1}">`).join("")}</div>
    ${(setup.n < 4 || setup.coop) && !plot.level ? `<div><h3 id="l2">Force de l'ordinateur</h3><div class="choice" role="group" aria-labelledby="l2">${["facile", "normal"].map((l) => `<button data-l="${l}" aria-pressed="${l === setup.level}">${l === "facile" ? "Facile" : "Difficile"}</button>`).join("")}</div></div>` : ""}
    <div class="two-btn">${[["powers", "Pouvoirs"], ["events", "Événements"]].map(([k, t]) => `<button data-opt="${k}" aria-pressed="${setup[k]}">${t} : ${setup[k] ? "oui" : "non"}</button>`).join("")}</div>
    <button class="go" id="startBtn">${old ? "Nouvelle partie" : "Jouer"}</button>
    <button class="wide" id="recordsBtn">Palmarès et badges</button>
    <div class="two-btn"><button id="rulesBtn">Comment jouer</button><button id="soundBtn">${Sound.on ? "Son : oui" : "Son : non"}</button></div>
    <nav class="links" ${hasServer ? "" : "hidden"}><a href="petits.html">Le jeu des petits</a><a href="grande.html">Enquête à plusieurs téléphones</a></nav>`;
  const keep = () => { for (let i = 0; i < setup.n; i++) setup.names[i] = $(`name${i}`).value; };
  $("home").querySelectorAll("[data-n]").forEach((b) => { b.onclick = () => { keep(); setup.n = Number(b.dataset.n); home(); }; });
  $("home").querySelectorAll("[data-l]").forEach((b) => { b.onclick = () => { keep(); setup.level = b.dataset.l; home(); }; });
  if (old) $("resume").onclick = () => start(old, true);
  $("home").querySelectorAll("[data-case]").forEach((b) => { b.onclick = () => { keep(); setup.scenario = b.dataset.case; home(); }; });
  $("home").querySelectorAll("[data-coop]").forEach((b) => { b.onclick = () => { keep(); setup.coop = b.dataset.coop === "true"; home(); }; });
  $("home").querySelectorAll("[data-opt]").forEach((b) => { b.onclick = () => { keep(); setup[b.dataset.opt] = !setup[b.dataset.opt]; home(); }; });
  $("rulesBtn").onclick = rules;
  $("recordsBtn").onclick = records;
  $("soundBtn").onclick = () => { Sound.toggle(false); keep(); home(); };
  $("startBtn").onclick = () => {
    keep();
    let people = Array.from({ length: setup.n }, (_, i) => ({ name: setup.names[i].trim() || (setup.n > 1 ? `Joueur ${i + 1}` : "Détective"), bot: false }));
    const team = people.map((p) => p.name);
    if (setup.coop) people = people.slice(0, 1);
    const bots = BOTS.filter((b) => !team.some((t) => t.toLowerCase() === b.toLowerCase()));
    while (people.length < 4) {
      const name = bots.shift();
      people.push({ name, bot: true, trait: TRAITS[name][0] });
    }
    launch({ people, team, level: setup.level, scenario: setup.scenario, coop: setup.coop, powers: setup.powers, events: setup.events });
  };
}

function records() {
  const s = stats(), rate = (a, b) => (b ? `${Math.round((a / b) * 100)} %` : "–");
  const top = Object.entries(s.rooms).sort((a, b) => b[1] - a[1])[0];
  open(`<h2 class="center">Palmarès de la maison</h2>
    <dl class="stats"><div><dt>Victoires</dt><dd>${s.wins} sur ${s.games}</dd></div><div><dt>Accusations justes</dt><dd>${rate(s.right, s.tries)}</dd></div><div><dt>Pièce fétiche</dt><dd>${top ? nameOf(top[0]) : "–"}</dd></div></dl>
    <h3>Badges de détective</h3><ul class="badges">${Object.entries(BADGES).map(([id, [name, how]]) => `<li class="${s.badges.includes(id) ? "won" : ""}"><i>${s.badges.includes(id) ? "★" : "?"}</i><span><b>${name}</b>${how}</span></li>`).join("")}</ul>
    <button class="go" data-go="1">Fermer</button>`, true);
  press(sheet).then(() => sheet.close());
}

function rules() {
  open(`<h2>Comment jouer</h2><p>Trois cartes sont cachées : <b>un suspect, un objet et un lieu</b>. C'est la solution. Les autres sont partagées entre les joueurs.</p>
    <ol class="rules"><li><span><b>Avance.</b> Lance le dé et touche une pièce éclairée. Les portes dorées sont des passages secrets.</span></li>
    <li><span><b>Interroge.</b> Choisis un suspect et un objet. Le premier joueur qui a une de ces cartes te la montre en secret.</span></li>
    <li><span><b>Élimine.</b> Une carte montrée est hors de cause. Ton carnet la tamponne pour toi.</span></li>
    <li><span><b>Accuse.</b> Quand il ne reste qu'une possibilité, touche « Je connais la solution ». Une erreur, et tu ne joues plus !</span></li></ol>
    <button class="go" data-go="1">Compris</button>`, true);
  press(sheet).then(() => sheet.close());
}

$("bookBtn").onclick = showBook;
$("table").addEventListener("click", (e) => {
  if (hurry && game && game.players[game.turn].bot && !sheet.open && !e.target.closest("button:not(.room)")) hurry();
});
// Le tonnerre suit l'éclair, comme dans la vraie vie.
$("board").addEventListener("animationiteration", (e) => {
  if (e.animationName === "storm" && e.target.parentElement.parentElement.parentElement.dataset.room === "bureau") Sound.play("thunder", 0.5);
});
$("quit").onclick = async () => {
  if (sheet.open) return;
  open(`<h2>Menu</h2><button class="go" data-go="stay">Continuer la partie</button>${game.players.some((p) => p.trait) ? `<h3>${game.coop ? "Les témoins" : "Tes adversaires"}</h3><ul>${game.players.filter((p) => p.trait).map((p) => `<li><b>${esc(p.name)}</b> : ${TRAITS[p.name][1]}.</li>`).join("")}</ul>` : ""}${game.options.powers && viewer >= 0 && game.players[viewer].hero ? `<p><b>Ton pouvoir, ${POWERS[game.players[viewer].hero].name} :</b> ${POWERS[game.players[viewer].hero].text}${game.players[viewer].used ? " (déjà utilisé)" : ""}</p>` : ""}<button class="wide" data-go="sound">${Sound.on ? "Couper le son" : "Remettre le son"}</button><button class="wide" data-go="rules">Comment jouer</button><button class="wide" data-go="home">Quitter (la partie est gardée)</button>`, true);
  const go = await press(sheet);
  sheet.close();
  if (go === "sound") Sound.toggle(true);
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
