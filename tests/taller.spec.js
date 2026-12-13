// Lo crítico del sitio: que las páginas carguen limpias, que el MIDI salga con las pistas correctas,
// que una maqueta se guarde y se vuelva a abrir, que el Secuenciador suene junto con la batería,
// la ruta de la guía y el taller en celular. Corre con `npm test` y antes de cada publicación.
const fs = require('fs');
const { test, expect } = require('@playwright/test');

// Cada prueba parte con el navegador vacío; la sesión de la puerta vive en localStorage.
const comoBanda = (page, quien = 'rolando') =>
  page.addInitScript(q => { try { localStorage.setItem('denavilab.sesion', q); } catch (e) {} }, quien);

function vigilarErrores(page) {
  const errores = [];
  page.route('**/favicon.ico', r => r.fulfill({ status: 204 }));      // el navegador lo pide solo y el sitio no tiene: no es un error de la app
  page.on('pageerror', e => errores.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  return errores;
}

// El taller descarga con un <a download>: se atrapa la descarga y se leen sus bytes.
async function descargar(page, accion) {
  const [d] = await Promise.all([page.waitForEvent('download'), accion()]);
  return fs.readFileSync(await d.path());
}

// Nombre (FF 03) y cantidad de notas de cada pista de un .mid
function pistasMidi(buf) {
  const pistas = [];
  let p = 14;   // cabecera MThd
  while (p + 8 <= buf.length) {
    const largo = buf.readUInt32BE(p + 4), cuerpo = buf.subarray(p + 8, p + 8 + largo);
    let nombre = '', notas = 0;
    for (let i = 0; i < cuerpo.length - 3; i++) if (cuerpo[i] === 0xff && cuerpo[i + 1] === 0x03) { nombre = cuerpo.subarray(i + 3, i + 3 + cuerpo[i + 2]).toString('latin1'); break; }
    for (let i = 0; i < cuerpo.length - 2; i++) if ((cuerpo[i] & 0xf0) === 0x90 && cuerpo[i + 1] < 128 && cuerpo[i + 2] > 0 && cuerpo[i + 2] < 128) notas++;
    pistas.push({ nombre, notas });
    p += 8 + largo;
  }
  return pistas;
}

async function cargarPatronDeBateria(page) {
  const valor = await page.$eval('#drumPreset', s => [...s.options].map(o => o.value).find(v => v && v !== 'Vacío'));
  await page.selectOption('#drumPreset', valor);
}

test('las páginas cargan sin errores', async ({ page }) => {
  await comoBanda(page);
  const errores = vigilarErrores(page);
  for (const ruta of ['index.html', 'guia.html', 'app.html', 'archivo.html']) {
    await page.goto(ruta);
    await page.waitForLoadState('load');
  }
  expect(errores.filter(e => !/fonts\.(googleapis|gstatic)/.test(e))).toEqual([]);
});

test('MIDI: el Piano lead sólo sale cuando tiene contenido', async ({ page }) => {
  await comoBanda(page);
  await page.goto('app.html?modo=pad');
  await page.click('#generar');

  let pistas = pistasMidi(await descargar(page, () => page.click('#expMidiAll')));
  expect(pistas.map(p => p.nombre)).toContain('Pad · acordes');
  expect(pistas.filter(p => p.nombre.startsWith('Piano lead'))).toEqual([]);

  await page.click('#modosTabs [data-m=lead]');
  await page.locator('#leadGenChips button').first().click();
  pistas = pistasMidi(await descargar(page, () => page.click('#expMidiAll')));
  const lead = pistas.filter(p => p.nombre.startsWith('Piano lead'));
  expect(lead.length).toBeGreaterThan(0);
  for (const p of lead) expect(p.notas, p.nombre).toBeGreaterThan(0);
});

test('maqueta: se guarda, se descarga como .denavi y se vuelve a abrir', async ({ page }) => {
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  await cargarPatronDeBateria(page);

  await page.fill('#maquetaName', 'prueba automática');
  await page.click('#saveMaqueta');
  await expect(page.locator('#guardarInfo')).toContainText('prueba automática');

  const denavi = JSON.parse((await descargar(page, () => page.click('#expProyecto'))).toString('utf8'));
  expect(denavi.app).toBe('DenaviLAB');
  expect(Object.values(denavi.drums.pat).some(v => v.some(Boolean))).toBe(true);

  denavi.musica.bpm = 97;
  await page.setInputFiles('#impProyecto', { name: 'recibida.denavi', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(denavi)) });
  await expect(page.locator('#guardarInfo')).toContainText('Abierta «recibida»');
  await expect(page.locator('#bpm')).toHaveValue('97');
  expect(await page.locator('#seq .st.on').count()).toBeGreaterThan(0);
});

test('Secuenciador: la batería suena junto con el bajo, sin notas atrasadas', async ({ page }) => {
  await comoBanda(page);
  // anota cada nota que se programa: cuándo debía sonar y qué hora marcaba el reloj de audio
  await page.addInitScript(() => {
    window.__inicios = [];
    const P = AudioScheduledSourceNode.prototype, original = P.start;
    P.start = function (cuando = 0, ...resto) { window.__inicios.push({ cuando, ahora: this.context.currentTime }); return original.call(this, cuando, ...resto); };
  });
  await page.goto('app.html?modo=beat');
  await cargarPatronDeBateria(page);
  await page.click('#modosTabs [data-m=pad]');
  await page.click('#generar');   // «=» escribe la raíz de cada acorde: necesita una vuelta
  await page.click('#modosTabs [data-m=bajod]');
  await page.click('#bpTeclado [data-id="igual"]');
  await expect(page.locator('#bpTira')).not.toHaveText(/^[\s·]*$/);

  async function medir(acompanamiento) {
    await page.locator('#bassAcomp button', { hasText: acompanamiento }).click();
    await page.evaluate(() => { window.__inicios = []; });
    await page.click('#playBass');
    await page.waitForTimeout(1600);
    const inicios = await page.evaluate(() => window.__inicios);
    await page.click('#playBass');   // detener
    await page.waitForTimeout(300);
    return inicios;
  }
  const solo = await medir('Solo bajo');
  const conBateria = await medir('Con batería');
  expect(solo.length).toBeGreaterThan(0);
  expect(conBateria.length).toBeGreaterThan(solo.length);
  expect(conBateria.filter(x => x.cuando > 0 && x.cuando < x.ahora - 0.005)).toEqual([]);
});

