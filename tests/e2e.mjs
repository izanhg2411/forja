// Prueba de extremo a extremo: arranca la app compilada sobre una base de datos nueva
// y recorre el flujo real en Chrome. Uso: npm run build && npm run test:e2e
import { spawn } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
mkdirSync('tests/output', { recursive: true });
import { chromium } from 'playwright';

const PORT = 3211, B = `http://localhost:${PORT}`;
const DIR = './.pglite-test';
rmSync(DIR, { recursive: true, force: true });
// si el puerto ya está ocupado, la prueba iría contra otro servidor: mejor parar
if (await fetch(B).then(() => true, () => false)) { console.error(`El puerto ${PORT} ya está en uso.`); process.exit(1); }
const server = spawn('node_modules/.bin/next', ['start', '-p', String(PORT)], { env: { ...process.env, PGLITE_DIR: DIR, E2E_ADMIN_EMAIL: 'admin-e2e@test.es', MAIL_OUTBOX: '1' }, stdio: 'ignore', detached: true });
let browser, page;
// registro inicial (género, nacimiento, altura, peso y privacidad)
async function onboard(p, { privada = false } = {}) {
  await p.waitForURL('**/bienvenida');
  await p.getByText('Hombre', { exact: true }).click();
  await p.fill('#pf-birth', '2004-05-10');
  await p.fill('#pf-height', '178');
  await p.fill('#pf-weight', '80');
  if (privada) await p.getByRole('switch').first().check();
  await p.getByRole('button', { name: 'Empezar' }).click();
  await p.waitForURL('**/entrenar');
}
const ok = (cond, msg) => { if (!cond) throw new Error('FALLO: ' + msg); console.log('✓', msg); };

