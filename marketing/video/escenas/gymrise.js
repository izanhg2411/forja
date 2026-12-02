// Vídeo 1: «¿Cuánto levantas en banca?» (GymRise_TikTok_v3)
window.SCENES_DEF = [
  { id: 'hook', d: 3.4, draw: (t) => `${room()}
      <div class="titlebox" style="transform:scale(${pop(t)})">CUANDO LLEVAS<span class="y">6 MESES</span>EN EL GYM</div>
      <svg class="abs" width="1080" height="1920">${person({ x: 540, y: 1390, s: 1.55, mood: 'happy', wave: clamp((t - .6) / 1.4), blink: t > 2.6 && t < 2.75 })}</svg>
      ${caption('Llevas *seis* *meses* yendo al gym.', t, .3, 1.6)}` },
  { id: 'friend', d: 3.6, draw: (t) => `${room()}
      <svg class="abs" width="1080" height="1920">
        ${person({ x: 290, y: 1400, s: 1.25, shirt: '#3fa36a', hair: '#6b3e26', hairStyle: 'long', mood: 'happy', wave: clamp(t / 1.2) })}
        ${person({ x: 790, y: 1400, s: 1.25, mood: t > cs(2, 1.7) ? 'wow' : t > cs(1, 1.7) ? 'sad' : 'neutral', look: -8 })}
      </svg>
      <div class="bubble" style="left:70px;top:300px;width:520px;transform:scale(${pop(t - .2)});transform-origin:40% 100%">¿Cuánto levantas en banca?</div>
      ${t > cs(1, 1.6) ? `<div class="bubble" style="left:520px;top:620px;width:430px;transform:scale(${pop(t - cs(1, 1.6))});transform-origin:60% 100%">eh… ¿60? ¿65? ¿80?</div>` : ''}
      ${t > cs(2, 9) ? `<div class="abs h" style="left:820px;top:780px;font-size:120px;color:#e5484d;transform:scale(${pop(t - cs(2, 9))})">?</div><div class="abs h" style="left:700px;top:820px;font-size:80px;color:#e5484d;transform:rotate(-15deg) scale(${pop(t - cs(2, 9) - .15)})">?</div>` : ''}
      ${caption('Y alguien te pregunta: ¿*cuánto* *levantas?*', t, .1, 1.8)}` },
  { id: 'notes', d: 3.6, draw: (t) => {
      const lines = ['lunes: banca 60x8??', 'jueves banca 60x7 creo', 'pierna → no fui', 'banca otra vez 60…', '¿subo a 62,5?'];
      return `<div class="abs" style="inset:0;background:#1e2027"></div>
      ${phone(`<div class="abs" style="inset:80px 40px 40px;background:#fffbe9;border-radius:30px;padding:40px 36px;font-family:'Comic Relief','DM Sans';color:#333">
        <div style="font-family:'DM Sans';font-weight:800;font-size:46px;margin-bottom:26px">Notas · gym</div>
        ${lines.map((l, i) => `<div style="font-size:42px;margin:18px 0;opacity:${clamp((t - .3 - i * .45) * 4)};transform:translateX(${(1 - easeOut((t - .3 - i * .45) * 3)) * -40}px)">${l}</div>`).join('')}
      </div>`, { y: 220, h: 1020 })}
      ${t > cs(1, 2.6) ? `<svg class="abs" width="1080" height="1920"><ellipse cx="372" cy="594" rx="78" ry="42" fill="none" stroke="#e5484d" stroke-width="9" stroke-dasharray="520" stroke-dashoffset="${520 * (1 - easeOut((t - cs(1, 2.6)) / .5))}" transform="rotate(-6 372 594)"/></svg>
        <div class="abs h" style="left:0;right:0;top:1060px;text-align:center"><span style="display:inline-block;background:#e5484d;color:#fff;font-size:92px;padding:10px 40px;border-radius:20px;transform:rotate(-6deg) scale(${pop(t - cs(1, 2.6) - .4)})">¿«CREO»?</span></div>` : ''}
      ${caption('Tus notas del móvil: un *caos.*', t, .1, 2.6)}`; } },
  { id: 'flat', d: 3.4, draw: (t) => {
      const pts = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [140 + i * 110, 900 - (i < 2 ? i * 40 : 80) + Math.sin(i * 2.3) * 14]);
      const n = clamp(t / 1.6) * (pts.length - 1);
      const vis = pts.slice(0, Math.floor(n) + 1);
      return `<div class="abs" style="inset:0;background:#f7f1e6"></div>
      <div class="abs h" style="left:80px;top:240px;font-size:70px;color:#1d1d1f;line-height:1.1">Tu press banca,<br><span style="color:#e5484d">semana a semana:</span></div>
      <svg class="abs" width="1080" height="1920">
        ${[0, 1, 2, 3].map((i) => `<line x1="120" x2="960" y1="${560 + i * 150}" y2="${560 + i * 150}" stroke="#e3d9c6" stroke-width="4"/>`).join('')}
        <polyline points="${vis.map((p) => p.join(',')).join(' ')}" fill="none" stroke="#e5484d" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>
        ${vis.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="16" fill="#e5484d"/>`).join('')}
        <text x="140" y="1080" font-family="DM Sans" font-weight="700" font-size="40" fill="#8a8170">60 kg · 60 kg · 60 kg · 60 kg…</text>
      </svg>
      ${t > cs(1, 1.9) && t < cs(2, 99) ? `<div class="abs h" style="left:0;right:0;top:620px;text-align:center"><span style="display:inline-block;border:10px solid #e5484d;color:#e5484d;font-size:110px;padding:6px 36px;border-radius:24px;transform:rotate(-8deg) scale(${pop(t - cs(1, 1.9))});background:rgba(247,241,230,.85)">ESTANCADO</span></div>` : ''}
      ${t > cs(2, 99) ? `<div class="abs h" style="left:0;right:0;top:600px;text-align:center"><span style="display:inline-block;border:10px solid #5b6b8c;color:#5b6b8c;font-size:120px;padding:6px 36px;border-radius:24px;transform:rotate(6deg) scale(${pop(t - cs(2, 99))});background:rgba(247,241,230,.95)">JUBILADA</span></div><div class="abs" style="left:0;right:0;top:1150px;text-align:center;font-family:'DM Sans';font-weight:700;font-size:46px;color:#5b6b8c;opacity:${clamp((t - cs(2, 99) - .5) * 3)}">(ya juega a la petanca)</div>` : ''}
      ${caption('Semanas con el *mismo* *peso.*', t, .1, 1.5)}`; } },
  { id: 'reveal', d: 3.2, draw: (t) => {
      const conf = Array.from({ length: 40 }, (_, i) => {
        const tc = Math.max(0, t - cs(1, 0)), a = i * 2.4, r = easeOut(tc / 1.4) * (300 + (i % 7) * 60);
        return `<rect x="${540 + Math.cos(a) * r}" y="${760 + Math.sin(a) * r + tc * tc * 60}" width="22" height="34" rx="5" fill="${['#ff8a3d', '#ffd23f', '#5fe3cf', '#7aa7ff', '#ff5d8f'][i % 5]}" transform="rotate(${i * 37 + tc * 200} ${540 + Math.cos(a) * r} ${760 + Math.sin(a) * r})" opacity="${t > cs(1, 0) ? clamp(2.6 - tc) : 0}"/>`;
      }).join('');
      return `<div class="abs" style="inset:0;background:radial-gradient(circle at 50% 40%,#2a2d36,#0e0f11 70%)"></div>
      <svg class="abs" width="1080" height="1920">${conf}</svg>
      ${t > cs(1, 0) ? `<div class="abs" style="left:0;right:0;top:${560}px;text-align:center;transform:scale(${pop(t - cs(1, 0) - .15, .45)})">${logo(300)}</div>
      <div class="abs h" style="left:0;right:0;top:900px;text-align:center;font-size:150px;letter-spacing:2px;color:#f3f1ec;transform:scale(${pop(t - cs(1, 0) - .45, .4)})">GYM<span style="color:#ff8a3d">RISE</span></div>` : `<div class="abs h" style="left:0;right:0;top:760px;text-align:center;font-size:150px;color:#f3f1ec;letter-spacing:20px">${'.'.repeat(1 + Math.floor(t * 3) % 3)}</div>`}
      ${caption('Hasta que descubres *GymRise.*', t, .2, 1.3)}`; } },
  { id: 'log', d: 3.8, draw: (t) => {
      const w = t > 1.2 ? (t > 1.8 ? 65 : 62.5) : 60;
      const rec = t > cs(1, 2.3) + .9;
      return `<div class="abs" style="inset:0;background:#ff8a3d"></div>
      ${phone(`<div class="abs" style="inset:90px 34px 34px;color:#f3f1ec">
        <div style="font-family:'Archivo Black';font-size:52px">PRESS BANCA</div>
        <div style="font-size:32px;color:#9aa0aa;margin:6px 0 40px">Objetivo: 62,5 kg × 8</div>
        <div style="display:flex;align-items:center;justify-content:space-between;background:#1f2127;border-radius:28px;padding:30px">
          <div style="width:110px;height:110px;border-radius:24px;background:#2a2d35;display:grid;place-items:center;font-size:54px;font-weight:800">−</div>
          <div style="text-align:center"><div style="font-family:'Archivo Black';font-size:110px;line-height:1">${fmt(w)}</div><div style="color:#9aa0aa;font-size:30px">kg</div></div>
          <div style="width:110px;height:110px;border-radius:24px;background:#ff8a3d;color:#1a0d03;display:grid;place-items:center;font-size:44px;font-weight:900;transform:scale(${t > 1.1 && t < 1.3 || t > 1.7 && t < 1.9 ? .9 : 1})">+2,5</div>
        </div>
        <div style="display:flex;align-items:center;justify-content:space-between;background:#1f2127;border-radius:28px;padding:30px;margin-top:22px">
          <div style="font-size:40px;color:#9aa0aa">Reps</div><div style="font-family:'Archivo Black';font-size:90px">8</div></div>
        <div style="margin-top:34px;background:#ff8a3d;color:#1a0d03;border-radius:999px;text-align:center;padding:30px;font-size:44px;font-weight:900">Guardar serie</div>
        ${rec ? `<div style="margin-top:34px;text-align:center;transform:scale(${pop(t - cs(1, 2.3) - .9)})"><span style="display:inline-block;background:#ffd23f;color:#1a0d03;border-radius:20px;padding:16px 34px;font-family:'Archivo Black';font-size:52px">★ ¡NUEVO RÉCORD!</span></div>` : ''}
      </div>`, { y: 200, h: 1060 })}
      ${t > cs(2, 99) ? `<div class="abs h" style="left:0;right:0;top:${1000 - easeOut((t - cs(2, 99)) / 1.2) * 120}px;text-align:center;font-size:110px;color:#fff;-webkit-text-stroke:8px #1a0d03;paint-order:stroke fill;transform:scale(${pop(t - cs(2, 99))})">+100 XP</div>` : ''}
      ${caption('Apuntas cada serie en *dos* *segundos.*', t, .1, 1.8)}`; } },
  { id: 'ranks', d: 3.8, draw: (t) => {
      const gem = t > cs(2, 99);
      const up = Math.max(1.2, cs(1, 3) - .3);
      const i = gem ? 0 : Math.min(RANKS.length - 1, Math.floor(clamp(t / up) * RANKS.length));
      const [label, color] = RANKS[i];
      const bounce = gem ? pop(t - cs(2, 99), .35) : pop(t - i * up / RANKS.length, .25);
      return `<div class="abs" style="inset:0;background:#15161a"></div>
      <div class="abs h" style="left:0;right:0;top:260px;text-align:center;font-size:76px;color:#f3f1ec">${gem ? 'GEMELOS' : 'PECHO'}</div>
      ${gem ? `<div class="abs" style="left:0;right:0;top:1180px;text-align:center;font-family:'DM Sans';font-weight:700;font-size:44px;color:#9aa0aa;opacity:${clamp((t - cs(2, 99) - .6) * 3)}">(lo sentimos)</div>` : ''}
      <div class="abs" style="left:0;right:0;top:430px;text-align:center;transform:scale(${.6 + .4 * bounce})">${badge(color, label, 440)}</div>
      <div class="abs h" style="left:0;right:0;top:920px;text-align:center;font-size:120px;color:${color}">${label.toUpperCase()}</div>
      <div class="abs" style="left:140px;right:140px;top:1100px;display:flex;gap:10px">${RANKS.map(([, c], k) => `<div style="flex:1;height:22px;border-radius:11px;background:${k <= i ? c : '#2a2d35'}"></div>`).join('')}</div>
      ${caption('Cada músculo tiene su *rango.*', t, .1, 1.4)}`; } },
  { id: 'coach', d: 4.6, draw: (t) => {
      const c2 = cs(2, 1.4); const day = t > c2 + 1 ? 9 : Math.max(1, Math.floor(clamp((t - c2) / 1) * 9));
      return `<div class="abs" style="inset:0;background:#5fe3cf"></div>
      <div class="abs h" style="left:80px;top:220px;font-size:66px;color:#15161a;line-height:1.1">TU COACH<br>TE DICE:</div>
      <div class="abs" style="left:80px;right:80px;top:480px;background:#15161a;border-radius:40px;padding:46px;color:#f3f1ec;transform:translateY(${(1 - easeOut(t / .5)) * 80}px);opacity:${clamp(t * 3)}">
        <div style="font-size:38px;color:#9aa0aa">Para subir a <b style="color:#7aa7ff">DIAMANTE</b> en pecho:</div>
        <div style="font-family:'Archivo Black';font-size:104px;margin:16px 0 8px">85 kg × 8</div>
        <div style="height:22px;border-radius:11px;background:#2a2d35;overflow:hidden"><div style="height:100%;width:${lerp(30, 88, easeOut(t / 1.6))}%;background:#7aa7ff;border-radius:11px"></div></div>
        <div style="font-size:38px;margin-top:22px;color:#9aa0aa">Te faltan <b style="color:#f3f1ec">2,5 kg</b></div>
      </div>
      ${t > c2 - .1 ? `<div class="abs" style="left:300px;top:960px;width:480px;transform:scale(${pop(t - c2 + .1)});text-align:center">
        <div style="background:#e5484d;color:#fff;font-family:'Archivo Black';font-size:52px;border-radius:30px 30px 0 0;padding:10px">DICIEMBRE</div>
        <div style="background:#fff;color:#15161a;font-family:'Archivo Black';font-size:190px;line-height:1.1;border-radius:0 0 30px 30px;border:6px solid #15161a;border-top:0">${day}</div></div>` : ''}
      ${caption('Te dice qué serie te sube de rango… y *qué* *día* lo conseguirás.', t, .1, 2.6)}`; } },
  { id: 'friends', d: 3.6, draw: (t) => {
      const rows = [['Tú', '#ff8a3d', 'Oro', '#f5c542', 12], ['Edu', '#3fa36a', 'Plata', '#c9d1dc', 9], ['Laura', '#d65a5a', 'Oro', '#f5c542', 7]];
      const edu = t > cs(1, 99) + .6;
      return `<div class="abs" style="inset:0;background:#15161a"></div>
      <div class="abs" style="left:0;right:0;top:200px;text-align:center;transform:scale(${pop(t)})">${flame(220, t)}</div>
      <div class="abs h" style="left:0;right:0;top:470px;text-align:center;font-size:96px;color:#ff8a3d">12 DÍAS</div>
      <div class="abs" style="left:0;right:0;top:590px;text-align:center;font-size:40px;color:#9aa0aa;font-weight:700">de racha</div>
      ${rows.map(([n, c, r, rc, s], k) => `<div class="abs" style="left:110px;right:110px;top:${720 + k * 150}px;height:124px;background:#1f2127;border-radius:30px;display:flex;align-items:center;gap:26px;padding:0 30px;color:#f3f1ec;opacity:${clamp((t - .6 - k * .3) * 3)};transform:translateX(${(1 - easeOut((t - .6 - k * .3) * 2.5)) * 120}px)">
        <div style="width:80px;height:80px;border-radius:50%;background:${c};display:grid;place-items:center;font-family:'Archivo Black';font-size:40px;color:#15161a">${n[0]}</div>
        <div style="flex:1;font-size:46px;font-weight:800">${n}${n === 'Edu' && edu ? ' <span style="color:#e5484d;font-size:34px">(llorando)</span>' : ''}</div><div style="font-size:38px;font-weight:800;color:${rc}">${r}</div><div style="font-size:38px;color:#ff8a3d;font-weight:800">🔥${s}</div></div>`).join('')}
      ${caption('Racha y *pique* con tus amigos.', t, .1, 1.5)}`; } },
  { id: 'cta', d: 4.4, draw: (t) => `${room()}
      <div class="abs h" style="left:60px;right:60px;top:200px;text-align:center;font-size:76px;line-height:1.12;color:#15161a;-webkit-text-stroke:0;transform:scale(${pop(t)})">¿Qué rango tienes<br>en <span style="color:#e5484d">press banca?</span></div>
      ${t > .9 ? `<div class="abs" style="left:0;right:0;top:500px;text-align:center;transform:scale(${pop(t - .9)})"><span style="display:inline-block;background:#15161a;color:#5fe3cf;border:6px solid #5fe3cf;font-family:'Archivo Black';font-size:64px;border-radius:24px;padding:14px 46px">Comenta ↓</span></div>` : ''}
      <svg class="abs" width="1080" height="1920">${person({ x: 540, y: 1390, s: 1.45, mood: 'happy', wave: clamp((t - .3) / 1.6) })}</svg>
      <div class="abs" style="left:0;right:0;top:700px;text-align:center;opacity:${clamp((t - cs(1, 1.6)) * 3)}"><span style="display:inline-flex;align-items:center;gap:18px;background:#15161a;border-radius:999px;padding:16px 36px;color:#f3f1ec;font-family:'Archivo Black';font-size:48px">${logo(64)} GYM<span style="color:#ff8a3d">RISE</span></span></div>
      ${caption('Es *gratis.* Link en el *perfil.*', t, 1.6, 1.4)}` },
];
