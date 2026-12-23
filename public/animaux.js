// Dessins du jeu simple : animaux (120 x 140), accessoires et objets à retrouver (100 x 100).
"use strict";

const ears = (d, inner, color, pink) => `<g fill="${color}">${d}</g><g fill="${pink}">${inner}</g>`;
const round = (color, inside) => `<g fill="${color}"><circle cx="35" cy="38" r="13"/><circle cx="85" cy="38" r="13"/></g><g fill="${inside}"><circle cx="35" cy="39" r="7"/><circle cx="85" cy="39" r="7"/></g>`;
const nose = (c = "#2a1f45") => `<path d="M55 69h10l-5 6z" fill="${c}" stroke="${c}" stroke-width="2" stroke-linejoin="round"/><path d="M60 75q-1 6-8 5M60 75q1 6 8 5" stroke="${c}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;

const ANIMALS = {
  renard: { name: "le renard", he: "Il", fur: "#f0803a", top: "#3a6fd0",
    back: ears('<path d="M30 58L26 18l28 20zM90 58l4-40-28 20z"/>', '<path d="M33 48l-2-20 14 11zM87 48l2-20-14 11z"/>', "#f0803a", "#5a2c22"),
    face: `<path d="M31 66q14-4 29 10 15-14 29-10-5 27-29 28-24-1-29-28z" fill="#fff"/>${nose()}` },
  lapin: { name: "le lapin", he: "Il", fur: "#c9b7a8", top: "#d9497e",
    back: ears('<ellipse cx="33" cy="26" rx="9" ry="25" transform="rotate(-16 33 26)"/><ellipse cx="87" cy="26" rx="9" ry="25" transform="rotate(16 87 26)"/>', '<ellipse cx="33" cy="27" rx="4" ry="17" transform="rotate(-16 33 27)"/><ellipse cx="87" cy="27" rx="4" ry="17" transform="rotate(16 87 27)"/>', "#c9b7a8", "#f4a9b8"),
    face: `<ellipse cx="60" cy="78" rx="15" ry="11" fill="#fff"/>${nose("#c94a68")}<path d="M56 82h8v8h-8z" fill="#fff" stroke="#c9b7a8" stroke-width="1.5"/>` },
  ours: { name: "l'ours", he: "Il", fur: "#9a623c", top: "#1f8a5b", back: round("#9a623c", "#d9a679"),
    face: `<ellipse cx="60" cy="76" rx="17" ry="13" fill="#e6bd94"/>${nose()}` },
  panda: { name: "le panda", he: "Il", fur: "#fff", top: "#7a4fc0", back: round("#2a2a33", "#2a2a33"),
    face: `<g fill="#2a2a33"><ellipse cx="48" cy="61" rx="10" ry="12" transform="rotate(20 48 61)"/><ellipse cx="72" cy="61" rx="10" ry="12" transform="rotate(-20 72 61)"/></g>${nose()}`, eye: "#fff" },
  chat: { name: "le chat", he: "Il", fur: "#8d93a8", top: "#d6303f",
    back: ears('<path d="M30 56l0-36 24 18zM90 56l0-36-24 18z"/>', '<path d="M35 46l0-16 12 9zM85 46l0-16-12 9z"/>', "#8d93a8", "#f4a9b8"),
    face: `<ellipse cx="60" cy="78" rx="14" ry="10" fill="#fff"/>${nose("#c94a68")}<path d="M40 75l-18-4M40 80l-18 3M80 75l18-4M80 80l18 3" stroke="#2a1f45" stroke-width="2" stroke-linecap="round"/>` },
  grenouille: { name: "la grenouille", he: "Elle", fur: "#62b94f", top: "#e0702a",
    back: '<g fill="#62b94f"><circle cx="40" cy="38" r="14"/><circle cx="80" cy="38" r="14"/></g>',
    face: '<path d="M38 74q22 20 44 0" stroke="#24592a" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="37" cy="72" r="5" fill="#f2a0a0"/><circle cx="83" cy="72" r="5" fill="#f2a0a0"/>' },
  cochon: { name: "le cochon", he: "Il", fur: "#f5a3b5", top: "#2456c7",
    back: '<path d="M30 54q-8-26 4-32 12 4 20 14zM90 54q8-26-4-32-12 4-20 14z" fill="#e07f97"/>',
    face: '<ellipse cx="60" cy="74" rx="14" ry="10" fill="#e07f97"/><g fill="#8f3a50"><ellipse cx="55" cy="74" rx="2.6" ry="4"/><ellipse cx="65" cy="74" rx="2.6" ry="4"/></g><path d="M52 88q8 5 16 0" stroke="#8f3a50" stroke-width="3" fill="none" stroke-linecap="round"/>' },
  hibou: { name: "le hibou", he: "Il", fur: "#8a6bb5", top: "#b5522b",
    back: '<path d="M32 50L28 20l24 16zM88 50l4-30-24 16z" fill="#6a4d94"/>',
    face: '<circle cx="48" cy="61" r="14" fill="#fff"/><circle cx="72" cy="61" r="14" fill="#fff"/><path d="M53 71h14l-7 13z" fill="#f2a02c"/>' }
};

const PATTERNS = {
  stripes: '<path d="M0 104h120M0 118h120M0 132h120" stroke="#fff" stroke-width="7"/>',
  dots: '<g fill="#fff"><circle cx="34" cy="116" r="6"/><circle cx="60" cy="118" r="6"/><circle cx="86" cy="116" r="6"/><circle cx="46" cy="133" r="6"/><circle cx="73" cy="133" r="6"/><circle cx="21" cy="133" r="6"/><circle cx="99" cy="133" r="6"/></g>',
  star: '<path d="M60 103l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#fff"/>'
};
const HAT = '<ellipse cx="60" cy="38" rx="32" ry="7" fill="#2a1f45"/><path d="M41 37V11q19-7 38 0v26q-19 6-38 0z" fill="#2a1f45"/><path d="M41 27q19 6 38 0v9q-19 6-38 0z" fill="#ffd34d"/>';
const GLASSES = '<g fill="#fff" stroke="#14246b" stroke-width="5"><circle cx="47" cy="61" r="11.5"/><circle cx="73" cy="61" r="11.5"/></g><path d="M57 58q3-3 6 0" stroke="#14246b" stroke-width="5" fill="none"/>';
const FLOWER = '<g transform="translate(91 46)"><g fill="#ff5c9a" stroke="#fff" stroke-width="1.5"><circle cy="-9" r="7.5"/><circle cx="9" cy="-2" r="7.5"/><circle cx="5" cy="8" r="7.5"/><circle cx="-5" cy="8" r="7.5"/><circle cx="-9" cy="-2" r="7.5"/></g><circle r="6" fill="#ffd34d"/></g>';
const NECK = {
  scarf: '<path d="M70 98l18 4-3 32H71z" fill="#c9202f" stroke="#fff" stroke-width="2"/><path d="M34 88q26 14 52 0l4 12q-30 16-60 0z" fill="#e8333f" stroke="#fff" stroke-width="2"/><path d="M72 124h13" stroke="#fff" stroke-width="3"/>',
  bow: '<path d="M60 98L36 85v26zM60 98l24-13v26z" fill="#f2a02c" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/><circle cx="60" cy="98" r="7" fill="#d97c10" stroke="#fff" stroke-width="2"/>'
};

let clipId = 0;
const BODY = "M12 142q2-46 48-46t48 46z";
function sweater(color, pattern) {
  const id = `c${++clipId}`;
  return `<clipPath id="${id}"><path d="${BODY}"/></clipPath><path d="${BODY}" fill="${color}"/><g clip-path="url(#${id})">${PATTERNS[pattern]}</g>`;
}

// s = { animal, hat, glasses, flower, neck, top }
function animalSvg(s) {
  const a = ANIMALS[s.animal];
  const eye = s.glasses ? "#2a1f45" : a.eye || "#2a1f45";
  return `<svg viewBox="0 0 120 140" aria-hidden="true">${sweater(a.top, s.top)}${a.back}<ellipse cx="60" cy="64" rx="33" ry="31" fill="${a.fur}"/>${a.face}
    ${s.glasses ? GLASSES : ""}<circle cx="48" cy="61" r="4.4" fill="${eye}"/><circle cx="72" cy="61" r="4.4" fill="${eye}"/>
    ${s.neck ? NECK[s.neck] : ""}${s.hat ? HAT : ""}${s.flower ? FLOWER : ""}</svg>`;
}

// Les indices : ce qui se voit, donc compréhensible sans lire.
const CLUES = {
  hat: { text: "un chapeau", not: "de chapeau", box: "22 0 76 50", art: HAT },
  glasses: { text: "des lunettes", not: "de lunettes", box: "28 38 64 46", art: GLASSES },
  flower: { text: "une fleur", not: "de fleur", box: "68 23 46 46", art: FLOWER },
  scarf: { text: "une écharpe rouge", not: "d'écharpe", box: "24 78 72 64", art: NECK.scarf },
  bow: { text: "un nœud papillon", not: "de nœud papillon", box: "28 76 64 44", art: NECK.bow },
  stripes: { text: "un pull à rayures", not: "de rayures", box: "8 92 104 50", pattern: "stripes" },
  dots: { text: "un pull à pois", not: "de pois", box: "8 92 104 50", pattern: "dots" },
  star: { text: "un pull avec une étoile", not: "d'étoile", box: "8 92 104 50", pattern: "star" }
};
function clueSvg(id) {
  const c = CLUES[id];
  return `<svg viewBox="${c.box}" aria-hidden="true">${c.pattern ? sweater("#4a5578", c.pattern) : c.art}</svg>`;
}

// Les objets à retrouver.
const ITEMS = [
  { id: "gateau", name: "le gâteau", art: '<ellipse cx="50" cy="86" rx="44" ry="8" fill="#fff"/><path d="M16 50h68v34H16z" fill="#f48ba4"/><path d="M16 50v12q8 12 14 0 6 14 14 0 6 12 13 0 7 14 14 0 7 10 13-2V50z" fill="#fff"/><ellipse cx="50" cy="50" rx="34" ry="9" fill="#fff"/><path d="M50 46V26" stroke="#3a6fd0" stroke-width="6"/><path d="M50 8q10 12 0 18-10-6 0-18z" fill="#f2852c"/>' },
  { id: "couronne", name: "la couronne", art: '<path d="M12 80L6 30l24 20L50 16l20 34 24-20-6 50z" fill="#f5b921"/><path d="M12 80h76v10H12z" fill="#d99712"/><g fill="#d6303f"><circle cx="50" cy="66" r="8"/><circle cx="6" cy="28" r="6"/><circle cx="50" cy="14" r="6"/><circle cx="94" cy="28" r="6"/></g><circle cx="27" cy="68" r="5" fill="#3a6fd0"/><circle cx="73" cy="68" r="5" fill="#3a6fd0"/>' },
  { id: "ballon", name: "le ballon", art: '<circle cx="50" cy="50" r="42" fill="#fff"/><path d="M50 8a42 42 0 0 1 36 21L50 50z" fill="#d6303f"/><path d="M86 71a42 42 0 0 1-36 21V50z" fill="#3a6fd0"/><path d="M14 71a42 42 0 0 1 0-42l36 21z" fill="#1f8a5b"/><circle cx="50" cy="50" r="9" fill="#ffd34d"/><circle cx="50" cy="50" r="42" fill="none" stroke="#2a1f45" stroke-width="3"/>' },
  { id: "nounours", name: "le nounours", art: '<g fill="#c98a52"><circle cx="30" cy="20" r="12"/><circle cx="70" cy="20" r="12"/><ellipse cx="50" cy="70" rx="24" ry="24"/><circle cx="22" cy="62" r="11"/><circle cx="78" cy="62" r="11"/><circle cx="32" cy="88" r="12"/><circle cx="68" cy="88" r="12"/><circle cx="50" cy="34" r="25"/></g><ellipse cx="50" cy="72" rx="14" ry="15" fill="#f0cfa5"/><ellipse cx="50" cy="42" rx="11" ry="8" fill="#f0cfa5"/><g fill="#2a1f45"><circle cx="41" cy="30" r="3.5"/><circle cx="59" cy="30" r="3.5"/><ellipse cx="50" cy="39" rx="4" ry="3"/></g>' },
  { id: "glace", name: "la glace", art: '<path d="M28 50h44L50 98z" fill="#e0a052"/><path d="M36 50l22 30M64 50L42 80" stroke="#b87830" stroke-width="3"/><circle cx="34" cy="42" r="17" fill="#f48ba4"/><circle cx="66" cy="42" r="17" fill="#fff"/><circle cx="50" cy="24" r="18" fill="#8fd6b0"/><circle cx="50" cy="6" r="6" fill="#d6303f"/>' },
  { id: "cadeau", name: "le cadeau", art: '<rect x="12" y="44" width="76" height="48" rx="4" fill="#d6303f"/><rect x="6" y="32" width="88" height="17" rx="4" fill="#ee4f5c"/><path d="M42 32h16v60H42z" fill="#ffd34d"/><path d="M50 32Q22 30 24 14q12-8 26 18 14-26 26-18 2 16-26 18z" fill="#f5b921"/>' },
  { id: "guitare", name: "la guitare", art: '<path d="M44 4h12v46H44z" fill="#6b3a20"/><path d="M50 40q16 0 16 12 0 6 6 12 8 32-22 34-30-2-22-34 6-6 6-12 0-12 16-12z" fill="#e8892f"/><circle cx="50" cy="66" r="9" fill="#4a2614"/><path d="M40 84h20" stroke="#4a2614" stroke-width="5"/><path d="M47 6v78M53 6v78" stroke="#fff" stroke-width="1.5"/><path d="M38 8h24" stroke="#4a2614" stroke-width="4"/>' },
  { id: "cerfvolant", name: "le cerf-volant", art: '<path d="M56 6l30 32-40 34L22 24z" fill="#3a6fd0"/><path d="M56 6l30 32-32 2z" fill="#d6303f"/><path d="M46 72L22 24l32 16z" fill="#8fd6b0"/><path d="M56 6L46 72M22 24l64 14" stroke="#fff" stroke-width="3"/><path d="M46 72q-20 4-14 14t-18 10" stroke="#2a1f45" stroke-width="3" fill="none"/><path d="M26 80l12 4-9 8z" fill="#d6303f"/>' },
  { id: "tresor", name: "le trésor", art: '<path d="M10 48q0-32 40-32t40 32z" fill="#8a4b26"/><g fill="#f5b921" stroke="#d99712" stroke-width="2"><circle cx="30" cy="48" r="9"/><circle cx="48" cy="44" r="9"/><circle cx="66" cy="47" r="9"/></g><rect x="8" y="50" width="84" height="40" rx="4" fill="#a4603a"/><path d="M22 50v40M78 50v40" stroke="#f5b921" stroke-width="6"/><rect x="42" y="50" width="16" height="18" rx="3" fill="#f5b921"/><circle cx="50" cy="59" r="3.5" fill="#4a2614"/>' }
];
const itemSvg = (item) => `<svg viewBox="0 0 100 100" aria-hidden="true">${item.art}</svg>`;