test('guía: la ruta muestra el siguiente paso y avanza al marcarlo', async ({ page }) => {
  await comoBanda(page);
  await page.goto('guia.html?vista=ruta');
  const ruta = page.locator('section[data-para~="rolando"][data-vista="ruta"]').first();
  await expect(ruta.locator('.ruta-sigue .rs-eyebrow')).toHaveText(/1 de 7/);
  await ruta.locator('.steps > .step').first().locator('.paso-hecho input').check();
  await expect(ruta.locator('.ruta-sigue .rs-eyebrow')).toHaveText(/2 de 7/);
  await page.locator('.guia-tab', { hasText: 'Lecciones' }).click();
  await expect(page.locator('section[data-para~="rolando"] .leccion').first()).toBeVisible();
});

test('guía: al entrar se elige entre trabajo guiado y el tutor', async ({ page }) => {
  await comoBanda(page);
  await page.goto('guia.html');
  const elige = page.locator('#formaElige');
  await expect(elige).toBeVisible();
  await expect(page.locator('.guia-cab')).toBeHidden();

  await elige.locator('[data-forma="tutor"]').click();
  await expect(page.locator('section.tutor-intro')).toBeVisible();
  await expect(page.locator('a', { hasText: 'Empezar con el tutor' })).toHaveAttribute('href', /tutor=1/);
  await expect(page.locator('#guiaElige')).toBeHidden();

  await page.click('#guiaCambiar');
  await expect(elige).toBeVisible();
  await elige.locator('[data-forma="guiado"]').click();
  await expect(page.locator('#guiaElige')).toBeVisible();
  await expect(page.locator('section.tutor-intro')).toBeHidden();

  await page.reload();   // se vuelve a preguntar cada vez que entras
  await expect(elige).toBeVisible();
});

test('tutor: esconde los moldes, escucha lo que marcas y responde sin decir dónde', async ({ page }) => {
  await comoBanda(page);
  const errores = vigilarErrores(page);
  await page.goto('app.html?tutor=1&modo=beat');
  const tutor = page.locator('#tutor');
  await expect(tutor).toBeVisible();
  await expect(page.locator('#drumPreset')).toBeHidden();
  await expect(page.locator('#genBeat')).toBeHidden();
  await expect(tutor.locator('.tu-etapa')).toContainText('El pulso');
  const primero = await tutor.locator('.tu-msg').innerText();
  expect(primero.length).toBeGreaterThan(20);

  // marca un bombo: el tutor lo oye y, al quedarse quieto, contesta con otra cosa y la etapa queda lista
  await page.click('#seq .st[data-r="kick"][data-s="0"]');
  await expect(tutor.locator('.tu-etapa')).toContainText('✓', { timeout: 5000 });
  await expect(tutor.locator('.tu-msg')).not.toHaveText(primero, { timeout: 8000 });
  const mensajes = await page.evaluate(() => JSON.parse(localStorage.getItem('denavilab.tutor.rolando')).bitacora.map(m => m.t));
  expect(mensajes.length).toBeGreaterThan(1);
  for (const t of mensajes) expect(t, t).not.toMatch(/\d/);   // nunca posiciones ni números de paso

  await tutor.locator('button', { hasText: 'Sigo' }).click();
  await expect(tutor.locator('.tu-etapa')).toContainText('El contraste');
  expect(errores).toEqual([]);
});

test('tutor sin moldes: fuera presets y bandas, se quedan tempo, compases y cuantización', async ({ page }) => {
  await comoBanda(page);
  await page.goto('app.html?tutor=1&modo=beat');
  for (const id of ['#genre', '#band', '#bpmRange', '#drumPreset', '#genBeat', '.saved']) await expect(page.locator(id).first()).toBeHidden();
  for (const id of ['#animo', '#bpm', '#barChips', '#drumLenChips', '#drumQuantChips', '#drumKit']) await expect(page.locator(id)).toBeVisible();
  const pestanas = await page.locator('#modosTabs .mtab:visible').evaluateAll(ts => ts.map(t => t.dataset.m));
  expect(pestanas).toEqual(['beat', 'bajod', 'pad', 'piano', 'lead', 'letra', 'mezcla']);   // Mezcla se queda: el tutor pregunta por el conjunto

  // la rueda sin porcentajes ni flechas de sugerencia
  await page.click('#modosTabs [data-m=pad]');
  await expect(page.locator('#generar')).toBeHidden();   // nada de «Generar vuelta»
  await page.locator('#wheel g.inkey').first().click();   // un clic en la rueda agrega el acorde
  await expect(page.locator('#bars')).toContainText(/\S/);
  await expect(page.locator('.heat-legend')).toBeHidden();
  expect(await page.locator('#wheel g.sug').count()).toBe(0);
  expect(await page.locator('#wheelArrows path').count()).toBe(0);

  // el secuenciador: el «=» no escribe por ti
  await page.click('#modosTabs [data-m=bajod]');
  await page.keyboard.press('=');
  await expect(page.locator('#bpTira')).toHaveText(/^[\s·]*$/);
  await expect(page.locator('.bp-avanzado')).toBeHidden();
});

test('la rueda del tutor: relaciones de teoría, ánimo y tu camino, sin probabilidades de banda', async ({ page }) => {
  await comoBanda(page);
  const errores = vigilarErrores(page);
  await page.goto('app.html?tutor=1&modo=pad');
  await page.selectOption('#animo', 'Melancólico');
  // clic por evento: el panel del tutor puede tapar parte de la rueda en una ventana chica
  const agregar = async nombre => { await page.locator(`#wheel g.slot:has(text:text-is("${nombre}"))`).dispatchEvent('click'); const b = page.locator('#candSave'); if (await b.isVisible()) await b.dispatchEvent('click'); await page.waitForTimeout(300); };
  for (const n of ['Lam', 'Rem', 'Fa', 'Mim']) await agregar(n);
  const rueda = page.locator('#tuRueda');
  await expect(rueda).toBeVisible();
  await expect(rueda).toContainText('La rueda del tutor');
  await expect(rueda.locator('.tr-animo')).toContainText('Melancólico');
  await expect(rueda.locator('.tr-lectura')).toContainText('Tu camino');
  expect(await page.locator('#wheel g.tu-casa, #wheel g.tu-luz, #wheel g.tu-calma, #wheel g.tu-tension').count()).toBeGreaterThan(0);
  expect(await page.locator('#wheel g.sug').count()).toBe(0);
  expect(await page.locator('#wheelCamino .camino-linea').count()).toBeGreaterThan(0);
  await expect(page.locator('#cSub')).toContainText('Melancólico');
  // el tutor comenta el paso que diste, sin cifras
  await expect.poll(async () => page.evaluate(() => (JSON.parse(localStorage.getItem('denavilab.tutor.rolando') || '{"bitacora":[]}').bitacora || []).some(m => m.sit.startsWith('m_paso_'))), { timeout: 8000 }).toBe(true);
  expect(errores).toEqual([]);
});

