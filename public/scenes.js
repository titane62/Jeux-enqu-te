// Tous les dessins du jeu, en SVG : 8 pièces (360 x 300) et 8 portraits (120 x 120).
// Dans une pièce, chaque objet à toucher est un groupe data-o="<id>", et SPOTS donne son centre.
"use strict";

const floor = (wall, ground, y = 205) =>
  `<rect width="360" height="300" fill="${wall}"/><rect y="${y}" width="360" height="${300 - y}" fill="${ground}"/>
   <rect y="${y - 6}" width="360" height="6" fill="#0003"/>`;
const night = (x, y, w, h) =>
  `<rect x="${x - 5}" y="${y - 5}" width="${w + 10}" height="${h + 10}" rx="3" fill="#e2c9a0"/>
   <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#16264d"/>
   <circle cx="${x + w * 0.68}" cy="${y + h * 0.28}" r="9" fill="#fdf0c0"/>
   <circle cx="${x + w * 0.25}" cy="${y + h * 0.4}" r="1.5" fill="#fff"/><circle cx="${x + w * 0.4}" cy="${y + h * 0.18}" r="1.5" fill="#fff"/>
   <path d="M${x + w / 2} ${y}v${h}M${x} ${y + h / 2}h${w}" stroke="#e2c9a0" stroke-width="4"/>`;
const lamp = (x, y) =>
  `<path d="M${x} 0v${y}" stroke="#2228" stroke-width="3"/><path d="M${x - 70} 300L${x - 16} ${y + 14}h32L${x + 70} 300z" fill="#ffe9a3" opacity=".1"/>
   <path d="M${x - 22} ${y + 16}l10-20h24l10 20z" fill="#f2b84b"/><circle cx="${x}" cy="${y + 18}" r="6" fill="#fff3c4"/>`;
const books = (x, y, w) => {
  const colors = ["#c8553d", "#f2b84b", "#5b8e7d", "#e8dcc0", "#7a6fb0", "#3e7cb1"];
  let out = "";
  for (let i = 0, px = x; px < x + w - 7; i++) {
    const bw = 7 + ((i * 5) % 4), bh = 24 + ((i * 7) % 11);
    out += `<rect x="${px}" y="${y - bh}" width="${bw}" height="${bh}" rx="1" fill="${colors[(i * 5 + y) % 6]}"/>`;
    px += bw + 1;
  }
  return out;
};
const obj = (id, body) => `<g data-o="${id}">${body}</g>`;

