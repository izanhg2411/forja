// Vídeo 6: «Cuando dices que no saltas pierna…»
// Sketch en el salón: Dani (brazos enormes, piernas de alambre) y Laura. Guion: guiones/piernas.json.

const svg = (inner, style = '') => `<svg class="abs" width="1080" height="1920" style="${style}">${inner}</svg>`;
const DANI = { x: 320, y: 1250, s: 1.25, shirt: '#e5484d', hair: '#2b2b2b', armW: 1.9, legW: .3 };
const LAURA = { x: 770, y: 1250, s: 1.25, shirt: '#3fa36a', hair: '#6b3e26', hairStyle: 'long' };
const bub = (text, x, y, w, t, origin = '50% 100%', size = 50) => `<div class="bubble" style="left:${x}px;top:${y}px;width:${w}px;font-size:${size}px;transform:scale(${pop(t)});transform-origin:${origin}">${text}</div>`;
const sweat = (x, y, t) => [0, 1].map((k) => { const p = (t * 1.2 + k * .5) % 1; return `<path d="M${x + k * 40} ${y + p * 60} q 10 18 0 26 q -10 -8 0 -26Z" fill="#7cc4f0" opacity="${1 - p}"/>`; }).join('');

// figura del cuerpo de Dani coloreada por rangos (de frente)
function daniFigure(t, legsAt) {
  const R = Object.fromEntries(RANKS.map(([l, c]) => [l, c]));
  const legs = t > legsAt ? (Math.floor((t - legsAt) * 4) % 2 ? '#e5484d' : R.Hierro) : '#2a2d35';
  return `<svg width="360" height="648" viewBox="0 0 200 360">
    <circle cx="100" cy="44" r="28" fill="#2a2d35"/>
    <g fill="${R.Oro}"><circle cx="52" cy="92" r="24"/><circle cx="148" cy="92" r="24"/></g>
    <g fill="${R.Platino}"><rect x="64" y="84" width="34" height="44" rx="12"/><rect x="102" y="84" width="34" height="44" rx="12"/></g>
    <g fill="${R.Diamante}"><rect x="20" y="108" width="36" height="60" rx="18"/><rect x="144" y="108" width="36" height="60" rx="18"/></g>
    <g fill="${R.Oro}"><rect x="18" y="172" width="30" height="58" rx="14"/><rect x="152" y="172" width="30" height="58" rx="14"/></g>
    <g fill="${R.Plata}"><rect x="72" y="134" width="56" height="70" rx="14"/></g>
    <g fill="${legs}"><rect x="80" y="212" width="16" height="78" rx="8"/><rect x="104" y="212" width="16" height="78" rx="8"/><rect x="82" y="298" width="12" height="56" rx="6"/><rect x="106" y="298" width="12" height="56" rx="6"/></g>
  </svg>`;
}

