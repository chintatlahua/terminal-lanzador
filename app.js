// Lanzador de la Terminal: enciende tu Codespace (GitHub) y abre la Terminal. No guarda nada fuera de esta tablet.
(() => {
  'use strict';
  const CFG = { repo: 'chintatlahua/terminal', port: 3000, pollMs: 3000, maxWaitMs: 5 * 60_000, settleMs: 20_000 };
  const q = new URLSearchParams(location.search);
  if (q.get('settle')) CFG.settleMs = Math.max(0, Number(q.get('settle')) * 1000 || 0);   // solo para pruebas
  if (q.get('poll')) CFG.pollMs = Math.max(50, Number(q.get('poll')) || CFG.pollMs);
  const $ = id => document.getElementById(id);
  const KEY = 'tl.token.v1';
  const store = {
    get() { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } },
    set(v) { try { localStorage.setItem(KEY, v); } catch { /* sin almacenamiento */ } },
    del() { try { localStorage.removeItem(KEY); } catch { /* nada */ } },
  };
  let token = store.get(), cs = null, busy = false, timer = null;

  const say = (t, bad = false) => { const m = $('msg'); m.textContent = t; m.className = 'msg' + (bad ? ' bad' : ''); };
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const LABEL = { Available: ['Encendido', 'ok'], Shutdown: ['Apagado', 'idle'], Starting: ['Encendiendo…', 'busy'], Queued: ['En cola…', 'busy'], Provisioning: ['Preparando…', 'busy'], Created: ['Creado, encendiendo…', 'busy'], Awaiting: ['Esperando…', 'busy'], ShuttingDown: ['Apagándose…', 'busy'], Failed: ['Falló', 'bad'], Unavailable: ['No disponible', 'bad'], Archived: ['Archivado', 'idle'] };
  const urlOf = c => `https://${c.name}-${CFG.port}.app.github.dev/`;

  class ApiError extends Error { constructor(status, body) { super(`HTTP ${status}`); this.status = status; this.body = body; } }
  async function api(path, method = 'GET') {
    let r;
    try { r = await fetch('https://api.github.com' + path, { method, headers: { Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token } }); }
    catch { throw new ApiError(0, 'sin conexión'); }
    if (!r.ok) { let b = ''; try { b = (await r.json()).message || ''; } catch { /* sin cuerpo */ } throw new ApiError(r.status, b); }
    try { return await r.json(); } catch { return {}; }
  }
  const explain = e => {
    if (!(e instanceof ApiError)) return 'Algo falló: ' + (e && e.message ? e.message : e);
    if (e.status === 0) return 'No hay conexión con GitHub. Revisa tu internet e intenta otra vez.';
    if (e.status === 401) return 'GitHub no aceptó el token (inválido o caducado). Cámbialo con «Cambiar o quitar el token».';
    if (e.status === 403 || e.status === 404) return 'El token no tiene permiso para los Codespaces de ' + CFG.repo + '. Revisa sus permisos (Codespaces: lectura y «lifecycle admin»). GitHub dijo: ' + (e.body || e.status);
    return `GitHub respondió ${e.status}: ${e.body || 'error'}`;
  };

  function show(view) { $('setup').hidden = view !== 'setup'; $('home').hidden = view !== 'home'; }
  function paint() {
    const [txt, kind] = cs ? (LABEL[cs.state] || [cs.state, 'idle']) : ['Sin Codespace', 'bad'];
    $('state').textContent = txt; $('name').textContent = cs ? cs.name : '';
    $('dot').className = 'dot ' + (kind === 'idle' ? '' : kind);
    $('go').disabled = busy || !cs;
    $('go').textContent = cs && cs.state === 'Available' ? 'Abrir la Terminal' : 'Encender y abrir';
    $('open').hidden = !cs || cs.state !== 'Available' || !busy;
    $('stop').hidden = !cs || cs.state !== 'Available' || busy;
  }
  async function load() {
    say('');
    if (!token) { show('setup'); return; }
    show('home'); $('state').textContent = 'Consultando…';
    try {
      const j = await api('/user/codespaces?per_page=100');
      const mine = (j.codespaces || []).filter(c => c.repository && c.repository.full_name === CFG.repo);
      mine.sort((a, b) => String(b.last_used_at || '').localeCompare(String(a.last_used_at || '')));
      cs = mine[0] || null;
      if (!cs) say(`No encuentro un Codespace de ${CFG.repo}. Créalo una vez desde GitHub y vuelve aquí.`, true);
    } catch (e) { cs = null; say(explain(e), true); }
    paint();
  }
  async function refreshCs() { const c = await api('/user/codespaces/' + encodeURIComponent(cs.name)); cs = { ...cs, ...c }; paint(); return cs; }

  function openTerminal() { location.href = urlOf(cs); }
  async function go() {
    if (!cs || busy) return;
    busy = true; paint();
    try {
      if (cs.state === 'Available') { say('Abriendo la Terminal…'); openTerminal(); return; }
      if (cs.state !== 'Starting' && cs.state !== 'Queued' && cs.state !== 'Provisioning') { say('Encendiendo el Codespace…'); await api('/user/codespaces/' + encodeURIComponent(cs.name) + '/start', 'POST'); }
      const t0 = Date.now();
      for (;;) {
        await sleep(CFG.pollMs);
        await refreshCs();
        const secs = Math.round((Date.now() - t0) / 1000);
        if (cs.state === 'Available') break;
        if (cs.state === 'Failed' || cs.state === 'Unavailable') throw new Error('El Codespace no pudo encender (' + cs.state + '). Intenta otra vez o míralo en github.com/codespaces.');
        if (Date.now() - t0 > CFG.maxWaitMs) throw new Error('Tardó demasiado en encender. Pulsa «Actualizar» en un momento.');
        say(`Encendiendo… ${secs} s`);
      }
      // «Encendido» no significa que la Terminal ya haya arrancado dentro: se espera un momento antes de abrir.
      let left = Math.ceil(CFG.settleMs / 1000);
      $('open').hidden = false;
      while (left > 0) { say(`Listo. Arrancando la Terminal… se abre en ${left} s`); await sleep(1000); left -= 1; }
      say('Abriendo la Terminal…'); openTerminal();
    } catch (e) { say(explain(e) || '', true); }
    finally { busy = false; paint(); }
  }
  async function stop() {
    if (!cs || busy || !confirm('¿Apagar el Codespace? La Terminal en línea dejará de estar disponible hasta que lo vuelvas a encender.')) return;
    busy = true; paint();
    try { await api('/user/codespaces/' + encodeURIComponent(cs.name) + '/stop', 'POST'); say('Apagando…'); await sleep(CFG.pollMs); await refreshCs(); say('Listo: se está apagando.'); }
    catch (e) { say(explain(e), true); } finally { busy = false; paint(); }
  }

  $('save').addEventListener('click', () => { const v = $('tok').value.trim(); if (!v) { say('Pega el token primero.', true); return; } token = v; store.set(v); $('tok').value = ''; load(); });
  $('go').addEventListener('click', go);
  $('open').addEventListener('click', () => { if (cs) openTerminal(); });
  $('stop').addEventListener('click', stop);
  $('refresh').addEventListener('click', () => { if (!busy) load(); });
  $('forget').addEventListener('click', () => { if (!confirm('¿Quitar el token de esta tablet?')) return; store.del(); token = ''; cs = null; say(''); show('setup'); });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { /* sin instalación offline */ });
  void timer; load();
})();