const SCENES = {
  salon: floor("#5c6f9c", "#8a5a3c") + night(140, 28, 80, 72) + lamp(262, 30) +
    `<ellipse cx="185" cy="258" rx="135" ry="26" fill="#a83f3f"/><ellipse cx="185" cy="258" rx="112" ry="19" fill="none" stroke="#f2b84b" stroke-width="3"/>
     <path d="M118 22q-6 50-12 92h22q8-50 6-92zM242 22q6 50 12 92h-22q-8-50-6-92z" fill="#a83f3f"/>` +
    obj("horloge", `<rect x="32" y="66" width="52" height="150" rx="6" fill="#5a3420"/><path d="M28 68q30-30 60 0z" fill="#6f4429"/>
      <circle cx="58" cy="94" r="19" fill="#fff6df" stroke="#f2b84b" stroke-width="3"/><path d="M58 94V80M58 94l-9-7" stroke="#222" stroke-width="3" stroke-linecap="round"/>
      <rect x="44" y="124" width="28" height="74" rx="3" fill="#2e1a10"/><path d="M58 126v44" stroke="#f2b84b" stroke-width="2"/><circle cx="58" cy="176" r="9" fill="#f2b84b"/>`) +
    obj("vitrine", `<rect x="146" y="186" width="78" height="62" rx="3" fill="#6f4429"/><rect x="154" y="196" width="62" height="42" fill="#5a3420"/>
      <rect x="150" y="126" width="70" height="60" fill="#bfe6f5" opacity=".45"/><path d="M150 186v-60h70v60" fill="none" stroke="#f2b84b" stroke-width="3"/>
      <path d="M220 126l26 9v58l-26-7z" fill="#dff4fb" opacity=".6" stroke="#f2b84b" stroke-width="2"/>
      <ellipse cx="185" cy="179" rx="25" ry="8" fill="#a83f3f"/><ellipse cx="185" cy="176" rx="11" ry="3.5" fill="#6d2424"/>`) +
    obj("vase", `<rect x="278" y="200" width="62" height="7" rx="2" fill="#6f4429"/><path d="M286 207v46M332 207v46" stroke="#6f4429" stroke-width="6"/>
      <path d="M309 170q-4-28-18-34M309 170v-44M309 170q4-26 18-32" stroke="#4f8a5b" stroke-width="3" fill="none"/>
      <circle cx="290" cy="133" r="9" fill="#f7a8b8"/><circle cx="309" cy="122" r="10" fill="#fff0f3"/><circle cx="328" cy="135" r="9" fill="#f7a8b8"/>
      <path d="M298 166h22q12 18 0 34h-22q-12-16 0-34z" fill="#3e7cb1"/><path d="M295 182h28" stroke="#fff" stroke-width="3"/>`),

  bibliotheque: floor("#6a4a3a", "#4a2f22") +
    `<rect x="14" y="18" width="150" height="190" fill="#3b2217"/><rect x="196" y="18" width="150" height="112" fill="#3b2217"/>
     <path d="M14 66h150M14 114h150M14 162h150M196 72h150M196 126h150" stroke="#8a5a3c" stroke-width="7"/>` +
    books(20, 62, 138) + books(20, 110, 138) + books(20, 158, 138) + books(202, 68, 138) + books(202, 122, 138) + lamp(180, 26) +
    `<rect x="118" y="196" width="220" height="13" rx="3" fill="#a06a43"/><path d="M134 209v70M322 209v70" stroke="#8a5a3c" stroke-width="12"/>` +
    obj("telephone", `<path d="M272 196q0-22 20-22h12q20 0 20 22z" fill="#2a2a33"/><circle cx="298" cy="184" r="8" fill="#e8dcc0"/><circle cx="298" cy="184" r="3" fill="#2a2a33"/>
      <path d="M266 174q-2-14 14-14h36q16 0 14 14l-12 1q0-7-6-7h-28q-6 0-6 7z" fill="#c8553d"/>`) +
    obj("catalogue", `<path d="M158 194l36-7 36 7v-22q-18-8-36 0-18-8-36 0z" fill="#fff6df"/><path d="M194 172v15" stroke="#b9a888" stroke-width="2"/>
      <path d="M176 173l7 6-7 8-7-8z" fill="#6fc3df"/><path d="M202 177h20M202 183h13" stroke="#c8553d" stroke-width="2.5"/><path d="M214 192l22-14" stroke="#f2b84b" stroke-width="4"/>`) +
    obj("globe", `<path d="M46 270h40M66 246v24" stroke="#c98d4e" stroke-width="7" stroke-linecap="round"/><circle cx="66" cy="218" r="28" fill="#3e7cb1"/>
      <path d="M48 206q10-14 22-8 4 10-6 14-4 12-14 6zM72 222q14-6 16 4-4 14-12 14-8-8-4-18z" fill="#7dbb76"/><path d="M86 190a34 34 0 0 1-4 56" fill="none" stroke="#c98d4e" stroke-width="4"/>`),

  jardin: `<rect width="360" height="300" fill="#1c2f5c"/><circle cx="296" cy="50" r="24" fill="#fdf0c0"/>
     <g fill="#fff"><circle cx="40" cy="30" r="1.8"/><circle cx="210" cy="24" r="1.8"/><circle cx="244" cy="70" r="1.5"/><circle cx="180" cy="52" r="1.5"/><circle cx="336" cy="104" r="1.5"/></g>
     <path d="M0 62h150v120H0z" fill="#51608a"/><path d="M-6 64L76 22l82 42z" fill="#3a4468"/>` + night(48, 88, 54, 58) +
    `<path d="M0 172q40-26 80-6t84-4 90 2 106-6v142H0z" fill="#2f6b4a"/><path d="M0 206q90-26 180-8t180-8v110H0z" fill="#418a5c"/>
     <path d="M96 176q42 34 20 64t24 60h92q-52-34-28-66t-52-60z" fill="#d9c08f"/>
     <path d="M316 176v-34" stroke="#6f4429" stroke-width="12"/><circle cx="316" cy="116" r="36" fill="#245a3c"/><circle cx="296" cy="134" r="22" fill="#2f6b4a"/>` +
    obj("empreintes", `<g fill="#6b4f2c"><ellipse cx="152" cy="208" rx="7" ry="11" transform="rotate(-18 152 208)"/><ellipse cx="172" cy="222" rx="7" ry="11" transform="rotate(-14 172 222)"/>
      <ellipse cx="156" cy="240" rx="8" ry="12" transform="rotate(-8 156 240)"/><ellipse cx="180" cy="256" rx="8" ry="12" transform="rotate(-10 180 256)"/></g>`) +
    obj("gant", `<path d="M284 216q-16 0-26-14t-32-2-30 8-26 14q-6 22 20 24h84q26-4 10-30z" transform="translate(52 24)" fill="#245a3c"/>
      <path d="M272 236v-22q0-6 5-6t5 6v-6q0-6 5-6t5 6v-1q0-6 5-6t5 6v4q0-5 4-5t4 5v22q0 14-14 14h-10q-10 0-18-14l-6-9q4-6 10 0z" fill="#fff"/><path d="M280 252h24" stroke="#c9ced8" stroke-width="4"/>`) +
    obj("chat", `<path d="M44 270q-8-44 18-48 28 2 22 48z" fill="#26222e"/><path d="M82 266q22-4 16-28" stroke="#26222e" stroke-width="7" fill="none" stroke-linecap="round"/>
      <circle cx="62" cy="212" r="17" fill="#26222e"/><path d="M47 206l0-18 12 9zM77 206l0-18-12 9z" fill="#26222e"/><ellipse cx="56" cy="211" rx="4" ry="5" fill="#f2d14b"/><ellipse cx="69" cy="211" rx="4" ry="5" fill="#f2d14b"/><path d="M56 208v6M69 208v6" stroke="#111" stroke-width="2"/>`),

  cuisine: floor("#e0b873", "#b86f50") +
    `<g stroke="#a35f43" stroke-width="2"><path d="M0 236h360M0 268h360M60 205v95M130 205v95M200 205v95M270 205v95"/></g>` + night(142, 28, 76, 64) +
    `<rect x="14" y="30" width="96" height="58" rx="3" fill="#5b8e7d"/><path d="M62 30v58" stroke="#46705f" stroke-width="3"/><circle cx="56" cy="60" r="3" fill="#f2d79a"/><circle cx="68" cy="60" r="3" fill="#f2d79a"/>
     <path d="M250 40h92" stroke="#5a3420" stroke-width="5"/><path d="M270 40v18M306 40v14" stroke="#444" stroke-width="3"/><circle cx="270" cy="72" r="15" fill="#4c4f5e"/><path d="M290 54h32v20q-16 10-32 0z" fill="#c8553d"/>
     <rect x="8" y="150" width="214" height="86" fill="#5b8e7d"/><rect x="2" y="142" width="226" height="13" rx="3" fill="#f3e6cc"/><path d="M80 158v76M152 158v76" stroke="#46705f" stroke-width="3"/>
     <rect x="244" y="128" width="100" height="112" rx="5" fill="#4c4f5e"/><rect x="258" y="164" width="72" height="50" rx="4" fill="#22232b"/><path d="M266 210q8-22 16-8 6-22 14-4 8-18 14 0 8-8 12 12z" fill="#f29d38"/><circle cx="268" cy="146" r="5" fill="#ddd"/><circle cx="294" cy="146" r="5" fill="#ddd"/><circle cx="320" cy="146" r="5" fill="#ddd"/>` +
    obj("bougies", `<rect x="32" y="108" width="13" height="34" fill="#fffaf0"/><rect x="50" y="94" width="13" height="48" fill="#fffaf0"/><rect x="68" y="114" width="13" height="28" fill="#fffaf0"/>
      <g fill="#f29d38"><path d="M38 90q9 12 0 17-9-5 0-17zM56 76q9 12 0 17-9-5 0-17zM74 96q9 12 0 17-9-5 0-17z"/></g>`) +
    obj("gateau", `<ellipse cx="172" cy="141" rx="38" ry="6" fill="#fff"/><path d="M142 116h60v22h-60z" fill="#f7a8b8"/><path d="M142 116q4 12 10 4 6 12 12 2 6 12 12 0 6 12 12 0 8 10 14-6z" fill="#fff6f8"/><ellipse cx="172" cy="116" rx="30" ry="6" fill="#fff6f8"/><circle cx="172" cy="108" r="7" fill="#c8313b"/>`) +
    obj("chaussures", `<path d="M248 262v-20h20q2 14 24 16 8 2 8 12h-52z" fill="#33231a"/><path d="M286 278v-20h20q2 14 24 16 8 2 8 12h-52z" fill="#4a3325"/><path d="M286 286h52M248 270h38" stroke="#111" stroke-width="4"/><path d="M308 266l8-4M313 271l8-4" stroke="#e8dcc0" stroke-width="2"/>`),

  bureau: floor("#4f7a6b", "#7a4a30") +
    `<rect x="128" y="26" width="92" height="66" fill="#c98d4e"/><rect x="135" y="33" width="78" height="52" fill="#8fb9d9"/><path d="M135 85l26-30 18 18 12-12 22 24z" fill="#3f6b4f"/>` + lamp(174, 0) +
    `<rect x="118" y="168" width="126" height="13" rx="3" fill="#a06a43"/><rect x="126" y="181" width="110" height="52" fill="#8a5a3c"/><rect x="190" y="190" width="38" height="14" fill="#6f4429"/><circle cx="209" cy="197" r="2.5" fill="#f2b84b"/>
     <rect x="140" y="154" width="42" height="14" rx="2" fill="#f3e6cc"/><path d="M212 168v-22M198 146h28l-5-14h-18z" fill="#7dbb76" stroke="#c98d4e" stroke-width="4"/>
     <ellipse cx="170" cy="268" rx="120" ry="22" fill="#33506b"/>` +
    obj("coffre", `<rect x="254" y="112" width="92" height="106" rx="6" fill="#4c4f5e"/><rect x="264" y="122" width="72" height="86" rx="3" fill="#15161d"/><path d="M264 166h72" stroke="#4c4f5e" stroke-width="4"/>
      <path d="M264 122l-34 14v86l34-14z" fill="#7b8094"/><circle cx="246" cy="172" r="10" fill="#d9dce6"/><path d="M246 163v18M238 172h16" stroke="#4c4f5e" stroke-width="3"/>`) +
    obj("paillette", `<g transform="translate(166 264)"><path d="M0-17L5-5 17 0 5 5 0 17-5 5-17 0-5-5z" fill="#ff4d5e"/><circle r="4" fill="#ffd0d5"/><path d="M20-15l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#fff"/></g>`) +
    obj("plante", `<path d="M56 196q-38-24-36-66 28 12 36 48 0-46 14-66 18 28 0 68 14-26 32-26-6 34-34 44z" fill="#7dbb76"/><path d="M36 192h44l-7 46H43z" fill="#c8553d"/><rect x="32" y="188" width="52" height="11" rx="2" fill="#dd6b50"/>`),

  loges: floor("#8a4f72", "#5b3a4f") +
    `<path d="M0 0h360v12H0z" fill="#6d3c59"/><rect x="112" y="172" width="140" height="12" rx="3" fill="#f3e6cc"/><path d="M124 184v64M240 184v64" stroke="#d9c3a0" stroke-width="10"/>
     <path d="M276 44h76" stroke="#c98d4e" stroke-width="6"/><path d="M282 44v196M346 44v196" stroke="#c98d4e" stroke-width="5"/><ellipse cx="182" cy="272" rx="66" ry="14" fill="#6d3c59"/>
     <rect x="152" y="226" width="60" height="12" rx="5" fill="#f2b84b"/><path d="M162 238v34M202 238v34" stroke="#c98d4e" stroke-width="6"/>` +
    obj("miroir", `<rect x="132" y="52" width="100" height="112" rx="10" fill="#f2b84b"/><rect x="144" y="64" width="76" height="88" rx="5" fill="#bfe0ee"/><path d="M152 138l44-68M172 146l40-62" stroke="#fff" stroke-width="5" opacity=".6"/>
      <g fill="#fff6c9"><circle cx="138" cy="72" r="5"/><circle cx="138" cy="108" r="5"/><circle cx="138" cy="144" r="5"/><circle cx="226" cy="72" r="5"/><circle cx="226" cy="108" r="5"/><circle cx="226" cy="144" r="5"/></g>`) +
    obj("costume", `<path d="M314 44v14" stroke="#ddd" stroke-width="3"/><path d="M296 60q18 14 36 0l18 18-10 36-10-10 14 92h-60l14-92-10 10-10-36z" fill="#d42f45"/>
      <g fill="#ffd1d7"><circle cx="306" cy="92" r="3"/><circle cx="322" cy="100" r="3"/><circle cx="310" cy="120" r="3"/><circle cx="326" cy="134" r="3"/><circle cx="304" cy="150" r="3"/><circle cx="320" cy="168" r="3"/><circle cx="300" cy="180" r="3"/><circle cx="288" cy="86" r="3"/></g><path d="M338 82l8 8M334 92l8 8" stroke="#7d1524" stroke-width="3"/>`) +
    obj("lettre", `<rect x="16" y="196" width="80" height="50" fill="#a06a43"/><rect x="10" y="188" width="92" height="11" rx="2" fill="#c98d4e"/>
      <path d="M30 186l10-46 46 9-8 38z" fill="#fff6df"/><path d="M46 152l31 6M44 161l31 6M42 170l20 4" stroke="#6b7086" stroke-width="3"/><path d="M84 184l14-32" stroke="#3e7cb1" stroke-width="5" stroke-linecap="round"/>`),

  scene: `<rect width="360" height="300" fill="#2b1f3d"/><rect y="196" width="360" height="104" fill="#a06a43"/><path d="M0 222h360M0 252h360M0 280h360" stroke="#8a5a3c" stroke-width="3"/>
     <path d="M250 60L110 246h170z" fill="#ffe9a3" opacity=".22"/><ellipse cx="190" cy="246" rx="88" ry="20" fill="#ffe9a3" opacity=".4"/>
     <path d="M0 0h70q-4 100-34 200H0zM360 0h-52q4 100 24 200h28z" fill="#b3263a"/><path d="M18 0q0 110-10 200M44 0q-2 110-20 200M344 0q0 110 8 200" stroke="#8c1a2b" stroke-width="5" fill="none"/>
     <path d="M0 0h360v24q-22 22-45 0-22 22-45 0-22 22-45 0-22 22-45 0-22 22-45 0-22 22-45 0-22 22-45 0-22 22-45 0z" fill="#d42f45"/>` +
    obj("projecteur", `<path d="M262 20v24" stroke="#777" stroke-width="5"/><g transform="rotate(32 262 66)"><rect x="240" y="44" width="44" height="42" rx="7" fill="#4c4f5e"/><path d="M234 86h56l6 14h-68z" fill="#7b8094"/><ellipse cx="262" cy="100" rx="32" ry="6" fill="#fff3c4"/></g>`) +
    obj("pupitre", `<path d="M112 176v66M92 256l20-16 20 16" stroke="#22232b" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M74 178l8-46h62l8 46z" fill="#22232b"/><path d="M86 170l5-34h22v34zM116 136h20l5 34h-25z" fill="#fff6df"/>
      <path d="M92 146h17M91 155h18M120 146h16M120 155h18" stroke="#6b7086" stroke-width="2"/><circle cx="98" cy="160" r="3" fill="#222"/><circle cx="128" cy="160" r="3" fill="#222"/>`) +
    obj("masque", `<path d="M228 224q34-16 68 0 0 48-34 54-34-6-34-54z" fill="#fff6df"/><path d="M238 238q8-8 16 0M270 238q8-8 16 0" stroke="#222" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M244 254q18 18 36 0z" fill="#c8313b"/>`),

  hall: floor("#c9a05c", "#8c3040") +
    `<path d="M112 300l28-95h84l28 95z" fill="#b3263a"/><rect x="138" y="46" width="88" height="159" rx="4" fill="#6f4429"/><path d="M182 46v159" stroke="#4a2f22" stroke-width="4"/>
     <rect x="148" y="58" width="26" height="82" rx="3" fill="#1c2f5c"/><rect x="190" y="58" width="26" height="82" rx="3" fill="#1c2f5c"/><g stroke="#8fb9d9" stroke-width="2"><path d="M154 70l-3 10M166 82l-3 10M158 108l-3 10M196 66l-3 10M208 88l-3 10M200 114l-3 10"/></g><circle cx="175" cy="160" r="4" fill="#f2b84b"/><circle cx="189" cy="160" r="4" fill="#f2b84b"/>
     <rect x="250" y="40" width="70" height="88" fill="#2b1f3d" stroke="#f2b84b" stroke-width="5"/><circle cx="285" cy="76" r="17" fill="#fff6df"/><path d="M278 80q7 8 14 0" stroke="#222" stroke-width="3" fill="none"/><path d="M264 110h42" stroke="#f2b84b" stroke-width="5"/>
     <rect x="236" y="188" width="116" height="66" fill="#6f4429"/><rect x="228" y="178" width="130" height="13" rx="3" fill="#a06a43"/>` +
    obj("carnet", `<g transform="rotate(-6 296 158)"><rect x="268" y="136" width="58" height="42" rx="3" fill="#3e7cb1"/><rect x="273" y="140" width="48" height="34" fill="#fff6df"/><path d="M279 149h36M279 157h36M279 165h22" stroke="#6b7086" stroke-width="2.5"/></g><path d="M328 176l16-34" stroke="#c8313b" stroke-width="5" stroke-linecap="round"/>`) +
    obj("billet", `<g transform="rotate(-14 176 254)"><path d="M136 236h80v12a6 6 0 0 0 0 12v12h-80v-12a6 6 0 0 0 0-12z" fill="#ffe08a"/><path d="M194 238v32" stroke="#c98d4e" stroke-width="2" stroke-dasharray="4 4"/><path d="M148 249h34M148 259h24" stroke="#8c3040" stroke-width="4"/></g>`) +
    obj("parapluie", `<path d="M32 190h56l-6 62H38z" fill="#4c4f5e"/><path d="M58 104q-26 40-8 92h20q18-52-8-92z" fill="#3e7cb1"/><path d="M60 104q-6 50 0 92" stroke="#2d5c86" stroke-width="4" fill="none"/><path d="M60 104V88q0-12 12-12t10 12" stroke="#c98d4e" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M34 212h52" stroke="#7b8094" stroke-width="4"/><path d="M96 226q8 10 0 15-8-5 0-15z" fill="#8fd0f0"/>`)
};