test('el oído aprende: crece por persona y se retroalimenta con lo que haces', async ({ page }) => {
  await comoBanda(page);
  const errores = vigilarErrores(page);
  await page.goto('app.html?tutor=1&modo=beat');
  const tutor = page.locator('#tutor');
  const modelo = quien => page.evaluate(q => JSON.parse(localStorage.getItem('denavilab.oido.' + q) || 'null'), quien);

  // un bombo: el oído lo percibe, nace la primera neurona y el tutor habla
  await page.click('#seq .st[data-r="kick"][data-s="0"]');
  await expect(tutor.locator('.tu-fb')).toBeVisible({ timeout: 8000 });
  let m = await modelo('rolando');
  expect(m.redes.bateria.neuronas.length).toBeGreaterThan(0);

  // 👍: el consejo dicho gana peso en esa neurona
  await tutor.locator('.tu-fb button', { hasText: 'me sirvió' }).click();
  m = await modelo('rolando');
  const pesos = m.redes.bateria.neuronas.flatMap(nu => Object.values(nu.w));
  expect(Math.max(...pesos)).toBeGreaterThan(0);

  // algo muy distinto (lleno): la red crece con otra neurona
  for (const s of [0, 2, 4, 6, 8, 10, 12, 14]) await page.click(`#seq .st[data-r="hh"][data-s="${s}"]`);
  for (const s of [1, 3, 5, 7, 9, 11, 13, 15]) await page.click(`#seq .st[data-r="hh"][data-s="${s}"]`);
  for (const s of [4, 12, 6, 14]) await page.click(`#seq .st[data-r="snare"][data-s="${s}"]`);
  await expect.poll(async () => (await modelo('rolando')).redes.bateria.neuronas.length, { timeout: 8000 }).toBeGreaterThan(1);

  await tutor.locator('.tu-aprendido summary').click();
  await expect(tutor.locator('.ta-cuerpo')).toContainText('Batería');
  expect(await modelo('schair')).toBeNull();   // cada uno tiene su propia red
  expect(errores).toEqual([]);
});

test('tutor: cada entrada empieza en blanco sin tocar el trabajo del taller normal', async ({ page }) => {
  await comoBanda(page);
  const golpesMarcados = () => page.locator('#seq .st.on').count();
  const guardado = clave => page.evaluate(k => { const g = JSON.parse(localStorage.getItem(k) || 'null'); return g ? g.proyecto.drums.pat.kick.filter(Boolean).length : -1; }, clave);

  // en el taller normal hay un beat autoguardado
  await page.goto('app.html?modo=beat');
  await page.click('#seq .st[data-r="kick"][data-s="0"]');
  await page.click('#seq .st[data-r="kick"][data-s="8"]');
  await expect.poll(() => guardado('denavilab.autoguardado'), { timeout: 8000 }).toBe(2);

  // al entrar al tutor: todo en blanco (batería, secuenciador, acordes) y el trabajo normal intacto
  await page.goto('app.html?tutor=1&modo=beat');
  expect(await golpesMarcados()).toBe(0);
  await page.click('#modosTabs [data-m=bajod]');
  await expect(page.locator('#bpTira')).toHaveText(/^[\s·]*$/);
  await page.click('#modosTabs [data-m=pad]');
  await expect(page.locator('#summary')).toContainText('Todavía no hay acordes');
  await page.click('#modosTabs [data-m=beat]');
  await page.click('#seq .st[data-r="snare"][data-s="4"]');
  await expect.poll(() => guardado('denavilab.autoguardado.tutor'), { timeout: 8000 }).toBe(0);
  expect(await guardado('denavilab.autoguardado')).toBe(2);

  // recargar la misma pestaña sigue donde ibas
  await page.reload();
  await expect.poll(golpesMarcados, { timeout: 4000 }).toBe(1);
});

test('tutor escucha de verdad: dice dónde cae lo que marcaste y cuenta lo que cambiaste', async ({ page }) => {
  await comoBanda(page);
  const errores = vigilarErrores(page);
  await page.goto('app.html?tutor=1&modo=beat');
  const msg = page.locator('#tutor .tu-msg');
  await page.waitForTimeout(600);
  await page.click('#seq .st[data-r="kick"][data-s="0"]');
  await page.click('#seq .st[data-r="kick"][data-s="7"]');
  await expect(msg).toContainText('justo antes del tres', { timeout: 8000 });
  await expect(msg).toContainText('bombo');

  await page.waitForTimeout(3700);
  await page.click('#seq .st[data-r="kick"][data-s="7"]');
  await expect(msg).toContainText('Quitaste el bombo justo antes del tres', { timeout: 8000 });

  await page.click('#modosTabs [data-m=bajod]');
  await page.waitForTimeout(3700);
  await page.click('#bpTeclado [data-id="raiz"]');
  await expect(msg).toContainText('nota', { timeout: 8000 });

  const frases = await page.evaluate(() => JSON.parse(localStorage.getItem('denavilab.tutor.rolando')).bitacora.map(m => m.t));
  for (const t of frases) expect(t, t).not.toMatch(/\d/);   // sin cifras: describe con palabras
  expect(errores).toEqual([]);
});

test('tutor escucha la melodía y la letra', async ({ page }) => {
  await comoBanda(page, 'schair');
  const errores = vigilarErrores(page);
  await page.goto('app.html?tutor=1&modo=lead');
  const msg = page.locator('#tutor .tu-msg');
  await expect(page.locator('#leadLhChips')).toBeHidden();
  await page.waitForTimeout(600);
  const celda = (fila, paso) => page.locator(`#leadSeq .st[data-s="${paso}"]`).nth(fila);
  await celda(10, 0).click(); await celda(8, 2).click(); await celda(6, 4).click();
  await expect(msg).toContainText('Sumaste tres notas', { timeout: 8000 });

  await page.click('#modosTabs [data-m=letra]');
  await expect(page.locator('#estructura')).toBeHidden();
  await page.waitForTimeout(3000);
  await page.locator('.v-txt').first().fill('dejé el café enfriándose en la ventana');
  await expect(msg).toContainText('sílabas', { timeout: 14000 });
  await expect(msg).toContainText('«café»');   // palabras con tilde al final también son imágenes
  await page.locator('#secciones .versos .chip', { hasText: '+ verso' }).first().click();
  await page.locator('.v-txt').nth(1).fill('y mi corazón roto para siempre');
  await expect(msg).toContainText('corazón roto', { timeout: 14000 });

  // crítico: «¿Te convence?» da un veredicto con razón
  await page.locator('#tutor button', { hasText: '¿Te convence?' }).click();
  await expect(msg).toContainText(/me convence|me llega|Aún no está|buen camino|hacia dónde va|Hay algo aquí|me funciona|Aquí hay algo/);
  await expect(msg).toContainText('frases gastadas');

  const frases = await page.evaluate(() => JSON.parse(localStorage.getItem('denavilab.tutor.schair')).bitacora.map(m => m.t));
  for (const t of frases) expect(t, t).not.toMatch(/\d/);
  expect(errores).toEqual([]);
});

