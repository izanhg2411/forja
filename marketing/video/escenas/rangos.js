// Vídeo 2: «Tipos de gente en el gym según su rango»
// Guion: guiones/rangos.json. Cada escena de rango lleva la tarjeta con la insignia arriba
// y un chiste visual debajo; los remates se sincronizan con la voz con cs(n).

// fondo de gimnasio (pared, espejos, mancuernas y suelo de goma)
function gym(dark = 0) {
  return `<svg class="abs" width="1080" height="1920" viewBox="0 0 1080 1920">
    <rect width="1080" height="1180" fill="#e6eaf0"/>
    <rect x="70" y="560" width="450" height="420" rx="10" fill="#cfe1ee" stroke="#b9c3cf" stroke-width="10"/>
    <rect x="560" y="560" width="450" height="420" rx="10" fill="#cfe1ee" stroke="#b9c3cf" stroke-width="10"/>
    <path d="M130 960 L330 580 L380 580 L180 960Z M640 960 L820 580 L850 580 L670 960Z" fill="#fff" opacity=".45"/>
    <rect y="985" width="1080" height="34" fill="#ff8a3d"/>
    <rect y="1019" width="1080" height="161" fill="#d3d9e1"/>
    <rect x="40" y="1100" width="1000" height="16" rx="8" fill="#555b66"/>
    ${Array.from({ length: 9 }, (_, i) => `<g transform="translate(${100 + i * 110} 1082)"><rect x="-26" y="-6" width="52" height="12" rx="4" fill="#3a3f48"/><rect x="-34" y="-17" width="14" height="34" rx="5" fill="#2a2e35"/><rect x="20" y="-17" width="14" height="34" rx="5" fill="#2a2e35"/></g>`).join('')}
    <rect y="1180" width="1080" height="740" fill="#3b3f47"/>
    ${Array.from({ length: 6 }, (_, i) => `<rect x="${i * 216}" y="1180" width="4" height="740" fill="#454a53"/>`).join('')}
    ${Array.from({ length: 8 }, (_, i) => `<rect x="0" y="${1180 + i * 100}" width="1080" height="4" fill="#454a53"/>`).join('')}
    <rect width="1080" height="1920" fill="#000" opacity="${dark}"/>
  </svg>`;
}

// tarjeta de arriba: insignia, nombre del rango y la barra de los 7 rangos
function rankCard(i, t) {
  const [label, color] = RANKS[i];
  return `<div class="abs" style="left:250px;right:250px;top:100px;height:410px;background:#15161a;border-radius:44px;box-shadow:0 14px 0 rgba(0,0,0,.18);text-align:center;transform:scale(${pop(t, .3)})">
    <div style="margin-top:24px;transform:scale(${pop(t - .1)})">${badge(color, label, 200)}</div>
    <div class="h" style="font-size:80px;color:${color};line-height:1;margin-top:2px">${label.toUpperCase()}</div>
    <div style="display:flex;gap:8px;margin:22px 50px 0">${RANKS.map(([, c], k) => `<div style="flex:1;height:16px;border-radius:8px;background:${k <= i ? c : '#2a2d35'}"></div>`).join('')}</div>
  </div>`;
}

const svg = (inner, style = '') => `<svg class="abs" width="1080" height="1920" style="${style}">${inner}</svg>`;
const qmark = (x, y, size, t, rot = 0) => `<div class="abs h" style="left:${x}px;top:${y}px;font-size:${size}px;color:#e5484d;transform:rotate(${rot}deg) scale(${pop(t)})">?</div>`;
const tag = (x, y, text, t, color = '#ffd23f') => `<div class="abs h" style="left:${x}px;top:${y}px;font-size:46px;background:#15161a;color:${color};padding:10px 24px;border-radius:18px;transform:scale(${pop(t)});transform-origin:center">${text}</div>`;

// figura del cuerpo (de frente) coloreada por rangos, para el cierre
function bodyFigure(t, start) {
  const parts = [
    ['Hombro', 4, '<circle cx="58" cy="92" r="20"/><circle cx="142" cy="92" r="20"/>'],
    ['Pecho', 3, '<rect x="64" y="84" width="34" height="44" rx="12"/><rect x="102" y="84" width="34" height="44" rx="12"/>'],
    ['Bíceps', 5, '<rect x="32" y="108" width="24" height="56" rx="12"/><rect x="144" y="108" width="24" height="56" rx="12"/>'],
    ['Antebrazo', 2, '<rect x="26" y="168" width="22" height="58" rx="11"/><rect x="152" y="168" width="22" height="58" rx="11"/>'],
    ['Core', 2, '<rect x="72" y="134" width="56" height="70" rx="14"/>'],
    ['Cuádriceps', 1, '<rect x="66" y="212" width="30" height="78" rx="14"/><rect x="104" y="212" width="30" height="78" rx="14"/>'],
    ['Gemelo', 0, '<rect x="68" y="298" width="24" height="56" rx="12"/><rect x="108" y="298" width="24" height="56" rx="12"/>'],
  ];
  return `<svg width="330" height="594" viewBox="0 0 200 360">
    <circle cx="100" cy="44" r="28" fill="#2a2d35"/>
    ${parts.map(([, r], k) => `<g fill="${t > start + k * .18 ? RANKS[r][1] : '#2a2d35'}">${parts[k][2]}</g>`).join('')}
  </svg>`;
}