const SPOTS = {
  "salon-horloge": [58, 130], "salon-vitrine": [186, 170], "salon-vase": [309, 162],
  "bibliotheque-telephone": [298, 180], "bibliotheque-catalogue": [194, 182], "bibliotheque-globe": [66, 226],
  "jardin-empreintes": [166, 232], "jardin-gant": [292, 226], "jardin-chat": [64, 232],
  "cuisine-bougies": [56, 112], "cuisine-gateau": [172, 122], "cuisine-chaussures": [294, 264],
  "bureau-coffre": [292, 166], "bureau-paillette": [168, 264], "bureau-plante": [58, 180],
  "loges-miroir": [182, 108], "loges-costume": [314, 126], "loges-lettre": [60, 168],
  "scene-projecteur": [252, 70], "scene-pupitre": [113, 160], "scene-masque": [262, 250],
  "hall-carnet": [298, 158], "hall-billet": [176, 254], "hall-parapluie": [60, 160]
};

// back = cheveux derrière la tête, front = cheveux et accessoires devant.
function face({ bg, skin, top, back = "", front, mouth = "M52 78q8 6 16 0", brow = "#0007" }) {
  return `<rect width="120" height="120" fill="${bg}"/>${back}<path d="M18 120q4-28 42-28t42 28z" fill="${top}"/>
    <rect x="50" y="80" width="20" height="20" rx="8" fill="${skin}"/><path d="M50 90q10 8 20 0v-4H50z" fill="#0002"/>
    <circle cx="35" cy="62" r="5" fill="${skin}"/><circle cx="85" cy="62" r="5" fill="${skin}"/><ellipse cx="60" cy="60" rx="25" ry="29" fill="${skin}"/>
    <circle cx="50" cy="60" r="3.2" fill="#231a1a"/><circle cx="70" cy="60" r="3.2" fill="#231a1a"/><path d="M44 52q6-4 11 0M65 52q6-4 11 0" stroke="${brow}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M60 62l-3 8h5" stroke="#0004" stroke-width="2" fill="none"/><path d="${mouth}" stroke="#8c3a3a" stroke-width="3" fill="none" stroke-linecap="round"/>${front}`;
}