test('tutor: no juzga una semilla y en el celular el panel se pliega mientras tocas', async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await contexto.newPage();
  await comoBanda(page);
  await page.goto('app.html?tutor=1&modo=beat');
  const tutor = page.locator('#tutor'), msg = tutor.locator('.tu-msg');
  await page.waitForTimeout(600);
  await page.locator('#seq .st[data-r="kick"][data-s="0"]').dispatchEvent('click');
  await expect(msg).toContainText('bombo', { timeout: 8000 });
  await expect(msg).not.toContainText(/me convence|me llega|Aún no está/);   // un solo bombo: no hay veredicto
  await page.locator('#seq').dispatchEvent('pointerdown');
  await expect(tutor).toHaveClass(/plegado/);
  await tutor.click();
  await expect(tutor).not.toHaveClass(/plegado/);
  await tutor.locator('button', { hasText: '¿Te convence?' }).click();
  await expect(msg).toContainText('muy poco para opinar');
  await contexto.close();
});

test('tutor: al escuchar la vuelta entera, opina sobre esa versión', async ({ page }) => {
  await comoBanda(page);
  await page.goto('app.html?tutor=1&modo=beat');
  await page.waitForTimeout(600);
  for (const [f, s] of [['kick', 0], ['kick', 10], ['snare', 4], ['snare', 12], ['hh', 0], ['hh', 4], ['hh', 8], ['hh', 12]]) await page.click(`#seq .st[data-r="${f}"][data-s="${s}"]`);
  await page.waitForTimeout(3000);
  await page.click('#playDrums');
  await expect(page.locator('#tutor .tu-msg')).toContainText('Escuché la vuelta', { timeout: 20000 });
  await page.click('#playDrums');
});

test('tutor: la melodía que repite su gesto con otro final se reconoce', async ({ page }) => {
  await comoBanda(page);
  await page.goto('app.html?tutor=1&modo=lead');
  await page.waitForTimeout(600);
  const celda = (r, st) => page.locator(`#leadSeq .st[data-s="${st}"]`).nth(23 - r).click();
  for (const [r, st] of [[16, 0], [14, 1], [12, 2], [14, 4], [16, 8], [14, 9], [12, 10], [11, 12], [9, 14]]) await celda(r, st);
  await expect(page.locator('#tutor .tu-msg')).toContainText('con otro final', { timeout: 8000 });
});

test('tutor al mínimo para Schair: batería y guitarra', async ({ page }) => {
  await comoBanda(page, 'schair');
  await page.goto('app.html?tutor=1&modo=mezcla');   // una pestaña fuera del tutor de Schair: vuelve a la batería
  const pestanas = await page.locator('#modosTabs .mtab:visible').evaluateAll(ts => ts.map(t => t.dataset.m));
  expect(pestanas).toEqual(['beat', 'lead', 'guitarra', 'letra', 'mezcla']);   // Mezcla se queda: hay que poder oírlo junto
  await expect(page.locator('#modosTabs [data-m=beat]')).toHaveAttribute('aria-current', 'true');
  await page.click('#modosTabs [data-m=guitarra]');
  expect(await page.locator('#guitRasgueo .rg-cell.on').count()).toBe(0);   // sin rasgueo por defecto
  for (const id of ['#guitGenre', '#guitBand', '#guitSugs', '#guitRasgueoPresets']) await expect(page.locator(id)).toBeHidden();
  for (const id of ['#guitAnimo', '#guitBpm', '#guitCapo']) await expect(page.locator(id)).toBeVisible();
  await expect(page.locator('#guitRasgueo')).toBeVisible();
});

test('taller en celular: el instrumento queda arriba y se ven todas las pestañas', async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const page = await contexto.newPage();
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  const m = await page.evaluate(() => {
    const centro = document.querySelector('.grid > .center');
    const arriba = n => n.getBoundingClientRect().top + scrollY;
    return {
      instrumento: arriba(centro),
      // todo lo demás de la grilla (ajustes, registro…) debe quedar debajo del instrumento
      antesDelInstrumento: [...document.querySelectorAll('.grid > *')].filter(n => n !== centro && n.offsetParent && arriba(n) < arriba(centro)).map(n => n.id || n.className),
      ancho: document.documentElement.scrollWidth,
      pestanasFuera: [...document.querySelectorAll('#modosTabs .mtab')].filter(t => t.getBoundingClientRect().right > innerWidth + 1).length,
    };
  });
  expect(m.antesDelInstrumento).toEqual([]);
  expect(m.instrumento).toBeLessThan(900);
  expect(m.ancho).toBeLessThanOrEqual(375);
  expect(m.pestanasFuera).toBe(0);
  await contexto.close();
});

// El cuaderno: se escribe en el taller normal (transcribir rápido) y aparece igual en el tutor. Es de cada
// persona y se queda en este navegador: nunca entra en el proyecto ni en el .denavi.
const PAGINAS = [
  '# encabezado que no es tuyo', '', '2/7', '',
  'El viento merodea por las ventanas y techos del pueblo. El miedo a la nada es terrible.', '',
  '· EN LA SOLEDAD CRECE EL', 'RESENTIMIENTO', '',
  '(página de versos)', '',
  'Ella pide pensar', 'Conflictos que superar', 'No te voy a extrañar', 'Me voy a caminar', '',
  '(sin fecha)', '', 'I never know what you want from me', 'Just another night alone',
].join('\n');

