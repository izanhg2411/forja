// Vídeo 4: «Lo que dice tu racha de ti»
// Guion: guiones/racha.json. Cada escena de racha lleva arriba la tarjeta con la llama (más grande
// cuanto más larga es la racha) y debajo el chiste visual; los remates van con cs(n).

const svg = (inner, style = '') => `<svg class="abs" width="1080" height="1920" style="${style}">${inner}</svg>`;
const ORANGE = '#ff8a3d', GOLD = '#ffd23f';

// humo de una llama apagada
function smoke(t) {
  return `<svg width="200" height="260" viewBox="0 0 100 130">${[0, 1, 2].map((k) => {
    const p = (t * .6 + k / 3) % 1;
    return `<path d="M${40 + k * 10} ${120 - p * 90} q 10 -12 0 -24 q -10 -12 0 -24" stroke="#7d8590" stroke-width="6" fill="none" stroke-linecap="round" opacity="${(1 - p) * .9}"/>`;
  }).join('')}<rect x="30" y="112" width="40" height="10" rx="5" fill="#3a3f48"/></svg>`;
}

// tarjeta de arriba: llama + «N DÍAS de racha»
function streakCard(label, size, t, { out = false, gold = false } = {}) {
  const color = out ? '#7d8590' : gold ? GOLD : ORANGE;
  return `<div class="abs" style="left:210px;right:210px;top:90px;height:460px;background:#15161a;border-radius:44px;box-shadow:0 14px 0 rgba(0,0,0,.2);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding-bottom:30px;box-sizing:border-box;transform:scale(${pop(t, .3)})${gold ? `;box-shadow:0 0 ${50 + Math.sin(t * 5) * 12}px rgba(255,210,63,.55)` : ''}">
    <div style="transform:scale(${.5 + .5 * pop(t - .1)});transform-origin:center bottom">${out ? smoke(t) : flame(size, t)}</div>
    <div class="h" style="font-size:96px;line-height:1;color:${color};margin-top:6px">${label}</div>
    <div style="font-size:34px;font-weight:700;color:#9aa0aa">de racha</div>
  </div>`;
}

const chatRow = (name, initial, color, msg, t, hl = false) => `<div style="display:flex;align-items:center;gap:18px;padding:12px 20px;border-radius:22px;margin-bottom:10px;background:${hl ? GOLD : '#1f2127'};color:${hl ? '#15161a' : '#f3f1ec'};opacity:${clamp(t * 4)};transform:translateX(${(1 - easeOut(t * 3)) * 80}px)">
    <div style="width:62px;height:62px;border-radius:50%;background:${color};display:grid;place-items:center;font-family:'Archivo Black';font-size:30px;color:#15161a;flex:none">${initial}</div>
    <div style="flex:1;min-width:0"><div style="font-size:36px;font-weight:800">${name}</div><div style="font-size:30px;opacity:.8">${msg}</div></div>
    <div style="font-size:30px;color:${hl ? '#15161a' : '#5fe3cf'};font-weight:800">✓✓</div></div>`;

const msg = (text, mine, t, top) => `<div class="abs" style="${mine ? 'right' : 'left'}:36px;top:${top}px;max-width:470px;background:${mine ? '#2f7d5b' : '#2a2d35'};color:#fff;font-size:38px;font-weight:700;padding:22px 30px;border-radius:30px;border-${mine ? 'bottom-right' : 'bottom-left'}-radius:8px;transform:scale(${pop(t)});transform-origin:${mine ? 'right' : 'left'} bottom">${text}</div>`;