const PORTRAITS = {
  helene: face({ bg: "#b9c8a8", skin: "#f0c7a5", top: "#2f3a4f", back: '<circle cx="60" cy="24" r="14" fill="#9aa0a8"/>',
    front: '<path d="M34 58q-2-30 26-30t26 30q-6-16-26-18-20 2-26 18z" fill="#aab0b8"/><path d="M46 94l14 12 14-12 4 26H42z" fill="#fff"/><path d="M42 34q18-12 36 0l-3 7q-15-8-30 0z" fill="#fff"/>' }),
  paul: face({ bg: "#a9c4d6", skin: "#8d5a3b", top: "#f4f6f8", mouth: "M52 80h16",
    front: '<path d="M36 50q0-22 24-22t24 22q-8-10-24-10t-24 10z" fill="#1e1a1a"/><g fill="#fff3" stroke="#222" stroke-width="2.5"><circle cx="50" cy="60" r="8"/><circle cx="70" cy="60" r="8"/><path d="M58 60h4"/></g><path d="M44 94q0 18 16 18t16-18" fill="none" stroke="#4c4f5e" stroke-width="4"/><circle cx="60" cy="113" r="5" fill="#7b8094"/>' }),
  ines: face({ bg: "#f0c987", skin: "#e8b48c", top: "#3e9a8a", mouth: "M50 76q10 9 20 0",
    back: '<path d="M28 100q-8-74 32-74t32 74z" fill="#4a2a1c"/>',
    front: '<path d="M34 60q0-34 28-32 26 2 24 32-6-18-20-20-20 2-32 20z" fill="#5b3524"/><circle cx="35" cy="72" r="4" fill="#f2b84b"/><circle cx="85" cy="72" r="4" fill="#f2b84b"/>' }),
  victor: face({ bg: "#c7a3a0", skin: "#eec3a0", top: "#5a2f3a", mouth: "M54 82q6 3 12 0",
    front: '<path d="M35 58q-3-14 4-20 21-16 42 0 7 6 4 20l-5-12H40z" fill="#3a2a22"/><path d="M44 74q8-8 16-1 8-7 16 1-8 5-16 1-8 4-16-1z" fill="#3a2a22"/><circle cx="70" cy="60" r="9" fill="#fff4" stroke="#f2b84b" stroke-width="2.5"/><path d="M79 63q6 16 0 30" stroke="#f2b84b" stroke-width="1.5" fill="none"/><path d="M60 98l-11-6v13zM60 98l11-6v13z" fill="#f2b84b"/>' }),
  camille: face({ bg: "#b7a9d6", skin: "#f2cfb3", top: "#22232b", mouth: "M53 78h14",
    back: '<path d="M30 78q-6-52 30-52t30 52z" fill="#c8553d"/>',
    front: '<path d="M34 54q2-28 26-28t26 28q-26-10-52 0z" fill="#dd6b50"/><g fill="none" stroke="#22232b" stroke-width="3"><rect x="41" y="54" width="17" height="13" rx="4"/><rect x="62" y="54" width="17" height="13" rx="4"/></g><path d="M44 92q16 14 32 0l2 9q-18 12-36 0z" fill="#f2b84b"/>' }),
  hugo: face({ bg: "#a8cdb5", skin: "#c98e62", top: "#4f7a6b",
    front: '<path d="M35 64q0 28 25 28t25-28q-4 14-14 12-11-5-22 0-10 2-14-12z" fill="#2e1f18"/><path d="M53 80q7 5 14 0" stroke="#e8a0a0" stroke-width="3" fill="none"/><path d="M34 50q2-24 26-24t26 24z" fill="#3e7cb1"/><path d="M28 50h42v6H28z" fill="#2d5c86"/><path d="M86 62v12q0 8-10 9" stroke="#22232b" stroke-width="4" fill="none"/><rect x="81" y="54" width="10" height="16" rx="4" fill="#22232b"/>' }),
  lea: face({ bg: "#f3b8bf", skin: "#f5d3ba", top: "#d42f45", mouth: "M50 76q10 10 20 0",
    back: '<path d="M26 98q-10-72 34-72t34 72q-10 6-16-6H42q-6 12-16 6z" fill="#e8b84b"/>',
    front: '<path d="M34 58q0-32 30-30 24 2 22 30-10-4-16-18-12 16-36 18z" fill="#f2c95c"/><g fill="#ffd1d7"><circle cx="34" cy="108" r="2.5"/><circle cx="48" cy="112" r="2.5"/><circle cx="62" cy="108" r="2.5"/><circle cx="76" cy="113" r="2.5"/><circle cx="88" cy="108" r="2.5"/></g>' }),
  marc: face({ bg: "#c9c2a0", skin: "#e3b38f", top: "#6b5b4a", mouth: "M53 80q7-5 14 0",
    front: '<path d="M35 56q-2-10 1-16l6 10zM85 56q2-10-1-16l-6 10z" fill="#8a8a8a"/><path d="M26 38h68q-6 8-34 8t-34-8z" fill="#4a4038"/><path d="M38 38q0-22 22-22t22 22z" fill="#5b5046"/><path d="M38 32h44v6H38z" fill="#a83f3f"/><path d="M44 92l16 12 16-12 6 8-22 16-22-16z" fill="#a83f3f"/>' })
};

function sceneSvg(id) {
  return `<svg viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${SCENES[id] || ""}</svg>`;
}
function portraitSvg(id) {
  return `<svg viewBox="0 0 120 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${PORTRAITS[id] || ""}</svg>`;
}