test('el cuaderno se escribe en el taller, sigue en el tutor y no se mete en la maqueta', async ({ page }) => {
  const errores = vigilarErrores(page);
  await comoBanda(page);
  await page.goto('app.html?modo=letra');                    // taller normal, sin tutor
  await page.locator('.cua-box > summary').click();
  await page.locator('#cuadHoja').fill(PAGINAS);
  const resumen = page.locator('.cua-resumen');
  await expect(resumen).toContainText('3 entradas');         // se guarda y se lee solo, sin apretar nada
  await expect(resumen).toContainText('4 en verso');
  await expect(resumen).toContainText('1 con viñeta');       // la viñeta partida en dos líneas es una sola
  await expect(resumen).toContainText('Tu medida: 7');       // heptasílabos
  await expect(resumen).toContainText('en inglés');
  await expect(resumen).not.toContainText('encabezado');

  await page.goto('app.html?tutor=1&modo=letra');            // el mismo cuaderno, ahora en el tutor
  await page.locator('.cua-box > summary').click();
  await expect(page.locator('#cuadHoja')).toHaveValue(/merodea/);
  await expect(page.locator('.cua-resumen')).toContainText('3 entradas');

  // lo íntimo no viaja: ni en el autoguardado del taller ni en el del tutor (y por tanto tampoco en el .denavi)
  const fuga = await page.evaluate(() => {
    const dentro = t => t && (t.includes('merodea') || t.includes('RESENTIMIENTO'));
    return ['denavilab.autoguardado.tutor', 'denavilab.autoguardado'].some(k => dentro(localStorage.getItem(k)));
  });
  expect(fuga).toBe(false);
  expect(errores, errores.join('\n')).toEqual([]);
});

// El gesto: con el foco en un verso sale «cuaderno» y trae tus líneas; con una palabra seleccionada, tus rimas.
// En celular no hay botón: se mantiene apretado el verso.
test('el gesto trae tus líneas al verso y tus rimas a la palabra', async ({ page }) => {
  const errores = vigilarErrores(page);
  await comoBanda(page);
  await page.addInitScript(t => { try { localStorage.setItem('denavilab.cuaderno.rolando', t); } catch (e) {} }, PAGINAS);
  await page.goto('app.html?modo=letra');
  const verso = page.locator('.v-txt').first();
  await verso.click();
  await expect(page.locator('.cua-gesto')).toBeVisible();      // el gesto sale con el foco, no está siempre
  await page.locator('.cua-gesto').click();
  const pop = page.locator('.cua-pop');
  await expect(pop).toContainText('de tu cuaderno');
  await expect(pop).toContainText('EN LA SOLEDAD CRECE EL RESENTIMIENTO');   // lo que tú subrayaste, primero
  await page.keyboard.press('Enter');
  await expect(verso).toHaveValue(/SOLEDAD/);
  await expect(verso).toHaveClass(/del-cuaderno/);             // queda marcado de dónde vino
  await expect(pop).toBeHidden();
  await page.getByRole('button', { name: '+ verso' }).first().click();   // al repintar, la marca sigue: quedó en la letra, no en la pantalla
  await expect(page.locator('.v-txt').first()).toHaveClass(/del-cuaderno/);

  await verso.fill('Ella vuelve a pensar');                   // una palabra seleccionada pide otra cosa
  await verso.evaluate(n => { const i = n.value.indexOf('pensar'); n.setSelectionRange(i, i + 6); });
  await page.locator('.cua-gesto').click();
  await expect(pop).toContainText('riman con «pensar»');
  await pop.getByRole('button', { name: 'superar' }).click();
  await expect(verso).toHaveValue('Ella vuelve a superar');     // reemplaza la palabra, sin corregirte nada

  await verso.fill('Fue el refugio de mi vida');               // y cuando no hay con qué rimar, lo dice
  await verso.evaluate(n => { const i = n.value.indexOf('vida'); n.setSelectionRange(i, i + 4); });
  await page.locator('.cua-gesto').click();
  await expect(pop).toContainText('no tienes de dónde tirar');
  await page.keyboard.press('Escape');
  expect(errores, errores.join('\n')).toEqual([]);
});

test('en celular el gesto es mantener apretado el verso', async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  const page = await contexto.newPage();
  await comoBanda(page);
  await page.addInitScript(t => { try { localStorage.setItem('denavilab.cuaderno.rolando', t); } catch (e) {} }, PAGINAS);
  await page.goto('app.html?modo=letra');
  const verso = page.locator('.v-txt').first();
  await verso.scrollIntoViewIfNeeded();
  const caja = await verso.boundingBox();
  await page.mouse.move(caja.x + 40, caja.y + 10);
  await page.mouse.down(); await page.waitForTimeout(700); await page.mouse.up();
  await expect(page.locator('.cua-pop')).toBeVisible();
  await expect(page.locator('.cua-gesto')).toBeHidden();        // ningún botón en la fila: no cabe
  const cabe = await page.evaluate(() => { const p = document.querySelector('.cua-pop').getBoundingClientRect(); return p.left >= 8 && p.right <= innerWidth - 8; });
  expect(cabe).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await contexto.close();
});

// De dónde viene cada verso: la app cruza lo que escribes con tu cuaderno, aunque lo hayas escrito a mano,
// y avisa qué quedó sin usar en esa misma página.
test('el cuaderno reconoce de dónde viene un verso y qué quedó sin usar', async ({ page }) => {
  const errores = vigilarErrores(page);
  await comoBanda(page);
  const paginas = [
    '2/7', '', 'El viento merodea por las ventanas y techos del pueblo.',
    'Pero también siento que no avanzo, que damos un paso y retrocedemos tres.', '',
    '(sin fecha)', '', 'Yo sólo buscaba un poquito de amor.',
  ].join('\n');
  await page.addInitScript(t => { try { localStorage.setItem('denavilab.cuaderno.rolando', t); } catch (e) {} }, paginas);
  await page.goto('app.html?tutor=1&modo=letra');
  await page.locator('.v-txt').first().fill('Por cada paso que damos');   // escrito a mano, no traído del cuaderno
  await expect(page.locator('.tu-msg')).toContainText('sin usar', { timeout: 20000 });
  await expect(page.locator('.tu-msg')).toContainText('viento');          // lo que dejó atrás en esa misma entrada

  await page.locator('.cua-box > summary').click();                        // y en el resumen, las páginas que aún no dieron nada
  await expect(page.locator('.cua-resumen')).toContainText('Sin dar nada a esta letra todavía: sin fecha');
  expect(errores, errores.join('\n')).toEqual([]);
});