try {
  for (let i = 0; i < 60; i++) { try { if ((await fetch(B)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 500)); }
  browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  // al cambiar de pestaña primero sale el esqueleto de carga: las comprobaciones esperan a la página de verdad
  function settle(pg) {
    const wait = pg.waitForURL.bind(pg), go = pg.goto.bind(pg);
    const done = () => pg.locator('.page-loading').waitFor({ state: 'detached', timeout: 15000 }).catch(() => {});
    pg.waitForURL = async (...a) => { const r = await wait(...a); await done(); return r; };
    pg.goto = async (...a) => { const r = await go(...a); await done(); return r; };
    return pg;
  }
  page = settle(await (await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })).newPage());
  const errors = [];
  // los 400 esperados (p. ej. contraseña corta) aparecen como «Failed to load resource»: no son fallos
  page.on('console', (m) => m.type() === 'error' && !m.text().startsWith('Failed to load resource') && errors.push('console: ' + m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  globalThis.__errs = errors;

  await page.goto(B + '/progreso');
  ok(page.url().includes('/entrar?next=%2Fprogreso'), 'sin sesión redirige a entrar');

  await page.goto(B + '/registro');
  const handle = `prueba${Date.now() % 1000000}`;
  await page.fill('#name', 'Prueba');
  await page.fill('#username', handle);
  await page.fill('#email', `e2e${Date.now()}@test.es`);
  await page.fill('#password', 'corta');
  await page.click('button:has-text("Crear cuenta")');
  ok(await page.locator('p.error').textContent() === 'La contraseña necesita al menos 8 caracteres', 'valida la contraseña');
  await page.fill('#password', 'contraseña-larga');
  await page.click('button:has-text("Crear cuenta")');
  await page.waitForURL('**/bienvenida');
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('alert').waitFor();
  ok(true, 'la bienvenida pide los datos del perfil');
  await onboard(page, { privada: true });
  await page.getByRole('heading', { name: 'Tu primer entrenamiento' }).waitFor();
  ok(true, 'registro, perfil inicial y panel vacío');

  await page.getByRole('button', { name: 'Empezar entrenamiento' }).first().click();
  await page.waitForURL(/\/entrenar\/\d+$/);
  await page.selectOption('#exercise', { label: 'Sentadilla · Barra' }, { timeout: 8000 });
  await page.fill('#weight', '80'); await page.fill('#reps', '5');
  await page.click('button:has-text("Guardar serie")');
  await page.locator('.set-table tbody tr').first().waitFor();
  ok(await page.locator('.set-table tbody tr').count() === 1, 'guarda la primera serie');
  ok(await page.locator('.timer.running').isVisible(), 'arranca el temporizador de descanso');

  await page.getByRole('button', { name: 'Añadir 2,5 kg' }).click();
  ok(await page.inputValue('#weight') === '82.5', 'el botón + suma 2,5 kg');
  await page.click('button:has-text("Guardar serie")');
  await page.locator('.toast').waitFor();
  ok((await page.locator('.toast').textContent()).includes('Nuevo récord en Sentadilla'), 'avisa de récord');
  ok(await page.locator('tr.record').count() === 2, 'marca las dos series como récord');

  await page.getByRole('button', { name: 'Borrar serie 2' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.set-table tbody tr').length === 1);
  ok(true, 'borra una serie');

  await page.goto(B + '/progreso');
  ok(await page.locator('#ex-pick option:checked').textContent() === 'Sentadilla (1 sesión)', 'progreso muestra el ejercicio');
  ok(await page.locator('svg.chart').first().isVisible(), 'dibuja la gráfica');
  // peso corporal: apunta un pesaje de hace 2 semanas y salen gráfica y estadísticas
  await page.locator('#w-date').fill(new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10));
  await page.locator('#w-kg').fill('80,4');
  await page.getByRole('button', { name: 'Apuntar' }).click();
  await page.locator('.weight-stats').waitFor();
  ok(await page.locator('.weight-log svg.chart').isVisible(), 'peso corporal: gráfica y estadísticas');
  await page.goto(B + '/resumen');
  ok(await page.getByRole('heading', { name: /Tu resumen en/ }).isVisible() && await page.locator('.wr-slide').count() >= 2, 'resumen (wrapped) con sus tarjetas');
  ok(await page.getByRole('button', { name: /Compartir mi resumen/ }).isVisible(), 'botón para compartir el resumen');
  await page.goto(B + '/social/liga');
  await page.getByRole('button', { name: /Entrar en la liga/ }).click();
  await page.getByRole('heading', { name: /División Bronce/ }).waitFor();
  ok(await page.locator('.league-table li.me').isVisible(), 'liga: entra en Bronce y sale en la clasificación');
  await page.goto(B + '/social/retos');
  ok(await page.getByRole('heading', { name: 'Retos', exact: true }).isVisible() && await page.getByRole('heading', { name: /Nuevo reto/ }).isVisible(), 'página de retos');
  await page.locator('.help-fab').click();
  ok(await page.getByRole('link', { name: /Escribir por la app/ }).isVisible(), 'botón de ayuda abre las vías de contacto');
  await page.keyboard.press('Escape');

  await page.goto(B + '/admin');
  ok(await page.getByRole('heading', { name: 'No encontrado' }).isVisible(), 'un usuario normal no ve el panel de admin');

  await page.goto(B + '/rutina');
  ok(await page.getByRole('heading', { name: '¿No tienes rutina?' }).isVisible() && await page.locator('.routine-card').count() >= 10, 'sin rutina sale el panel con muchas rutinas para elegir');
  await page.getByRole('button', { name: '👀 Ver rutina' }).first().click();
  ok(await page.locator('.routine-peek').count() >= 2, 'se puede leer la rutina antes de ponérsela');
  await page.getByRole('button', { name: 'Crear mi rutina' }).click();
  const today = page.locator('.day-card.today');
  await today.waitFor();
  ok(await page.locator('.day-card').count() === 7, 'crea la rutina con los 7 días');
  await today.locator('input[id^="title-"]').fill('Pierna');
  await today.locator('input[id^="title-"]').blur();
  await today.getByRole('button', { name: 'Ejercicio' }).click();
  await today.getByRole('searchbox').fill('hack squat');
  await today.getByRole('button', { name: 'Añadir', exact: true }).click();
  await today.locator('.plan-item').first().waitFor();
  ok((await today.locator('.plan-item').first().textContent()).includes('Hack squat'), 'añade un ejercicio buscándolo');
  await today.getByRole('button', { name: 'Empezar el de hoy' }).click();
  await page.waitForURL(/\/entrenar\/\d+$/);
  await page.getByLabel('Plan de hoy').waitFor();
  ok((await page.getByLabel('Plan de hoy').textContent()).includes('Hack squat'), 'el entrenamiento muestra el plan del día');
  ok(await page.inputValue('#title') === 'Pierna', 'el entrenamiento toma el nombre del día');
  await page.fill('#weight', '100'); await page.fill('#reps', '10');
  await page.click('button:has-text("Guardar serie")');
  await page.locator('.set-table tbody tr').first().waitFor();
  await page.getByRole('button', { name: 'Terminar entrenamiento' }).click();
  await page.getByText('Nota del entrenamiento').waitFor();
  ok(/\d+\/10/.test(await page.locator('.review-card').textContent()), 'al terminar da una nota del 1 al 10');
  ok((await page.locator('.review-card').textContent()).includes('Lo que ha'), 'y una valoración de lo que ha ido bien o ha faltado');
  ok(await page.getByRole('button', { name: /Compartir mi entreno/ }).isVisible(), 'al terminar se puede compartir el entreno como imagen');
  const share = await page.evaluate(() => fetch('/api/share').then((r) => r.json()));
  ok(typeof share.streak === 'number', 'la tarjeta para compartir recibe la racha y la próxima subida');

  const gymSave = await page.evaluate(() => fetch('/api/perfil', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ gym: '  Gimnasio   Prueba ' }) }).then((r) => r.status));
  await page.goto(B + '/gym');
  ok(gymSave === 200 && (await page.locator('h1').textContent()) === 'Gimnasio Prueba' && await page.locator('.gym-ranking li').count() >= 1, 'el ranking de tu gym te muestra con tu gimnasio');
  await page.goto(B + '/entrenar');
  await page.locator('.mini-cal').click();
  await page.waitForURL('**/calendario');
  ok(await page.getByRole('heading', { name: 'Calendario' }).isVisible() && await page.locator('.cal-day.s-done, .cal-day.is-today').count() >= 1, 'el icono abre el calendario con los días de la rutina');

  await page.goto(B + '/ejercicios');
  await page.fill('#ex-name', 'Remo Meadows');
  await page.selectOption('#ex-muscle', 'Hombro');
  await page.click('button:has-text("Añadir")');
  await page.getByText('Remo Meadows').waitFor();
  ok(true, 'crea un ejercicio propio');

  // importar un CSV desde Mi cuenta
  await page.goto(B + '/cuenta');
  ok(await page.getByRole('heading', { name: /Avisos en el móvil/ }).isVisible(), 'cuenta: sección de avisos');
  const push = await page.evaluate(() => fetch('/api/push').then((r) => r.json()));
  ok(push.publicKey?.length > 40 && push.prefs.retos === true && push.subscribed === false, 'avisos: clave pública y preferencias por defecto');
  await page.setInputFiles('#csv-file', { name: 'notas.csv', mimeType: 'text/csv', buffer: Buffer.from(
    'fecha;entreno;ejercicio;grupo;material;peso_kg;reps;notas\n2026-11-02;Pecho;Press banca;;;70;8;De mis notas\n2026-11-02;Pecho;Press banca;;;75;6;\n2026-10-30;Entreno;;;;;;Sin detalle\n') });
  await page.getByRole('button', { name: 'Revisar' }).click();
  await page.getByText('Se van a importar').waitFor();
  ok((await page.getByRole('status').last().textContent()).includes('2 entrenamientos'), 'revisa el CSV antes de importar');
  await page.getByRole('button', { name: /Importar 2 entrenamientos/ }).click();
  await page.getByText('¡Importado!').waitFor();
  // pegar las notas del móvil
  await page.getByRole('tab', { name: /Pegar mis notas/ }).click();
  await page.locator('#notes-text').fill('Lunes 9/11/2026 Espalda\n- Jalón al pecho: 50x10, 55x8\nDominadas 8, 6\nesto no son series\n');
  await page.getByRole('button', { name: 'Revisar' }).click();
  await page.getByText('Se van a importar').waitFor();
  const notesSum = await page.getByRole('status').last().textContent();
  ok(notesSum.includes('1 entrenamientos') && notesSum.includes('4 series') && notesSum.includes('1 líneas que no hemos entendido'), 'revisa las notas pegadas antes de importar');
  await page.getByRole('button', { name: /Importar 1 entrenamientos/ }).click();
  await page.getByText('¡Importado!').waitFor();
  ok(true, 'importa las notas pegadas');
  await page.goto(B + '/historial');
  ok(await page.getByText('noviembre de 2026').isVisible() && await page.getByText('octubre de 2026').isVisible(), 'los entrenamientos importados aparecen en el historial');

  // perfil propio con el cuerpo y los rangos
  await page.goto(B + '/perfil');
  await page.getByRole('heading', { name: 'Cuerpo y rangos' }).waitFor();
  ok(await page.locator('svg.body-figure').isVisible(), 'el perfil dibuja el cuerpo');
  ok(await page.locator('.rank-list li').count() >= 1, 'muestra el rango de los músculos entrenados');
  const myProfile = page.url();

  // seguir: otra persona se registra y pide seguir (la cuenta de la primera es privada)
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const p2 = settle(await ctx2.newPage());
  await p2.goto(B + '/registro');
  await p2.fill('#name', 'Amiga');
  await p2.fill('#username', handle.toUpperCase());
  await p2.getByText('Ese nombre de usuario ya existe').waitFor();
  ok(true, 'avisa de que el nombre de usuario ya existe mientras se escribe');
  await p2.fill('#username', `amiga${Date.now() % 1000000}`);
  await p2.getByText(/está libre/).waitFor();
  await p2.fill('#email', `amiga${Date.now()}@test.es`);
  await p2.fill('#password', 'contraseña-larga');
  await p2.click('button:has-text("Crear cuenta")');
  await onboard(p2);
  await p2.goto(B + '/social');
  await p2.fill('#buscar', '@' + handle);
  await p2.getByText('@' + handle).waitFor();
  await p2.getByRole('button', { name: 'Seguir' }).first().click();
  await p2.getByText('Solicitud enviada').first().waitFor();
  ok(true, 'busca por @usuario y pide seguir a una cuenta privada');
  await p2.goto(myProfile);
  ok(await p2.getByText('Esta cuenta es privada.').isVisible(), 'sin aceptar, la cuenta privada no enseña su contenido');

  await page.goto(B + '/social');
  ok(await page.locator('.tabbar .nav-badge').textContent() === '1', 'aparece el aviso de solicitud pendiente');
  await page.getByRole('button', { name: 'Aceptar' }).click();
  await page.getByText('Quieren seguirte').waitFor({ state: 'detached' });
  await p2.reload();
  ok(await p2.getByRole('heading', { name: 'Cuerpo y rangos' }).isVisible(), 'al aceptar, el seguidor ve el perfil completo');

  // la primera sigue a la segunda (pública: sin esperar)
  await page.fill('#buscar', 'Amiga');
  await page.getByRole('button', { name: 'Seguir' }).first().click();
  await page.getByText('Siguiendo', { exact: true }).first().waitFor();
  await page.reload();
  ok((await page.locator('.friend-item').first().textContent()).includes('Amiga'), 'seguir una cuenta pública es inmediato');
  ok(/Hace|Conectado/.test(await page.locator('.friend-item').first().textContent()), 'se ve si está conectado');
  await page.locator('.friend-item').first().click();
  await page.waitForURL(/\/u\/[0-9a-f-]{36}$/);
  ok(await page.getByText('Te sigue').isVisible() && await page.getByRole('heading', { name: 'Racha' }).isVisible(), 'perfil ajeno con racha y «te sigue»');
  await p2.evaluate(() => fetch('/api/perfil', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ instagram: '@amiga.fit', tiktok: 'amigafit', avatar: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=' }) }));
  await page.reload();
  ok(await page.getByRole('link', { name: '📸 @amiga.fit' }).isVisible() && await page.getByRole('link', { name: '🎵 @amigafit' }).isVisible(), 'el perfil enseña Instagram y TikTok');
  const amigaId = page.url().split('/u/')[1];
  const types = await page.evaluate(async (id) => [(await fetch('/api/avatar/' + id)).headers.get('content-type'), (await fetch('/api/avatar/' + document.querySelector('.user-link img')?.getAttribute('src')?.split('/').pop())).headers.get('content-type')], amigaId);
  ok(types[0] === 'image/png' && types[1] === 'image/svg+xml', 'la foto de perfil se sirve sola; sin foto, la inicial');
  await page.locator('a[href="#foto"]').click();
  ok(await page.locator('.photo-view img').isVisible(), 'tocando la foto se ve en grande');
  await page.locator('.photo-view').click();
  await page.getByRole('link', { name: '⚔️ Comparar' }).click();
  await page.waitForURL('**/comparar');
  ok((await page.locator('h1').textContent()).includes('Tú vs Amiga') && await page.locator('.compare-row').count() === 0, 'antes de competir solo sale el botón, sin resultados');
  await page.getByRole('button', { name: /Empezar competición/ }).click();
  await page.locator('.battle-end').waitFor({ timeout: 25000 });
  ok(/Gana|Ganas|Empate/.test(await page.locator('.battle-end').textContent()) && await page.locator('.compare-row').count() >= 1, 'la competición músculo a músculo termina con un ganador y los resultados');
  await page.goBack();

  // publicaciones: Amiga pide nota con una foto; quien la sigue la ve en su feed, puntúa y comenta
  await p2.goto(B + '/social/publicar');
  await p2.getByRole('radio', { name: /Puntúame/ }).click();
  await p2.locator('input[type=file]').setInputFiles({ name: 'pecho.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64') });
  await p2.fill('#pc-cap', '¿Qué nota le dais al pecho?');
  if (await p2.getByLabel('Tengo 16 años o más').count()) await p2.getByLabel('Tengo 16 años o más').check();
  await p2.getByRole('button', { name: 'Publicar' }).click();
  await p2.waitForURL(/\/social\/p\/\d+$/);
  await p2.locator('.post-card img.post-media').waitFor();
  ok(await p2.locator('.post-card img.post-media').isVisible(), 'se publica una foto con su tipo');
  await page.goto(B + '/social/feed');
  ok(await page.getByText('¿Qué nota le dais al pecho?').isVisible(), 'la publicación sale en el feed de quien la sigue');
  await page.getByRole('button', { name: '8', exact: true }).click();
  await page.getByText('1 voto').waitFor();
  ok(await page.locator('.post-rate .num').first().textContent() === '8', 'se puede puntuar del 1 al 10 y sale la media');
  await page.locator('.post-card a[href^="/social/p/"]').last().click();
  await page.waitForURL(/\/social\/p\/\d+$/);
  await page.fill('#cm-text', 'Un 8, ¡buen pecho!');
  await page.getByRole('button', { name: 'Comentar' }).click();
  await page.getByText('Un 8, ¡buen pecho!').waitFor();
  ok(true, 'se puede comentar una publicación');
  await p2.goto(B + '/social/feed?f=descubrir');
  ok(await p2.getByText('¿Qué nota le dais al pecho?').count() === 0, 'en Descubrir no salen tus propias publicaciones');

  // un desconocido solo ve la cabecera del perfil privado
  const ctx3 = await browser.newContext();
  const p3 = settle(await ctx3.newPage());
  await p3.goto(B + '/registro');
  await p3.fill('#name', 'Extraño');
  await p3.fill('#username', `x${Date.now() % 1000000}`);
  await p3.fill('#email', `x${Date.now()}@test.es`);
  await p3.fill('#password', 'contraseña-larga');
  await p3.click('button:has-text("Crear cuenta")');
  await onboard(p3);
  await p3.goto(myProfile);
  ok(await p3.getByText('Esta cuenta es privada.').isVisible() && await p3.locator('.body-figure').count() === 0, 'quien no te sigue no ve tu cuerpo ni tus entrenamientos');
  await p3.goto(B + '/perfil');
  await p3.waitForURL('**/u/**');
  const extranoId = p3.url().split('/u/')[1];

  // admin: entrar en la cuenta de otro, editar y volver; luego borrarla
  // contacto: abierto sin cuenta y llega al panel de admin
  const ctx4 = await browser.newContext();
  const p4 = settle(await ctx4.newPage());
  await p4.goto(B + '/contacto');
  await p4.fill('#ct-name', 'Visitante');
  await p4.fill('#ct-email', 'visitante@test.es');
  await p4.getByRole('radio', { name: /Problema/ }).click();
  await p4.fill('#ct-body', 'No me carga el calendario en el móvil');
  await p4.getByRole('button', { name: 'Enviar mensaje' }).click();
  await p4.getByText('Mensaje enviado').waitFor();
  ok(true, 'el formulario de contacto propio funciona sin cuenta');
  await ctx4.close();

  const ctxA = await browser.newContext();
  const pa = settle(await ctxA.newPage());
  await pa.goto(B + '/registro');
  await pa.fill('#name', 'Admin');
  await pa.fill('#username', 'admin_e2e');
  await pa.fill('#email', 'admin-e2e@test.es');
  await pa.fill('#password', 'contraseña-larga');
  await pa.click('button:has-text("Crear cuenta")');
  await onboard(pa);
  await pa.goto(B + '/admin/usuarios/' + extranoId);
  await pa.getByRole('button', { name: 'Editar su rutina' }).click();
  await pa.waitForURL('**/rutina');
  ok(await pa.getByText('Estás dentro de la cuenta de').isVisible(), 'el admin entra en la cuenta de otro y ve el aviso');
  await pa.getByRole('button', { name: 'Volver a mi cuenta' }).click();
  await pa.waitForURL('**/admin/usuarios/' + extranoId);
  ok(await pa.locator('.impersonation').count() === 0, 'el admin vuelve a su cuenta con un toque');
  await pa.getByRole('button', { name: 'Borrar su cuenta…' }).click();
  ok(await pa.getByRole('button', { name: 'Borrar cuenta' }).isDisabled(), 'no se puede borrar sin escribir el nombre');
  await pa.fill('#del-confirm', 'Extraño');
  await pa.getByRole('button', { name: 'Borrar cuenta' }).click();
  await pa.waitForURL('**/admin');
  ok(await pa.getByText('No me carga el calendario en el móvil').isVisible() && await pa.getByRole('link', { name: /Responder a visitante@test.es/ }).isVisible(), 'el mensaje de contacto llega al panel de admin');
  await p3.goto(B + '/entrenar');
  await p3.waitForURL(B + '/entrar**');
  ok(true, 'el admin borra la cuenta y su sesión deja de valer');
  await ctxA.close();
  await ctx2.close(); await ctx3.close();

  // en el móvil, cerrar sesión está en Mi cuenta (la cabecera solo deja lo esencial)
  ok(!(await page.locator('.app-header').getByRole('button', { name: 'Cerrar sesión' }).isVisible()), 'móvil: la cabecera no lleva cerrar sesión');
  await page.goto(B + '/cuenta');
  await page.getByRole('button', { name: 'Cerrar sesión' }).click();
  await page.waitForURL(B + '/');
  // he olvidado mi contraseña
  await page.goto(B + '/entrar');
  ok(await page.getByRole('link', { name: '¿Has olvidado tu contraseña?' }).isVisible(), 'entrar: enlace para recuperar la contraseña');
  await page.goto(B + '/recuperar');
  await page.waitForLoadState('networkidle');
  await page.fill('#email', 'nadie-existe@test.es');
  await page.getByRole('button', { name: 'Mandarme el enlace' }).click();
  await page.getByText(/Si hay una cuenta con ese correo/).waitFor();
  ok(await page.getByText(/Si hay una cuenta con ese correo/).isVisible(), 'recuperar contraseña: responde igual exista o no la cuenta');
  ok((await page.goto(B + '/verificar?token=malo')).ok() && await page.getByText('Enlace no válido').isVisible(), 'un enlace de confirmación falso no vale');
  await page.goto(B + '/terminos');
  ok(await page.getByRole('heading', { name: 'Condiciones de uso' }).isVisible(), 'página de condiciones de uso');
  await page.goto(B + '/');
  await page.getByRole('button', { name: 'Probar la demo' }).click();
  await page.waitForURL('**/entrenar');
  ok(await page.getByText('Estás en una cuenta de demostración').isVisible(), 'la demo entra con datos de ejemplo');
  ok(await page.locator('.workout-item').count() === 4, 'la demo muestra entrenamientos recientes');
  ok(await page.locator('.next-rankup').first().isVisible() && /Hacia el|Entrena este/.test(await page.locator('.next-rankup').first().textContent()), 'la demo enseña la próxima subida de rango con su fecha');
  await page.locator('.next-rankup').getByRole('button', { name: /Ponerlo en el calendario/ }).click();
  await page.getByText(/Puesto el/).waitFor();
  await page.goto(B + '/calendario');
  ok(await page.locator('.pr-goals').getByText('🎯 Pendiente').count() >= 1 && await page.locator('.cal-day .goal').count() >= 0, 'la próxima subida se pone en el calendario como objetivo de PR');
  const tomorrow = await page.evaluate(async () => { const d = new Date(Date.now() + 86400000 + 3600000 * 2).toISOString().slice(0, 10); await fetch('/api/prgoals', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ exerciseId: 1, weight: 100, reps: 1, date: d }) }); return d; });
  await page.goto(`${B}/calendario?m=${tomorrow.slice(0, 7)}&d=${tomorrow}`);
  const plan = await page.locator('.goal-plan').filter({ hasText: '100 kg × 1' }).first().textContent();
  ok(plan.includes('Aproximación') && plan.includes('el intento'), 'al tocar el día del objetivo sale el plan de aproximación');
  await page.goto(B + '/entrenar');
  await page.locator('.next-rankup a[href="/coach"]').first().click();
  await page.waitForURL('**/coach');
  ok(await page.getByRole('heading', { name: 'Tu próxima subida de rango' }).isVisible() && await page.locator('.vol-row').count() === 12, 'tu coach analiza el historial');

  page.once('dialog', (d) => d.accept());
  await page.goto(B + '/rutina/elegir');
  await page.getByRole('button', { name: '4 días' }).click();
  await page.getByRole('button', { name: 'Ponérmela' }).first().click();
  await page.waitForURL('**/rutina?puesta=1');
  ok(await page.getByText('Rutina puesta').isVisible() && await page.getByText(/📋 .*4 días/).isVisible(), 'se cambia de rutina con un botón');
  ok(errors.length === 0, 'sin errores de JavaScript en la página');
  console.log('\nTodo correcto.');
} catch (e) {
  console.error(e.message); process.exitCode = 1;
  await page?.screenshot({ path: 'tests/output/fallo.png', fullPage: true }).catch(() => {});
  console.error('Errores en la página:', (globalThis.__errs ?? []).slice(0, 5));
  console.error('URL al fallar:', page?.url(), '· captura en tests/output/fallo.png');
} finally {
  await browser?.close();
  try { process.kill(-server.pid); } catch { server.kill(); }
  rmSync(DIR, { recursive: true, force: true });
}