window.SCENES_DEF = [
  { id: 'hook', d: 3.6, draw: (t) => {
      const n = Math.round(lerp(1, 365, easeInOut((t - .4) / 2.2)));
      return `<div class="abs" style="inset:0;background:radial-gradient(circle at 50% 50%,#2a2d36,#0e0f11 70%)"></div>
      <div class="titlebox" style="transform:scale(${pop(t)})">LO QUE DICE<span class="y">TU RACHA</span>DE TI</div>
      <div class="abs" style="left:0;right:0;top:${560 + (1 - easeOut(t / .6)) * 80}px;text-align:center;opacity:${clamp(t * 3)}">${flame(lerp(200, 340, easeOut((t - .3) / 2.4)), t)}</div>
      <div class="abs h" style="left:0;right:0;top:1020px;text-align:center;font-size:150px;line-height:1;color:${n >= 365 ? GOLD : ORANGE}">${n}</div>
      <div class="abs" style="left:0;right:0;top:1180px;text-align:center;font-size:44px;font-weight:700;color:#9aa0aa">días</div>
      ${caption('', t, 0, 1)}`; } },

  { id: 'r1', d: 4.4, draw: (t) => {
      const c1 = cs(1, 1), c2 = cs(2, 2.4), feb = t > c2 + .3, out = t > c2 + .5;
      const flip = feb ? Math.abs(Math.cos(clamp((t - c2 - .3) / .3) * Math.PI)) : 1;
      return `<div class="abs" style="inset:0;background:#f7f1e6"></div>
      ${streakCard(out ? '0 DÍAS' : '1 DÍA', 90, t, { out })}
      ${t > c1 - .1 ? `<div class="abs" style="left:120px;top:640px;width:400px;text-align:center;transform:scale(${pop(t - c1 + .1)}) rotate(-4deg)">
        <div class="h" style="background:#e5484d;color:#fff;font-size:56px;border-radius:30px 30px 0 0;padding:14px;transform:scaleY(${flip})">${feb && t > c2 + .45 ? 'FEBRERO' : 'ENERO'}</div>
        <div class="h" style="background:#fff;color:#15161a;font-size:200px;line-height:1.15;border:6px solid #15161a;border-top:0;border-radius:0 0 30px 30px">${feb && t > c2 + .45 ? '1' : '2'}</div></div>` : ''}
      ${t > c1 + .5 && !feb ? `<div class="abs h" style="left:150px;top:1080px;font-size:40px;background:#15161a;color:${GOLD};padding:10px 22px;border-radius:16px;transform:scale(${pop(t - c1 - .5)})">PROPÓSITO 2027 ✓</div>` : ''}
      ${svg(person({ x: 790, y: 1300, s: 1.2, shirt: '#3d7be0', mood: out ? 'sad' : 'happy', wave: !out ? clamp((t - .3) / 1.5) : 0 }))}
      ${caption('', t, 0, 1)}`; } },

  { id: 'r7', d: 4.6, draw: (t) => {
      const c1 = cs(1, 1), c2 = cs(2, 3);
      const rows = [['Mamá', 'M', '#ff5d8f', c1 + .2], ['Grupo de clase', 'G', '#7aa7ff', c1 + .6], ['Tu ex', 'T', '#c9d1dc', c1 + 1], ['Tu jefe', 'J', '#5fe3cf', c1 + 1.4]];
      return `${room()}${streakCard('7 DÍAS', 140, t)}
      ${phone(`<div class="abs" style="inset:80px 26px 26px;color:#f3f1ec">
        <div class="h" style="font-size:42px;margin:0 6px 14px">Chats</div>
        ${rows.map(([n, i, c, at]) => t > at ? chatRow(n, i, c, 'Voy al gym 💪', t - at) : '').join('')}
        ${t > c2 + .3 ? chatRow('El del butano', 'B', ORANGE, 'Voy al gym 💪', t - c2 - .3, true) : ''}
      </div>`, { x: 190, y: 590, w: 700, h: 720 })}
      ${caption('', t, 0, 1)}`; } },

  { id: 'r30', d: 4.4, draw: (t) => {
      const c1 = cs(1, 1), c2 = cs(2, 2.4), strike = t > c2;
      const today = [['Sentadilla', '4 × 6-8'], ['Prensa', '3 × 10-12'], ['Femoral', '3 × 10-12']];
      return `<div class="abs" style="inset:0;background:#5fe3cf"></div>${streakCard('30 DÍAS', 180, t)}
      ${svg(person({ x: 250, y: 1300, s: 1.2, shirt: '#15161a', hair: '#6b3e26', hairStyle: 'long', mood: strike ? 'happy' : 'neutral', look: 10 }))}
      ${t > c1 - .1 ? `<div class="bubble" style="left:40px;top:620px;width:420px;font-size:50px;transform:scale(${pop(t - c1 + .1)});transform-origin:30% 100%">${strike ? `<span style="text-decoration:line-through;text-decoration-color:#e5484d;text-decoration-thickness:8px;color:#9aa0aa">¿Hoy toca?</span><br><b>¿Qué toca hoy?</b>` : '¿Hoy toca?'}</div>` : ''}
      ${t > c2 + .6 ? `<div class="abs" style="left:0;top:0;transform:scale(${pop(t - c2 - .6)});transform-origin:760px 960px">${phone(`<div class="abs" style="inset:76px 24px 24px;color:#f3f1ec">
          <div style="font-size:30px;color:#9aa0aa;font-weight:700">HOY TOCA</div>
          <div class="h" style="font-size:62px;color:${ORANGE};margin-bottom:18px">PIERNA</div>
          ${today.map(([e, r], k) => `<div style="background:#1f2127;border-radius:20px;padding:16px 20px;margin-bottom:12px;opacity:${clamp((t - c2 - .9 - k * .2) * 4)}"><div style="font-size:32px;font-weight:800">${e}</div><div style="font-size:28px;color:#9aa0aa">${r}</div></div>`).join('')}
        </div>`, { x: 560, y: 620, w: 420, h: 640 })}</div>` : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'r100', d: 4.8, draw: (t) => {
      const c1 = cs(1, 1), c2 = cs(2, 3);
      return `${room()}${streakCard('100 DÍAS', 220, t)}
      ${phone(`<div class="abs" style="inset:0;background:#0e0f11"></div>
        <div class="abs" style="left:0;right:0;top:70px;padding:16px 30px;display:flex;align-items:center;gap:18px;background:#1f2127;color:#f3f1ec"><div style="width:64px;height:64px;border-radius:50%;background:#7aa7ff;display:grid;place-items:center;font-family:'Archivo Black';font-size:30px;color:#15161a">E</div><div style="font-size:36px;font-weight:800">Edu</div></div>
        ${t > c1 - .2 ? msg('¿Salimos el sábado? 🎉 Va todo el mundo', false, t - c1 + .2, 200) : ''}
        ${t > c1 + 1.2 ? msg('No puedo. Me rompes la racha 🔥', true, t - c1 - 1.2, 370) : ''}
        ${t > c2 - .2 ? msg('¿¿En serio??', false, t - c2 + .2, 520) : ''}
        ${t > c2 + .6 ? msg('Muy en serio 😌', true, t - c2 - .6, 620) : ''}`, { x: 170, y: 590, w: 740, h: 730 })}
      ${caption('', t, 0, 1)}`; } },

  { id: 'r365', d: 5.0, draw: (t) => {
      const c1 = cs(1, 2), c2 = cs(2, 3.2), legs = t > c2 + .3, w = Math.sin(t * 9);
      const days = [['LUN', 'Pecho'], ['MAR', 'Espalda'], ['MIÉ', 'Pierna'], ['JUE', 'Hombro'], ['VIE', 'Brazo']];
      return `<div class="abs" style="inset:0;background:radial-gradient(circle at 50% 62%,#5a4410,#15161a 65%)"></div>
      ${streakCard('365 DÍAS', 230, t, { gold: true })}
      ${!legs && t > c1 - .2 ? `<div class="abs" style="left:0;right:0;top:0;bottom:0;transform:scale(${pop(t - c1 + .2)});transform-origin:540px 1000px">
        <div class="abs" style="left:290px;top:700px;width:500px;height:600px;border-radius:50%;background:radial-gradient(rgba(255,210,63,.55),transparent 70%)"></div>
        ${svg(person({ x: 540, y: 1300, s: 1.3, shirt: GOLD, mood: 'serious' }))}</div>` : ''}
      ${legs ? `<div class="abs" style="left:320px;top:${620 + Math.abs(w) * -14}px;transform:scale(${pop(t - c2 - .3)}) rotate(${w * 3}deg);transform-origin:540px 1000px">
        <div style="width:440px;background:#fffbe9;border:8px solid #15161a;border-radius:30px;padding:26px 30px;box-sizing:border-box;position:relative">
          <div style="position:absolute;left:150px;top:-30px;width:140px;height:50px;border-radius:12px;background:#9aa0aa;border:6px solid #15161a"></div>
          <div style="display:flex;justify-content:center;gap:56px;margin:14px 0 4px"><div style="width:26px;height:26px;border-radius:50%;background:#15161a"></div><div style="width:26px;height:26px;border-radius:50%;background:#15161a"></div></div>
          <svg width="380" height="40" viewBox="0 0 380 40"><path d="M160 8 Q190 34 220 8" stroke="#15161a" stroke-width="7" fill="none" stroke-linecap="round"/></svg>
          ${days.map(([d, m]) => `<div style="display:flex;gap:18px;font-size:38px;margin:6px 0;color:#15161a"><b class="h" style="width:96px;font-size:34px;color:${ORANGE}">${d}</b>${m}</div>`).join('')}
        </div>
        <svg width="440" height="190" viewBox="0 0 440 190">
          <g transform="rotate(${w * 18} 150 0)"><rect x="136" y="-6" width="30" height="150" rx="14" fill="#15161a"/><rect x="118" y="136" width="70" height="30" rx="14" fill="${ORANGE}"/></g>
          <g transform="rotate(${-w * 18} 290 0)"><rect x="276" y="-6" width="30" height="150" rx="14" fill="#15161a"/><rect x="258" y="136" width="70" height="30" rx="14" fill="${ORANGE}"/></g>
        </svg></div>` : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'twist', d: 5.0, draw: (t) => {
      const c1 = cs(1, 3);
      const week = [['L', 1], ['M', 1], ['X', 0], ['J', 1], ['V', 1], ['S', 0], ['D', 0]];
      const streak = 12 + Math.min(4, Math.floor(clamp((t - .4) / 2.2) * 5));
      return `<div class="abs" style="inset:0;background:${ORANGE}"></div>
      <div class="abs h" style="left:60px;right:60px;top:150px;text-align:center;font-size:74px;line-height:1.1;color:#15161a;transform:scale(${pop(t)})">EN GYM<span style="color:#fff">RISE</span><br>DESCANSAR NO<br>ROMPE LA RACHA</div>
      <div class="abs" style="left:60px;right:60px;top:540px;display:flex;gap:14px">${week.map(([d, on], k) => {
        const at = .3 + k * .3;
        return `<div style="flex:1;height:170px;border-radius:24px;background:${on ? '#15161a' : '#fff'};border:6px solid #15161a;display:flex;flex-direction:column;align-items:center;justify-content:center;transform:scale(${pop(t - at)})">
          <div class="h" style="font-size:40px;color:${on ? '#fff' : '#15161a'}">${d}</div>
          <div style="font-size:${on ? 50 : 30}px;font-weight:900;color:${on ? '#5fe3cf' : '#7aa7ff'}">${on ? '✓' : 'Zzz'}</div></div>`;
      }).join('')}</div>
      <div class="abs" style="left:0;right:0;top:780px;text-align:center">${flame(lerp(170, 210, clamp((t - .4) / 2.2)), t)}</div>
      <div class="abs h" style="left:0;right:0;top:1030px;text-align:center;font-size:96px;color:#15161a">${streak} DÍAS</div>
      ${t > c1 + .4 ? `<div class="abs h" style="left:0;right:0;top:880px;text-align:center"><span style="display:inline-block;border:10px solid #15161a;color:#15161a;background:${GOLD};font-size:70px;padding:6px 34px;border-radius:24px;transform:rotate(-8deg) scale(${pop(t - c1 - .4)})">RACHA INTACTA</span></div>` : ''}
      ${caption('', t, 0, 1)}`; } },

  { id: 'cta', d: 5.0, draw: (t) => {
      const c1 = cs(1, 2.4);
      return `${room()}
      <div class="titlebox" style="transform:scale(${pop(t)})">¿CUÁNTOS DÍAS<span class="y">LLEVAS TÚ?</span></div>
      <div class="abs" style="left:0;right:0;top:520px;text-align:center;transform:scale(${pop(t - .3)})">${flame(150, t)}</div>
      ${t > .9 ? `<div class="abs" style="left:0;right:0;top:730px;text-align:center;transform:scale(${pop(t - .9)})"><span style="display:inline-block;background:#15161a;color:#5fe3cf;border:6px solid #5fe3cf;font-family:'Archivo Black';font-size:64px;border-radius:24px;padding:14px 46px">Comenta ↓</span></div>` : ''}
      ${svg(person({ x: 540, y: 1390, s: 1.3, mood: 'happy', wave: clamp((t - .3) / 1.6) }))}
      <div class="abs" style="left:0;right:0;top:1640px;text-align:center;opacity:${clamp((t - c1) * 3)}"><span style="display:inline-flex;align-items:center;gap:18px;background:#15161a;border-radius:999px;padding:16px 36px;color:#f3f1ec;font-family:'Archivo Black';font-size:48px">${logo(64)} GYM<span style="color:#ff8a3d">RISE</span></span></div>
      ${caption('', t, 0, 1)}`; } },
];