// El corte: la cabeza de tu verso hasta el verbo, con el complemento de otra página tuya. Y, si hay beat,
// cada opción dice si cabe en el compás a este tempo.
test('el corte cruza tu verso con tus páginas y mide el calce con el beat', async ({ page }) => {
  const errores = vigilarErrores(page);
  await comoBanda(page);
  const paginas = [
    '2/7', '', 'El viento merodea por las ventanas y techos del pueblo.', '',
    '· EN LA SOLEDAD CRECE EL RESENTIMIENTO', '',
    '(sin fecha)', '', 'Pasan los días y el recuerdo de su rostro.',
  ].join('\n');
  await page.addInitScript(t => { try { localStorage.setItem('denavilab.cuaderno.rolando', t); } catch (e) {} }, paginas);
  await page.goto('app.html?modo=beat');
  const preset = await page.$eval('#drumPreset', s => [...s.options].map(o => o.value).find(v => v && v !== 'Vacío'));
  await page.selectOption('#drumPreset', preset);                 // que haya un beat sonando debajo
  await page.click('#modosTabs [data-m=letra]');
  const verso = page.locator('.v-txt').first();
  await verso.fill('Ella borró un nombre en mi corazón');
  await verso.click();
  await page.locator('.cua-gesto').click();
  const pop = page.locator('.cua-pop');
  await expect(pop).toContainText('cortes · tu verso contra tus páginas');
  await expect(pop.locator('.cua-linea').first()).toContainText('Ella borró');   // la cabeza es tuya, el resto viene de otra página
  await expect(pop.locator('.cua-meta').first()).toContainText('compás');        // el calce con el beat
  const cortes = await pop.locator('.cua-linea').allInnerTexts();
  expect(cortes.every(t => t.split(/\s+/).length <= 11)).toBe(true);             // nada de frases interminables
  expect(cortes.some(t => /resentimiento|días|ventanas|rostro/i.test(t))).toBe(true);

  await pop.getByRole('button', { name: 'mis líneas enteras' }).click();         // el mismo gesto, el otro camino
  await expect(pop).toContainText('cabe en este verso');
  await page.keyboard.press('Escape');
  expect(errores, errores.join('\n')).toEqual([]);
});

// Lo que pidió la reseña de un maquetero: oír todo junto, deshacer de verdad, dejar la voz, swing a mano,
// casillas para el dedo y un transporte que no se pierda de vista.
test('deshacer y rehacer todo el trabajo, con atajo', async ({ page }) => {
  const errores = vigilarErrores(page);
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  const encendidas = () => page.evaluate(() => [...document.querySelectorAll('#seq .st')].filter(n => /(^| )on( |$)/.test(n.className)).length);
  await page.waitForTimeout(1400);                         // la primera foto del trabajo
  await page.evaluate(() => { const c = [...document.querySelectorAll('#seq .st')]; [0, 4, 8, 12].forEach(i => c[i] && c[i].click()); });
  await page.waitForTimeout(1000);
  expect(await encendidas()).toBe(4);
  await page.getByRole('button', { name: '↶ Deshacer' }).click();
  await expect.poll(encendidas).toBe(0);                   // vuelve el patrón anterior, no sólo la última casilla
  await page.getByRole('button', { name: '↷' }).click();
  await expect.poll(encendidas).toBe(4);
  await page.keyboard.press('Meta+z');                     // y con ⌘Z / Ctrl+Z
  await expect.poll(encendidas).toBe(0);
  expect(errores, errores.join('\n')).toEqual([]);
});

test('la nota de voz se graba, se guarda y viaja en el .denavi', async ({ page, context }) => {
  await context.grantPermissions(['microphone']);
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  await page.getByRole('button', { name: /Grabar una nota de voz/ }).click();
  await page.waitForTimeout(900);
  await page.getByRole('button', { name: '■ Detener' }).click();
  await expect(page.locator('.voz-audio')).toBeVisible();
  await expect(page.locator('.campo-voz .hint').last()).toContainText('Guardada con esta maqueta');
  const bytes = await descargar(page, () => page.click('#expProyecto'));
  const denavi = JSON.parse(bytes);
  expect(typeof denavi.voz).toBe('string');                // la melodía tarareada viaja con la maqueta
  expect(denavi.voz.startsWith('data:audio')).toBe(true);
  await expect(page.locator('.voz-audio')).toHaveAttribute('src', /^data:audio/);   // y se puede volver a escuchar ahí mismo

  // al bautizar la maqueta, la nota se va con ella y sigue ahí al recargar
  const preset = await page.$eval('#drumPreset', s => [...s.options].map(o => o.value).find(v => v && v !== 'Vacío'));
  await page.selectOption('#drumPreset', preset);
  await page.fill('#maquetaName', 'la del puente');
  await page.click('#saveMaqueta');
  await expect(page.locator('.campo-voz .cua-estado')).toContainText('«la del puente»');
  await page.waitForTimeout(4300);                          // que alcance a autoguardarse con su nombre
  await page.reload();
  await expect(page.locator('.campo-voz .cua-estado')).toContainText('«la del puente»');
  await expect(page.locator('.voz-audio')).toBeVisible();

  // y en otro navegador, abriendo el .denavi, la nota llega con la maqueta
  const otro = await page.context().browser().newContext();
  const p2 = await otro.newPage();
  await comoBanda(p2);
  await p2.goto('app.html?modo=beat');
  const tmp = require('path').join(require('os').tmpdir(), 'maqueta-con-voz.denavi');
  fs.writeFileSync(tmp, bytes);
  await p2.setInputFiles('#impProyecto', tmp);
  await expect(p2.locator('.voz-audio')).toBeVisible();
  await expect(p2.locator('.voz-audio')).toHaveAttribute('src', /^data:audio/);
  await otro.close();
});

test('la mezcla se puede bajar como audio', async ({ page }) => {
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  const preset = await page.$eval('#drumPreset', s => [...s.options].map(o => o.value).find(v => v && v !== 'Vacío'));
  await page.selectOption('#drumPreset', preset);
  await page.click('#modosTabs [data-m=mezcla]');
  const audio = await descargar(page, () => page.click('#grabMezcla'));
  expect(audio.length).toBeGreaterThan(2000);              // sirve para mandárselo a alguien sin la app
  await expect(page.locator('#mezclaInfo')).toContainText('Listo');
});

test('el swing está donde se programa el beat, y el transporte no se pierde de vista', async ({ page }) => {
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  await expect(page.locator('#swing')).toBeVisible();      // antes vivía escondido en el Secuenciador
  await page.locator('#swing').fill('30');
  await page.locator('#swing').dispatchEvent('input');
  await expect(page.locator('#swingVal')).toHaveText('30%');
  await expect(page.locator('#transporte')).toBeVisible();
  await expect(page.locator('.tr-tempo')).toContainText('swing 30%');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.locator('#transporte')).toBeInViewport();   // sigue ahí abajo del todo
});