window.SCENES_DEF = [
  { id: 'hook', d: 4.0, draw: (t) => `${room()}
      <div class="titlebox" style="transform:scale(${pop(t)})">CUANDO DICES QUE<span class="y">NUNCA TE SALTAS</span>LA PIERNA</div>
      ${svg(`${person({ ...DANI, mood: 'happy', wave: clamp((t - .6) / 1.6) })}${person({ ...LAURA, mood: 'neutral', look: -8, blink: t > 2.2 && t < 2.35 })}`)}
      ${caption('', t, 0, 1)}` },

  { id: 'claim', d: 4.0, draw: (t) => {
      const c1 = cs(1, 2.4);
      return `${room()}
      ${svg(`${person({ ...DANI, mood: 'happy', wave: t > c1 ? clamp((t - c1) / 1.2) : 0 })}${person({ ...LAURA, mood: 'neutral', look: -8 })}`)}
      ${bub(t > c1 ? 'Yo entreno pierna <b>TODAS</b> las semanas. <b style="color:#e5484d">TODAS.</b>' : 'Yo entreno pierna <b>TODAS</b> las semanas.', 50, 440, 560, t - .15, '30% 100%')}
      ${t > c1 + .3 ? `<div class="abs h" style="left:20px;top:1080px;font-size:40px;color:#fff;background:#15161a;padding:8px 18px;border-radius:14px;transform:rotate(-6deg) scale(${pop(t - c1 - .3)})">estas piernas ↘</div>` : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'doubt', d: 3.4, draw: (t) => {
      const c1 = cs(1, 1.2);
      const ph = t > c1 + .3 ? `<g transform="translate(${LAURA.x - 120} ${970 - easeOut((t - c1 - .3) / .4) * 40}) rotate(-8)"><rect width="110" height="190" rx="20" fill="#15161a" stroke="#2c2e35" stroke-width="8"/><rect x="14" y="24" width="82" height="142" rx="8" fill="#ff8a3d"/></g>` : '';
      return `${room()}
      ${svg(`${person({ ...DANI, mood: t > c1 ? 'wow' : 'happy', look: 8 })}${person({ ...LAURA, mood: 'serious', look: -8 })}${ph}`)}
      ${bub(t > c1 ? 'Ah, ¿sí? Vamos a <b>mirarlo.</b>' : 'Ah, ¿sí?', 470, 480, 440, t - .1, '60% 100%')}
      ${caption('', t, 0, 1)}`; } },

  { id: 'data', d: 5.4, draw: (t) => {
      const c = [cs(0, .2), cs(1, 1.4), cs(2, 2.6), cs(3, 3.6)];
      const rows = [['Pecho', 'Platino'], ['Bíceps', 'Diamante'], ['Cuádriceps', c[3] < t ? 'Hierro' : '…']];
      const col = Object.fromEntries(RANKS.map(([l, cc]) => [l, cc]));
      return `<div class="abs" style="inset:0;background:${t > c[3] ? `rgba(229,72,77,${.25 + .15 * Math.sin(t * 12)})` : '#15161a'}"></div>
      <div class="abs" style="inset:0;background:#15161a;opacity:${t > c[3] ? .75 : 1}"></div>
      ${phone(`<div class="abs" style="inset:80px 30px 30px;color:#f3f1ec">
        <div style="display:flex;align-items:center;gap:18px;margin-bottom:6px"><div style="width:70px;height:70px;border-radius:50%;background:#e5484d;display:grid;place-items:center;font-family:'Archivo Black';font-size:34px;color:#15161a">D</div><div class="h" style="font-size:44px">DANI</div></div>
        <div style="display:flex;align-items:center;gap:6px">
          <div>${daniFigure(t, c[3])}</div>
          <div style="flex:1">${rows.map(([m, r], k) => `<div style="margin:22px 0;opacity:${clamp((t - c[k]) * 4)};transform:translateX(${(1 - easeOut((t - c[k]) * 3)) * 40}px)"><div style="font-size:34px;font-weight:800;color:#9aa0aa">${m}</div><div class="h" style="font-size:${k === 2 && t > c[3] ? 66 : 48}px;color:${col[r] || '#f3f1ec'};${k === 2 && t > c[3] ? `transform:scale(${pop(t - c[3])});transform-origin:left` : ''}">${r.toUpperCase()}</div></div>`).join('')}</div>
        </div></div>`, { x: 140, y: 230, w: 800, h: 1040 })}
      ${caption('', t, 0, 1)}`; } },

  { id: 'last', d: 4.4, draw: (t) => {
      const c1 = cs(1, 1.6), n = Math.round(23 * easeOut((t - c1) / 1));
      const days = Array.from({ length: 30 }, (_, i) => i + 1), legDay = 7, today = 30;
      return `<div class="abs" style="inset:0;background:#f7f1e6"></div>
      <div class="abs" style="left:90px;right:90px;top:170px;background:#fff;border:8px solid #15161a;border-radius:36px;overflow:hidden;transform:scale(${pop(t, .3)})">
        <div class="h" style="background:#e5484d;color:#fff;font-size:58px;text-align:center;padding:16px">NOVIEMBRE</div>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:10px;padding:24px">${days.map((d) => {
          const lit = d === legDay, isToday = d === today, gone = d > legDay && d < today && t > c1 + ((d - legDay) / 23);
          return `<div style="height:96px;border-radius:18px;display:grid;place-items:center;font-family:'Archivo Black';font-size:${lit ? 30 : 38}px;background:${lit ? '#ff8a3d' : isToday ? '#15161a' : '#f1ece2'};color:${isToday ? '#fff' : gone ? '#c9c2b4' : '#15161a'};${lit ? `transform:scale(${1 + .08 * Math.sin(t * 6)})` : ''}">${lit ? 'PIERNA' : d}</div>`;
        }).join('')}</div>
      </div>
      ${t > c1 ? `<div class="abs h" style="left:0;right:0;top:1050px;text-align:center;font-size:110px;color:#e5484d;transform:scale(${pop(t - c1)})">HACE ${n} DÍAS</div>` : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'excuse', d: 6.0, draw: (t) => {
      const c1 = cs(1, 2.2), c2 = cs(2, 3.8);
      return `${room()}
      ${svg(`${person({ ...DANI, mood: t > c2 ? 'sad' : 'wow', look: 8 })}${person({ ...LAURA, mood: 'serious', look: -8, blink: t > c2 + .8 && t < c2 + 1.6 })}${sweat(DANI.x + 60, 730, t)}`)}
      ${t < c1 ? bub('Es que… el domingo tenía <b>agujetas</b>', 40, 450, 540, t - .1, '30% 100%') : ''}
      ${t > c1 && t < c2 ? bub('¿De la <b>semana pasada</b>?', 470, 480, 440, t - c1, '60% 100%') : ''}
      ${t > c2 ? bub('…de la <b>de antes</b>.', 60, 480, 460, t - c2, '30% 100%') : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'cta', d: 5.4, draw: (t) => {
      const c1 = cs(1, 3);
      return `<div class="abs" style="inset:0;background:#15161a"></div>
      <div class="abs h" style="left:60px;right:60px;top:130px;text-align:center;font-size:72px;line-height:1.08;color:#f3f1ec;transform:scale(${pop(t)})">TU COACH<br><span style="color:#ffd23f">NO SE CREE TUS EXCUSAS</span></div>
      ${phone(`<div class="abs" style="inset:80px 30px 30px;color:#f3f1ec">
          <div class="h" style="font-size:44px;margin-bottom:24px">🎯 TU COACH</div>
          <div style="background:#1f2127;border:4px solid #ff8a3d;border-radius:28px;padding:28px;transform:scale(${pop(t - .6)})"><div style="font-size:30px;color:#ff8a3d;font-weight:800">MÚSCULO OLVIDADO</div><div style="font-size:42px;font-weight:800;margin-top:8px">Llevas 23 días sin entrenar Cuádriceps</div></div>
          <div style="background:#1f2127;border-radius:28px;padding:28px;margin-top:22px;opacity:${clamp((t - 1.4) * 3)}"><div style="font-size:30px;color:#9aa0aa;font-weight:800">PARA SUBIR A <span style="color:#c27c44">BRONCE</span></div><div style="font-size:42px;font-weight:800;margin-top:8px">Sentadilla 50 kg × 8</div></div>
        </div>`, { x: 190, y: 400, w: 700, h: 860 })}
      ${t > c1 + .5 ? `<div class="abs" style="left:0;right:0;top:1560px;text-align:center;transform:scale(${pop(t - c1 - .5)})"><span style="display:inline-block;background:#15161a;color:#5fe3cf;border:6px solid #5fe3cf;font-family:'Archivo Black';font-size:64px;border-radius:24px;padding:14px 46px">Comenta ↓</span></div>` : ''}
      <div class="abs" style="left:0;right:0;top:1740px;text-align:center;opacity:${clamp((t - c1) * 3)}"><span style="display:inline-flex;align-items:center;gap:18px;background:#22242a;border-radius:999px;padding:16px 36px;color:#f3f1ec;font-family:'Archivo Black';font-size:48px">${logo(64)} GYM<span style="color:#ff8a3d">RISE</span></span></div>
      ${caption('', t, 0, 1)}`; } },
];