window.SCENES_DEF = [
  { id: 'hook', d: 3.6, draw: (t) => {
      const c1 = cs(1, 2);
      return `${gym()}
      <div class="titlebox" style="transform:scale(${pop(t)})">HAY 7 TIPOS DE GENTE<span class="y">EN EL GYM</span></div>
      <div class="abs" style="left:40px;right:40px;top:560px;display:flex;justify-content:space-between">${RANKS.map(([l, c], k) => `<div style="transform:scale(${pop(t - c1 - k * .12, .3)})">${badge(c, l, 138)}</div>`).join('')}</div>
      ${svg(`${person({ x: 230, y: 1290, s: 1.05, shirt: '#3fa36a', hair: '#6b3e26', hairStyle: 'long', mood: 'happy' })}
        ${person({ x: 540, y: 1290, s: 1.05, shirt: '#e5484d', mood: 'wow', look: t > c1 ? 0 : -6 })}
        ${person({ x: 850, y: 1290, s: 1.05, shirt: '#7b5cd6', hair: '#d9a441', hairStyle: 'bun', mood: 'neutral', blink: t > 1.4 && t < 1.55 })}`)}
      ${caption('En el gym hay *siete* *tipos* de personas…', t, .2, 2)}`; } },

  { id: 'hierro', d: 4.6, draw: (t) => {
      const c1 = cs(1, 1), c2 = cs(2, 3), flipped = t > c2 + .9, s = 1.12, seat = 1050;
      const machine = `<rect x="740" y="660" width="150" height="560" rx="16" fill="#2a2e35"/>
        ${Array.from({ length: 8 }, (_, i) => `<rect x="764" y="${880 + i * 40}" width="102" height="32" rx="6" fill="#8a919c"/>`).join('')}
        <rect x="806" y="690" width="18" height="190" fill="#c3c8cf"/>
        <rect x="300" y="760" width="60" height="300" rx="22" fill="#e5484d"/>
        <rect x="300" y="${seat}" width="400" height="56" rx="20" fill="#e5484d"/>
        <rect x="480" y="${seat + 56}" width="40" height="124" fill="#555b66"/><rect x="380" y="1170" width="240" height="20" rx="10" fill="#555b66"/>
        <path d="M700 1078 H740" stroke="#555b66" stroke-width="18"/>`;
      return `${gym()}${rankCard(0, t)}
      ${svg(machine)}
      ${flipped
        ? svg(`<g transform="translate(500 ${seat}) rotate(180)">${person({ x: 0, y: 386 * s, s, shirt: '#8a919c', mood: 'happy' })}</g>`, `transform:scale(${.8 + .2 * pop(t - c2 - .9)});transform-origin:500px 1050px`)
        : svg(person({ x: 520, y: 1270, s, shirt: '#8a919c', mood: t > c1 ? 'wow' : 'neutral', look: 10 }))}
      ${t > c1 + .3 && !flipped ? `<div class="bubble" style="left:110px;top:560px;width:560px;font-size:50px;transform:scale(${pop(t - c1 - .3)});transform-origin:60% 100%">¿Y esta máquina para qué es?</div>` : ''}
      ${flipped ? qmark(150, 640, 150, t - c2 - 1.1, -12) + qmark(880, 560, 110, t - c2 - 1.25, 14) : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'bronce', d: 4.2, draw: (t) => {
      const c1 = cs(1, 1), c2 = cs(2, 2.2), p = clamp((t - c2) / 1.6);
      const secs = Math.min(30, Math.floor(p * 30));
      return `${gym()}${rankCard(1, t)}
      ${svg(person({ x: 290, y: 1270, s: 1.25, shirt: '#c27c44', hair: '#3b2a20', mood: t > c2 + 1.4 ? 'happy' : 'neutral', look: 12 }))}
      ${t > c1 - .1 ? `<div class="abs" style="left:0;top:0;transform:scale(${pop(t - c1 + .1)});transform-origin:760px 900px">${phone(`<div class="abs" style="inset:70px 22px 22px;background:#0e0f11;border-radius:30px;color:#fff;text-align:center;padding-top:40px">
          <div class="h" style="font-size:44px;line-height:1.1">LA RUTINA<br><span style="color:#ffd23f">DEFINITIVA</span></div>
          <div style="margin:44px auto 0;width:150px;height:150px;border-radius:50%;background:#e5484d;display:grid;place-items:center"><svg width="70" height="70" viewBox="0 0 10 10"><path d="M2 1 L9 5 L2 9Z" fill="#fff"/></svg></div>
          <div style="margin:48px 36px 0;height:16px;border-radius:8px;background:#2a2d35;overflow:hidden"><div style="height:100%;width:${p * 100}%;background:#e5484d"></div></div>
          <div class="h" style="font-size:60px;margin-top:22px;color:${secs >= 30 ? '#ffd23f' : '#fff'}">0:${String(secs).padStart(2, '0')}</div>
        </div>`, { x: 560, y: 570, w: 420, h: 680 })}</div>` : ''}
      ${t > c2 + 1.4 ? tag(110, 600, 'RUTINA: COPIADA ✓', t - c2 - 1.4, '#5fe3cf') : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'plata', d: 4.2, draw: (t) => {
      const c1 = cs(1, 1), c2 = cs(2, 2.2), leave = clamp((t - c2 - .3) / 1.4);
      const jar = `<g transform="translate(330 1040)"><rect x="0" y="0" width="120" height="150" rx="18" fill="#fff" stroke="#15161a" stroke-width="6"/><rect x="10" y="-26" width="100" height="34" rx="10" fill="#c9d1dc" stroke="#15161a" stroke-width="6"/><rect x="0" y="48" width="120" height="56" fill="#ff8a3d"/><text x="60" y="84" text-anchor="middle" font-family="Archivo Black" font-size="19" fill="#15161a">CREATINA</text></g>`;
      return `${gym()}${rankCard(2, t)}
      ${svg(`${person({ x: 270, y: 1270, s: 1.25, shirt: '#c9d1dc', hair: '#2b2b2b', mood: 'happy', wave: t > c2 ? clamp((t - c2) / 1.5) : 0 })}${jar}
        ${person({ x: 800 + easeInOut(leave) * 420, y: 1270, s: 1.2, shirt: '#3d7be0', hair: '#6b3e26', hairStyle: 'long', mood: t > c2 ? 'sad' : 'neutral', look: t > c2 ? 12 : -8 })}`)}
      ${t > c1 + .1 ? `<div class="bubble" style="left:60px;top:560px;width:560px;font-size:48px;transform:scale(${pop(t - c1 - .1)});transform-origin:30% 100%">${t > c2 ? '…y además, la creatina…' : '¿Sabías que la creatina…?'}</div>` : ''}
      ${t > c2 + .5 ? `<div class="abs" style="left:690px;top:780px;font-family:'DM Sans';font-weight:800;font-size:44px;color:#5b6b8c;opacity:${clamp((t - c2 - .5) * 3)}">*huye*</div>` : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'oro', d: 4.8, draw: (t) => {
      const c1 = cs(1, 1), c3 = cs(3, 3.5), s = 1.4, X = 540, Y = 1270;
      // brazo derecho levantado (curl) con su strap y la mancuerna de 2 kg, en coordenadas del brazo
      const arm = `translate(62 -196) rotate(${-140 + Math.sin(t * 5) * 6})`;
      const gear = `<g transform="translate(${X} ${Y}) scale(${s})">
        <rect x="-74" y="-104" width="148" height="30" rx="8" fill="#7a4a2a"/><rect x="-14" y="-102" width="28" height="26" rx="4" fill="none" stroke="#f5c542" stroke-width="5"/>
        <rect x="-50" y="-66" width="46" height="30" rx="8" fill="#15161a"/><rect x="4" y="-66" width="46" height="30" rx="8" fill="#15161a"/>
        <g transform="${arm}"><rect x="-20" y="88" width="40" height="18" rx="6" fill="#e5484d"/>
          <g transform="translate(0 132)"><rect x="-14" y="-2.5" width="28" height="5" fill="#555b66"/><rect x="-17" y="-7" width="6" height="14" rx="2" fill="#2a2e35"/><rect x="11" y="-7" width="6" height="14" rx="2" fill="#2a2e35"/></g></g>
      </g>`;
      const db = [X + 143 * s, Y - 292 * s], wrist = [X + 126 * s, Y - 273 * s];
      const line = (x1, y1, x2, y2, at) => t > at ? `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#15161a" stroke-width="6" stroke-dasharray="8 10" opacity="${clamp((t - at) * 4)}"/>` : '';
      return `${gym()}${rankCard(3, t)}
      ${svg(`${person({ x: X, y: Y, s, shirt: '#f5c542', pants: '#2f3542', mood: t > c3 ? 'happy' : 'neutral', wave: .5 })}${gear}
        ${line(860, 700, wrist[0], wrist[1], c1 + .05)}${line(250, 830, 440, 1130, c1 + .6)}${line(250, 970, 500, 1190, c1 + 1.2)}`)}
      ${t > c1 + .05 ? tag(780, 640, 'STRAPS', t - c1 - .05) : ''}
      ${t > c1 + .6 ? tag(40, 760, 'CINTURÓN', t - c1 - .6) : ''}
      ${t > c1 + 1.2 ? tag(40, 900, 'RODILLERAS', t - c1 - 1.2) : ''}
      ${t > c3 ? svg(`<circle cx="${db[0]}" cy="${db[1]}" r="62" fill="none" stroke="#e5484d" stroke-width="9" stroke-dasharray="380" stroke-dashoffset="${380 * (1 - easeOut((t - c3) / .4))}"/>`) + `<div class="abs h" style="left:800px;top:930px;font-size:76px;color:#fff;background:#e5484d;padding:4px 22px;border-radius:16px;transform:rotate(-6deg) scale(${pop(t - c3 - .2)})">2 KG</div>` : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'platino', d: 4.4, draw: (t) => {
      const c1 = cs(1, 1), c2 = cs(2, 2.2);
      const lines = [['Banca 80 × 8 ✓', c1 + .5], ['Descanso: 2:30', c1 + 1], ['Agua: 3 sorbos', c2 + .4], ['Plátano: ½', c2 + 1], ['Respiraciones: 14', c2 + 1.5]];
      return `${gym()}${rankCard(4, t)}
      ${svg(person({ x: 260, y: 1270, s: 1.25, shirt: '#5fe3cf', hair: '#2b2b2b', hairStyle: 'bun', mood: 'happy', look: 10 }))}
      ${t > c1 - .1 ? `<div class="abs" style="left:450px;top:590px;width:560px;height:640px;background:#fffbe9;border-radius:24px;border:6px solid #15161a;box-shadow:0 14px 0 rgba(0,0,0,.2);transform:rotate(3deg) scale(${pop(t - c1 + .1)});padding:34px 38px;box-sizing:border-box;font-family:'Comic Relief','DM Sans';color:#333;background-image:repeating-linear-gradient(transparent 0 78px,#cfe1ee 78px 82px)">
        <div class="h" style="font-size:44px;color:#15161a;margin-bottom:18px">LUNES · PECHO</div>
        ${lines.map(([l, at]) => `<div style="font-size:44px;height:80px;line-height:80px;opacity:${clamp((t - at) * 5)};transform:translateX(${(1 - easeOut((t - at) * 3)) * -30}px)">${l}</div>`).join('')}
      </div>` : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'diamante', d: 4.6, draw: (t) => {
      const c1 = cs(1, 1), c2 = cs(2, 2.6), glare = t > c2 + 1.2;
      const nod = t > c1 + .8 && t < c1 + 1.7 ? Math.sin((t - c1 - .8) * Math.PI * 4.4) * 14 : 0;
      const bs = glare ? lerp(1.22, .82, easeOut((t - c2 - 1.2) / .6)) : 1.22;
      const ex = 760, ey = 1270 + nod - 308 * 1.35;
      return `${gym()}${rankCard(5, t)}
      ${svg(`${person({ x: 300, y: 1270, s: bs, shirt: '#3fa36a', hair: '#6b3e26', mood: glare ? 'sad' : t > c2 ? 'wow' : 'happy', look: 10 })}
        ${person({ x: ex, y: 1270 + nod, s: 1.35, shirt: '#7aa7ff', hair: '#15161a', mood: 'serious', look: -10 })}
        ${glare ? `<path d="M${ex - 46} ${ey} L${360} ${1270 - 300 * bs}" stroke="#e5484d" stroke-width="10" stroke-linecap="round" opacity=".85"/><path d="M${ex + 2} ${ey} L${400} ${1270 - 290 * bs}" stroke="#e5484d" stroke-width="10" stroke-linecap="round" opacity=".85"/>` : ''}`)}
      ${t > c1 - .2 && t < c2 + 1.2 ? `<div class="bubble" style="left:60px;top:570px;width:470px;font-size:46px;transform:scale(${pop(t - c1 + .2)});transform-origin:30% 100%">¿Qué tal? ¿Mucho volumen?</div>` : ''}
      ${t > c1 + .8 && t < c2 + 1.2 ? `<div class="bubble" style="left:640px;top:610px;width:240px;font-size:60px;transform:scale(${pop(t - c1 - .8)})">…</div>` : ''}
      ${glare ? `<div class="bubble" style="left:60px;top:620px;width:470px;font-size:44px;transform:scale(${pop(t - c2 - 1.4)});transform-origin:30% 100%">¿Lo… estoy haciendo mal?</div>` : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'elite', d: 5.2, draw: (t) => {
      const c1 = cs(1, 1), c2 = cs(2, 3.6), here = t > c2 + .75, a = t * 5;
      return `${gym(.8)}
      <div class="abs" style="inset:0;background:radial-gradient(ellipse 380px 900px at 540px 1000px,rgba(255,93,143,${here ? .28 : .1}),transparent 70%)"></div>
      ${rankCard(6, t)}
      ${!here && t > c1 ? `<div class="abs" style="left:390px;top:700px;transform:scale(${pop(t - c1)})"><svg width="300" height="300" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="#f3f1ec" stroke="#15161a" stroke-width="6"/><path d="M50 50 L${50 + Math.sin(a) * 30} ${50 - Math.cos(a) * 30}" stroke="#15161a" stroke-width="6" stroke-linecap="round"/><path d="M50 50 L${50 + Math.sin(a / 12) * 20} ${50 - Math.cos(a / 12) * 20}" stroke="#e5484d" stroke-width="7" stroke-linecap="round"/></svg></div>${qmark(250, 720, 120, t - c1 - .4, -12)}${qmark(730, 780, 100, t - c1 - .6, 12)}` : ''}
      ${here ? svg(person({ x: 540, y: 1290, s: 1.5, mood: 'serious' }), `filter:brightness(0) drop-shadow(0 0 ${18 + Math.sin(t * 6) * 6}px #ff5d8f) drop-shadow(0 0 40px #ff5d8f);transform:scale(${.7 + .3 * pop(t - c2 - .75, .25)});transform-origin:540px 1290px`) : ''}
      ${here ? svg(`<circle cx="508" cy="828" r="9" fill="#fff"/><circle cx="572" cy="828" r="9" fill="#fff"/>`, `opacity:${clamp((t - c2 - 1.3) * 4)}`) : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'cta', d: 5.0, draw: (t) => {
      const c1 = cs(1, 1.4), c2 = cs(2, 2.8);
      const legend = [['Bíceps', 5], ['Pecho', 3], ['Core', 2], ['Gemelo', 0]];
      return `<div class="abs" style="inset:0;background:#15161a"></div>
      <div class="abs h" style="left:60px;right:60px;top:130px;text-align:center;font-size:90px;line-height:1.05;color:#f3f1ec;transform:scale(${pop(t)})">¿Y TÚ<br><span style="color:#ffd23f">CUÁL ERES?</span></div>
      ${phone(`<div class="abs" style="inset:80px 30px 30px;text-align:center;color:#f3f1ec">
          <div class="h" style="font-size:40px">TUS RANGOS</div>
          <div style="display:flex;align-items:center;justify-content:center;gap:10px;margin-top:10px">
            <div>${bodyFigure(t, c1)}</div>
            <div style="text-align:left">${legend.map(([m, r], k) => `<div style="font-size:30px;font-weight:800;margin:16px 0;opacity:${clamp((t - c1 - .4 - k * .2) * 4)}">${m}<br><span style="color:${RANKS[r][1]}">${RANKS[r][0]}</span></div>`).join('')}</div>
          </div></div>`, { x: 150, y: 400, w: 780, h: 840 })}
      ${t > c2 ? `<div class="abs" style="left:0;right:0;top:1570px;text-align:center;transform:scale(${pop(t - c2)})"><span style="display:inline-block;background:#15161a;color:#5fe3cf;border:6px solid #5fe3cf;font-family:'Archivo Black';font-size:64px;border-radius:24px;padding:14px 46px">Comenta ↓</span></div>` : ''}
      <div class="abs" style="left:0;right:0;top:1740px;text-align:center;opacity:${clamp((t - c1) * 3)}"><span style="display:inline-flex;align-items:center;gap:18px;background:#22242a;border-radius:999px;padding:16px 36px;color:#f3f1ec;font-family:'Archivo Black';font-size:48px">${logo(64)} GYM<span style="color:#ff8a3d">RISE</span></span></div>
      ${caption('', t, 0, 1)}`; } },
];