test('en el teléfono las casillas del beat son para el dedo', async ({ browser }) => {
  const contexto = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await contexto.newPage();
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  const m = await page.evaluate(() => {
    const c = document.querySelector('#seq .st').getBoundingClientRect();
    const caja = document.querySelector('#seq').closest('.seq-scroll');
    return { ancho: Math.round(c.width), alto: Math.round(c.height), pagina: document.documentElement.scrollWidth, corre: caja.scrollWidth > caja.clientWidth + 4 };
  });
  expect(m.ancho).toBeGreaterThanOrEqual(38);
  expect(m.alto).toBeGreaterThanOrEqual(38);
  expect(m.corre).toBe(true);            // la rejilla se desliza de lado…
  expect(m.pagina).toBeLessThanOrEqual(390);   // …sin que la página entera se mueva
  await contexto.close();
});

// El pad sonaba filoso en los acordes altos: ahora pierde brillo a medida que sube y hay un registro elegible.
test('el registro del pad: suave por defecto, brillante si se sube una octava', async ({ page }) => {
  const errores = vigilarErrores(page);
  await comoBanda(page);
  await page.addInitScript(() => {                     // un analizador colgado de la salida, para medir el brillo
    const orig = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (dest, ...r) {
      const out = orig.call(this, dest, ...r);
      try { if (dest && this.context && dest === this.context.destination) {
        if (!window.__an || window.__an.context !== this.context) { window.__an = this.context.createAnalyser(); window.__an.fftSize = 8192; window.__an.smoothingTimeConstant = 0; }
        orig.call(this, window.__an); } } catch (e) {}
      return out; };
  });
  await page.goto('app.html?modo=pad');
  await expect(page.locator('#padOct')).toHaveValue('-1');        // de fábrica, el colchón
  await page.evaluate(() => { const g = [...document.querySelectorAll('#wheel g')].filter(n => n.querySelector('path')); [0, 5].forEach(i => g[i] && g[i].dispatchEvent(new MouseEvent('click', { bubbles: true }))); });
  const brillo = async () => page.evaluate(async () => {
    document.querySelector('#play').click();
    await new Promise(s => setTimeout(s, 500));
    const an = window.__an, N = an.frequencyBinCount, sr = an.context.sampleRate, buf = new Float32Array(N), ac = new Float64Array(N);
    for (let i = 0; i < 14; i++) { an.getFloatFrequencyData(buf); for (let k = 0; k < N; k++) ac[k] += Math.pow(10, buf[k] / 10); await new Promise(s => setTimeout(s, 45)); }
    document.querySelector('#play').click();
    const pot = Array.from(ac, v => v / 14), piso = Math.max(...pot) * 1e-5;
    let num = 0, den = 0;
    for (let k = 1; k < N; k++) { const f = k * sr / 2 / N, p = pot[k] < piso ? 0 : pot[k]; num += f * p; den += p; }
    return Math.round(num / den);
  });
  const grave = await brillo();
  await page.selectOption('#padOct', '1');
  const agudo = await brillo();
  expect(agudo).toBeGreaterThan(grave * 1.3);                     // subir una octava se oye más brillante
  expect(grave).toBeLessThan(700);                                // y lo de fábrica es un colchón, no un filo

  // el registro viaja con la maqueta y sale también en el MIDI
  const denavi = JSON.parse(await descargar(page, () => page.click('#expProyecto')));
  expect(denavi.musica.padOct).toBe(1);
  expect(errores, errores.join('\n')).toEqual([]);
});

// Tararear encima de lo que suena: la voz y la maqueta se mezclan por dentro (nunca por el aire),
// tope de 30 s y baja calidad, porque es un recordatorio y no una toma de estudio.
test('el tarareo se graba sobre la maqueta y queda con ella adentro', async ({ page, context }) => {
  const errores = vigilarErrores(page);
  await context.grantPermissions(['microphone']);
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  const preset = await page.$eval('#drumPreset', s => [...s.options].map(o => o.value).find(v => v && v !== 'Vacío'));
  await page.selectOption('#drumPreset', preset);
  const panel = page.locator('.campo-voz');
  await expect(panel.getByRole('button').first()).toHaveText(/nota de voz · 30 s/);
  await page.check('#vozConBase');
  await expect(panel.getByRole('button').first()).toHaveText(/tarareo · 30 s/);   // el botón dice lo que va a hacer

  const fuerza = async () => page.evaluate(async () => {        // cuánto suena el archivo y cuánto de eso es grave
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const b = await ac.decodeAudioData(await (await fetch(document.querySelector('.voz-audio').src)).arrayBuffer());
    const y = b.getChannelData(0), sr = b.sampleRate, N = 16384;
    let bajo = 0, total = 0, ventanas = 0;
    for (let v = 1; v <= 4; v++) {                              // varias ventanas repartidas, no una sola
      const o = Math.floor(y.length * v / 5) - N / 2; if (o < 0 || o + N > y.length) continue;
      ventanas++;
      for (let k = 1; k < N / 2; k++) {
        const f = k * sr / N; if (f > 5000) break;
        let re = 0, im = 0;
        for (let n = 0; n < N; n += 8) { const w = 0.5 - 0.5 * Math.cos(2 * Math.PI * n / N), a = 2 * Math.PI * f * n / sr;
          re += y[o + n] * w * Math.cos(a); im += y[o + n] * w * Math.sin(a); }
        const p = re * re + im * im; total += p; if (f < 220) bajo += p;
      }
    }
    bajo /= Math.max(1, ventanas); total /= Math.max(1, ventanas);
    let sum = 0, n2 = 0;
    for (let i = 0; i < y.length; i += 16) { sum += y[i] * y[i]; n2++; }
    const dur = b.duration; await ac.close();
    return { graves: bajo / total * 100, bajoAbs: bajo, rms: Math.sqrt(sum / n2), dur };
  });

  await panel.getByRole('button', { name: /Grabar/ }).click();
  await expect(panel.locator('.hint').last()).toContainText('Grabando sobre la maqueta');
  await expect(panel.locator('.hint').last()).toContainText('quedan');        // la cuenta atrás
  expect(await page.locator('#playMezcla').textContent()).toMatch(/Detener/); // la maqueta suena mientras grabas
  await page.waitForTimeout(4500);
  await panel.getByRole('button', { name: '■ Detener' }).click();
  await expect(panel.locator('.hint').last()).toContainText('la maqueta adentro');
  expect(await page.locator('#playMezcla').textContent()).toMatch(/Reproducir/); // y se detiene al terminar
  const conBase = await fuerza();

  await page.uncheck('#vozConBase');                            // la misma grabación, sin la base
  await panel.getByRole('button', { name: /Grabar/ }).click();
  await page.waitForTimeout(4500);
  await panel.getByRole('button', { name: '■ Detener' }).click();
  await expect(panel.locator('.hint').last()).toContainText('Guardada con esta maqueta');
  const soloVoz = await fuerza();

  expect(conBase.bajoAbs).toBeGreaterThan(soloVoz.bajoAbs * 2);  // el bombo de la maqueta quedó dentro del archivo
  expect(conBase.dur).toBeLessThan(31);                         // y nada pasa de medio minuto
  expect(errores, errores.join('\n')).toEqual([]);
});

