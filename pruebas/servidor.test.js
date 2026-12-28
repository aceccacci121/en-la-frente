import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import WebSocket from 'ws';
import { crearServidor } from '../servidor.js';

function cliente(puerto) {
  const ws = new WebSocket(`ws://127.0.0.1:${puerto}/ws`);
  const c = { ws, crudos: [], cola: [], espera: [], mandar: m => ws.send(JSON.stringify(m)),
    hasta: f => new Promise((ok, mal) => {
      const i = c.cola.findIndex(f);
      if (i >= 0) return ok(c.cola.splice(0, i + 1).at(-1));
      const reloj = setTimeout(() => mal(new Error('no llego: ' + f)), 3000);
      c.espera.push({ f, ok: m => { clearTimeout(reloj); ok(m); } });
    }) };
  ws.on('message', d => {
    c.crudos.push(String(d)); const m = JSON.parse(d); c.cola.push(m);
    const i = c.espera.findIndex(e => e.f(m));
    if (i >= 0) { c.cola = []; c.espera.splice(i, 1)[0].ok(m); }
  });
  return once(ws, 'open').then(() => c);
}

test('partida virtual completa, sin filtrar la carta propia, con reconexion', async t => {
  const s = crearServidor(); s.http.listen(0); await once(s.http, 'listening');
  t.after(() => { s.wss.clients.forEach(w => w.terminate()); s.http.close(); });
  const puerto = s.http.address().port;
  const ana = await cliente(puerto), beto = await cliente(puerto);
  ana.mandar({ t: 'crear', nombre: 'Ana' });
  const { sala, token } = await ana.hasta(m => m.t === 'entraste');
  beto.mandar({ t: 'entrar', sala: 'AAAA', nombre: 'Beto' });
  await beto.hasta(m => m.t === 'aviso');
  beto.mandar({ t: 'entrar', sala: sala.toLowerCase(), nombre: 'Beto' });
  await beto.hasta(m => m.t === 'estado');
  beto.mandar({ t: 'empezar' }); await beto.hasta(m => m.t === 'aviso');
  ana.mandar({ t: 'empezar' });
  const a = await ana.hasta(m => m.fase === 'turno'), b = await beto.hasta(m => m.fase === 'turno');
  const suya = v => v.jugadores.find(j => j.id === v.yo).carta, ajena = v => v.jugadores.find(j => j.id !== v.yo).carta;
  assert.equal(suya(a), null); assert.equal(suya(b), null); assert.ok(ajena(a) && ajena(b));
  beto.mandar({ t: 'preguntar', texto: '¿Es par?' }); await beto.hasta(m => m.t === 'aviso');

  ana.ws.close(); await beto.hasta(m => m.t === 'estado' && m.jugadores[0].conectado === false);
  const ana2 = await cliente(puerto);
  ana2.mandar({ t: 'volver', sala, token });
  assert.equal(suya(await ana2.hasta(m => m.fase === 'turno')), null);
  ana2.mandar({ t: 'preguntar', texto: '¿Es mayor que 0?' });
  await beto.hasta(m => m.fase === 'voto'); beto.mandar({ t: 'votar', voto: 'si' });
  await ana2.hasta(m => m.ultimo?.r === 'si');
  for (const crudo of [...ana.crudos, ...ana2.crudos]) { const m = JSON.parse(crudo); if (m.t === 'estado') assert.equal(suya(m), null); }
  beto.mandar({ t: 'arriesgar', numero: (ajena(a) % 100) + 1 });
  await ana2.hasta(m => m.fase === 'turno' && m.turno === m.yo);
  ana2.mandar({ t: 'arriesgar', numero: ajena(b) });
  const fin = await ana2.hasta(m => m.fase === 'fin');
  assert.equal(fin.jugadores[0].puesto, 1); assert.equal(suya(fin), ajena(b));
});

test('no sirve archivos de afuera de publico', async t => {
  const s = crearServidor(); s.http.listen(0); await once(s.http, 'listening'); t.after(() => s.http.close());
  const base = `http://127.0.0.1:${s.http.address().port}`;
  assert.equal((await fetch(base + '/%2e%2e%2fpackage.json')).status, 404);
  assert.equal((await fetch(base + '/package.json')).status, 404);
  assert.equal(await (await fetch(base + '/salud')).text(), 'ok');
});
