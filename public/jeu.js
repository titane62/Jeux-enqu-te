// Jeu simple : une seule action par écran, aucune défaite, aucun chrono.
// Dessins : scenes.js (les pièces) et animaux.js (animaux, accessoires, objets).
"use strict";
{
const $ = (id) => document.getElementById(id);
const stage = $("stage");
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const shuffle = (list) => list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const SPEAKER = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4 14h8l11-9v30l-11-9H4z" fill="#d6303f"/><path d="M28 13q6 7 0 14M32 8q11 12 0 24" stroke="#d6303f" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>';

/* ---------- Mémoire de l'appareil ---------- */

let saved = { found: [], wins: 0, sound: true };
try { saved = { ...saved, ...JSON.parse(localStorage.getItem("quilapris")) }; } catch {}
const save = () => { try { localStorage.setItem("quilapris", JSON.stringify(saved)); } catch {} };

/* ---------- Voix et sons ---------- */

const synth = window.speechSynthesis;
let audio;

function speak(text) {
  if (!synth) return;
  synth.cancel();
  if (!saved.sound) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "fr-FR";
  u.voice = synth.getVoices().find((v) => v.lang.replace("_", "-").startsWith("fr")) || null;
  u.rate = 0.9;
  synth.speak(u);
}

function chime(...notes) {
  if (!saved.sound) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
    notes.forEach((f, i) => {
      const t = audio.currentTime + i * 0.12;
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = "triangle";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  } catch {}
}

/* ---------- Écrans ---------- */

let timers = [];
const later = (fn, ms) => timers.push(setTimeout(fn, ms));

function screen(name, html) {
  timers.forEach(clearTimeout);
  timers = [];
  stage.className = name;
  stage.innerHTML = html;
  $("homeBtn").hidden = name === "home";
  scrollTo(0, 0);
}

const bubble = '<button class="say" id="say" aria-live="polite"><span></span>' + SPEAKER + "</button>";
function say(text) {
  const box = $("say");
  box.firstChild.textContent = text;
  box.onclick = () => speak(text);
  speak(text);
}

function home() {
  if (synth) synth.cancel();
  const gang = [
    { animal: "renard", top: "stripes", hat: true }, { animal: "grenouille", top: "dots", glasses: true },
    { animal: "panda", top: "star", neck: "bow" }, { animal: "lapin", top: "stripes", flower: true }
  ];
  screen("home", `<h1>Qui l'a pris ?</h1><div class="gang">${gang.map(animalSvg).join("")}</div>
    <p class="big">Trouve l'animal coquin !</p>
    <button class="go" id="play">Jouer</button>
    <button class="second" id="shelfBtn">Mes trouvailles : ${saved.found.length} sur ${ITEMS.length}</button>
    <a class="more" id="more" href="grande.html" hidden>Grande enquête à plusieurs</a>`);
  $("play").onclick = newCase;
  $("shelfBtn").onclick = shelf;
  $("more").hidden = !hasServer;
}

// La grande enquête a besoin du serveur : on ne la propose que s'il répond.
let hasServer = false;
fetch("health").then((r) => r.json()).then((d) => {
  hasServer = d.ok === true;
  if ($("more")) $("more").hidden = !hasServer;
}).catch(() => {});

/* ---------- Tirage d'une énigme ---------- */

const KINDS = { hat: [true, false], glasses: [true, false], flower: [true, false], neck: ["scarf", "bow", null], top: ["stripes", "dots", "star"] };
let game;
let session = 0;

// Le coupable a trois signes visibles. Chaque indice élimine au moins un animal,
// et le dernier n'en laisse qu'un : la solution est toujours unique.
function makeCase() {
  const easy = saved.wins < 3;
  const clues = shuffle(Object.keys(KINDS)).slice(0, 3);
  const random = () => Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, pick(v)]));
  const names = shuffle(Object.keys(ANIMALS));
  const thief = { ...random(), animal: names.pop() };
  for (const k of clues) thief[k] = pick(KINDS[k].filter(Boolean));

  const others = (easy ? [0, 1, 2] : [0, 0, 1, 1, 2]).map((step) => {
    const s = { ...random(), animal: names.pop() };
    clues.forEach((k, i) => {
      if (i < step) s[k] = thief[k];
      if (i === step) s[k] = pick(KINDS[k].filter((v) => v !== thief[k]));
    });
    return s;
  });
  const missing = ITEMS.filter((i) => !saved.found.includes(i.id) && !(game && game.item === i));
  return {
    thief, clues, step: 0,
    suspects: shuffle([thief, ...others]),
    rooms: shuffle(Object.keys(SCENES)).slice(0, 3),
    item: pick(missing.length ? missing : ITEMS)
  };
}