// El panel de la nota quedaba a dos pantallas de scroll: grabar y escuchar se hacen desde la barra de abajo.
test('grabar y escuchar la nota desde la barra de transporte', async ({ page, context }) => {
  const errores = vigilarErrores(page);
  await context.grantPermissions(['microphone']);
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  const preset = await page.$eval('#drumPreset', s => [...s.options].map(o => o.value).find(v => v && v !== 'Vacío'));
  await page.selectOption('#drumPreset', preset);
  const rec = page.locator('.tr-rec'), oir = page.locator('.tr-oir');
  await expect(rec).toBeVisible();
  await expect(oir).toBeHidden();                       // todavía no hay nada que escuchar
  await page.check('#vozConBase');
  await expect(rec).toHaveText('● tararear');           // dice lo que va a hacer

  await rec.click();
  await expect(rec).toHaveText(/■ \d+ s/);              // cuenta atrás en la barra
  expect(await page.locator('#playMezcla').textContent()).toMatch(/Detener/);   // y la maqueta suena
  await page.waitForTimeout(2500);
  await rec.click();
  await expect(oir).toBeVisible();
  await oir.click();
  await expect(oir).toHaveText('■ tu nota');
  expect(await page.evaluate(() => { const a = document.querySelector('.voz-audio'); return !!a && !a.paused; })).toBe(true);
  await oir.click();
  await expect(oir).toHaveText('▶ tu nota');
  expect(errores, errores.join('\n')).toEqual([]);
});

// Las notas y la mezcla bajan en WAV, en la mínima calidad que todavía suena a música: 11.025 Hz, 16 bits, mono.
function cabeceraWav(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), txt = (o, n) => String.fromCharCode(...buf.subarray(o, o + n));
  return { riff: txt(0, 4), wave: txt(8, 4), formato: v.getUint16(20, true), canales: v.getUint16(22, true),
    hz: v.getUint32(24, true), bits: v.getUint16(34, true), segundos: v.getUint32(40, true) / (v.getUint32(24, true) * 2) };
}
test('la nota de voz y la mezcla bajan en WAV de baja calidad', async ({ page, context }) => {
  const errores = vigilarErrores(page);
  await context.grantPermissions(['microphone']);
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  const preset = await page.$eval('#drumPreset', s => [...s.options].map(o => o.value).find(v => v && v !== 'Vacío'));
  await page.selectOption('#drumPreset', preset);
  await page.locator('.tr-rec').click();
  await page.waitForTimeout(3000);
  await page.locator('.tr-rec').click();
  await expect(page.locator('.tr-oir')).toBeVisible();

  const nota = await descargar(page, () => page.locator('.campo-voz').getByTitle('bajar la nota como WAV').click());
  const n = cabeceraWav(nota);
  expect([n.riff, n.wave, n.formato, n.canales, n.hz, n.bits]).toEqual(['RIFF', 'WAVE', 1, 1, 11025, 16]);
  expect(n.segundos).toBeGreaterThan(2);                          // dura lo que se grabó
  expect(n.segundos).toBeLessThan(5);
  expect(nota.length).toBeLessThan(n.segundos * 23000);          // ~21 kB por segundo, no más

  await page.click('#modosTabs [data-m=mezcla]');
  const mezcla = await descargar(page, () => page.click('#grabMezcla'));
  const m = cabeceraWav(mezcla);
  expect([m.riff, m.wave, m.canales, m.hz, m.bits]).toEqual(['RIFF', 'WAVE', 1, 11025, 16]);
  await expect(page.locator('#mezclaInfo')).toContainText('WAV');
  expect(errores, errores.join('\n')).toEqual([]);
});

// El hi-hat cerrado y el abierto son el mismo platillo en casi cualquier caja de ritmos real (808, 909, la D1
// que emula el taller): se chocan entre sí y no pueden sonar juntos en el mismo paso.
test('el hi-hat cerrado y el abierto se chocan en el mismo paso', async ({ page }) => {
  const errores = vigilarErrores(page);
  await comoBanda(page);
  await page.goto('app.html?modo=beat');
  await page.click('button[data-r="hh"][data-s="0"]');
  await expect(page.locator('button[data-r="hh"][data-s="0"]')).toHaveClass(/on/);
  await page.click('button[data-r="oh"][data-s="0"]');
  await expect(page.locator('button[data-r="oh"][data-s="0"]')).toHaveClass(/on/);
  await expect(page.locator('button[data-r="hh"][data-s="0"]')).not.toHaveClass(/on/);   // el cerrado se apagó solo
  expect(errores, errores.join('\n')).toEqual([]);
});

// life: el prototipo jugable de Denavi: Life (juego/), publicado como tercer proyecto del sitio desde site/life/
// (se genera con `npm run twine:sitio` dentro de juego/). Que cargue sin errores, con sus imágenes, y que empiece una vida.
test('life: el prototipo carga con su portada, muestra la pieza y empieza una vida', async ({ page }) => {
  const errores = vigilarErrores(page);
  const faltantes = [];
  page.on('response', r => { if (r.status() >= 400 && r.url().includes('/life/')) faltantes.push(r.url()); });
  await page.goto('life/');
  await expect(page).toHaveTitle(/Denavi: Life/);
  await expect(page.locator('.portada img')).toBeVisible();          // la pantalla de entrada (pasa sola a Inicio; un clic la salta)
  await page.locator('.portada').click();
  await expect(page.locator('img[alt="La pieza"]')).toBeVisible();
  await page.getByRole('button', { name: 'Empezar una vida' }).click();
  await expect(page.locator('.prologo')).toBeVisible();  // el prólogo (DISENO_ORIENTACION §2)
  await page.getByRole('button', { name: 'Empezar', exact: true }).click();
  await expect(page.locator('.escena img')).toBeVisible();
  await expect(page.getByText(/Semana del 7 de diciembre de 2026/)).toBeVisible();
  expect(faltantes, faltantes.join('\n')).toEqual([]);
  expect(errores, errores.join('\n')).toEqual([]);
});