function newCase() {
  game = makeCase();
  chime(392, 523);
  screen("story", `<div class="missing pop">${itemSvg(game.item)}</div>${bubble}<button class="go" id="next">Chercher</button>`);
  say(`Oh non ! Un animal a pris ${game.item.name}. Aide-moi à le trouver !`);
  $("next").onclick = search;
}

/* ---------- Fouiller une pièce ---------- */

function search() {
  const room = game.rooms[game.step];
  const spots = Object.entries(SPOTS).filter(([id]) => id.startsWith(`${room}-`));
  const hidden = pick(spots)[0];
  let left = spots.length;
  screen("search", `${bubble}<div class="scene pop">${sceneSvg(room)}${spots.map(([id, [x, y]], i) =>
    `<button class="spot" data-id="${id}" aria-label="Objet ${i + 1}" style="left:${x / 3.6}%;top:${y / 3}%"></button>`).join("")}</div>`);
  say(game.step ? "Cherche un autre indice. Touche un rond !" : "Un indice est caché ici. Touche un rond !");

  for (const btn of stage.querySelectorAll(".spot")) {
    btn.onclick = () => {
      if (btn.classList.contains("empty") || left < 0) return;
      const art = stage.querySelector(`[data-o="${btn.dataset.id.split("-")[1]}"]`);
      art.classList.add("wobble");
      if (btn.dataset.id === hidden) {
        left = -1;
        chime(523, 659, 784);
        later(showClue, 550);
      } else {
        left -= 1;
        btn.classList.add("empty");
        chime(330);
        say(left === 1 ? "Rien ici. C'est forcément l'autre !" : "Rien ici. Essaie encore !");
      }
    };
  }
}

const clueId = () => {
  const kind = game.clues[game.step];
  return typeof game.thief[kind] === "string" ? game.thief[kind] : kind;
};

function showClue() {
  const id = clueId();
  screen("found", `<div class="clue pop">${clueSvg(id)}</div>${bubble}<button class="go" id="next">Continuer</button>`);
  say(`Un indice ! Le coquin porte ${CLUES[id].text}.`);
  $("next").onclick = sort;
}

/* ---------- Trouver les animaux qui correspondent ---------- */

function sort() {
  const kind = game.clues[game.step];
  const id = clueId();
  const fits = (s) => s[kind] === game.thief[kind];
  const total = game.suspects.filter(fits).length;
  const last = total === 1;
  let found = 0;
  let done = false;

  screen("sort", `<div class="clue-row"><div class="clue">${clueSvg(id)}</div>${bubble}</div>
    <div class="animals${game.suspects.length > 4 ? " six" : ""}">${game.suspects.map((s) =>
      `<button class="animal pop" aria-label="${cap(ANIMALS[s.animal].name)}">${animalSvg(s)}</button>`).join("")}</div>
    <div class="count" aria-hidden="true">${"<i></i>".repeat(total)}</div>`);
  say(last ? `Qui porte ${CLUES[id].text} ? C'est lui, le coquin !` : `Qui porte ${CLUES[id].text} ? Il y en a ${total}.`);

  const cards = [...stage.querySelectorAll(".animal")];
  const remaining = () => cards.filter((c, i) => fits(game.suspects[i]) && !c.classList.contains("yes"));

  // Après quelques secondes sans réussite, une bonne réponse bouge doucement.
  const help = () => {
    clearTimeout(help.timer);
    cards.forEach((c) => c.classList.remove("hintme"));
    help.timer = setTimeout(() => { if (!done && remaining()[0]) remaining()[0].classList.add("hintme"); }, 9000);
    timers.push(help.timer);
  };
  help();

  cards.forEach((card, i) => {
    card.onclick = () => {
      const s = game.suspects[i];
      if (done || card.classList.contains("yes")) return;
      if (!fits(s)) {
        card.classList.remove("wobble");
        void card.offsetWidth;
        card.classList.add("wobble");
        chime(294);
        say(`Regarde bien ${ANIMALS[s.animal].name} : ${ANIMALS[s.animal].he.toLowerCase()} n'a pas ${CLUES[id].not}.`);
        return;
      }
      card.classList.add("yes");
      stage.querySelectorAll(".count i")[found].classList.add("on");
      found += 1;
      chime(440 + found * 110, 660 + found * 110);
      help();
      if (found < total) return;
      done = true;
      if (last) return later(win, 700);
      say("Bravo ! Les autres n'ont rien fait.");
      later(() => cards.forEach((c, j) => { if (!fits(game.suspects[j])) c.classList.add("gone"); }), 500);
      later(() => {
        game.suspects = game.suspects.filter(fits);
        game.step += 1;
        const go = document.createElement("button");
        go.className = "go pop";
        go.textContent = "Continuer";
        go.onclick = search;
        stage.querySelector(".count").replaceWith(go);
        go.scrollIntoView({ block: "nearest" });
      }, 1200);
    };
  });
}

/* ---------- Victoire et trouvailles ---------- */

function win() {
  const a = ANIMALS[game.thief.animal];
  saved.wins += 1;
  session += 1;
  const isNew = !saved.found.includes(game.item.id);
  if (isNew) saved.found.push(game.item.id);
  save();
  chime(523, 659, 784, 1047, 784, 1047);
  const colors = ["#d6303f", "#3a6fd0", "#1f8a5b", "#fff", "#f48ba4"];
  screen("win", `<div class="duo pop"><div>${animalSvg(game.thief)}</div><div>${itemSvg(game.item)}</div></div>${bubble}
    <button class="go" id="next">Encore !</button><button class="second" id="shelfBtn">Mes trouvailles</button>
    ${Array.from({ length: 36 }, (_, i) => `<i class="confetti" style="left:${Math.random() * 98}%;background:${colors[i % 5]};animation-delay:${Math.random() * 1.2}s"></i>`).join("")}`);
  const pause = session % 5 === 0 ? " Tu as bien joué. On fait une petite pause ?" : "";
  say(`Bravo ! C'était ${a.name}. ${a.he} dit pardon et rend ${game.item.name}.${pause}`);
  $("next").onclick = newCase;
  $("shelfBtn").onclick = shelf;
}

function shelf() {
  const all = saved.found.length === ITEMS.length;
  screen("things", `${bubble}<div class="shelf">${ITEMS.map((i) =>
    `<div class="pop${saved.found.includes(i.id) ? "" : " no"}">${itemSvg(i)}</div>`).join("")}</div><button class="go" id="next">Jouer</button>`);
  const n = saved.found.length;
  say(all ? "Tu as tout retrouvé ! Quel grand détective !" : n ? `Tu as retrouvé ${n} objet${n > 1 ? "s" : ""}. Il en reste ${ITEMS.length - n} !` : "Joue pour remplir ton étagère !");
  $("next").onclick = newCase;
}

/* ---------- Démarrage ---------- */

function showSound() {
  $("soundBtn").textContent = saved.sound ? "Son : oui" : "Son : non";
  $("soundBtn").setAttribute("aria-pressed", String(saved.sound));
}
$("soundBtn").onclick = () => {
  saved.sound = !saved.sound;
  save();
  showSound();
  if (!saved.sound && synth) synth.cancel();
  else if ($("say")) speak($("say").textContent);
};
$("homeBtn").onclick = home;
showSound();
home();
}
