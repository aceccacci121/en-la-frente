import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import WebSocket from 'ws';
import { crearContador } from '../contador.js';
import { crearServidor } from '../servidor.js';

const espera = async f => { for (let i = 0; i < 100; i++) { if (await f()) return; await new Promise(r => setTimeout(r, 20)); } assert.fail('no llego'); };

test('ordena las categorias y separa los modos', async () => {
  const c = crearContador();
  c.partida('futbol', 'local'); c.partida('animales', 'virtual'); c.partida('animales', 'local');
  assert.equal(c.partida('inventada', 'local'), false);
  assert.equal(c.partida('toString', 'local'), false);
  assert.equal(c.partida('futbol', 'otro'), false);
  await espera(async () => (await c.ranking()).partidas === 3);
  const r = await c.ranking();
  assert.deepEqual([r.local, r.virtual], [2, 1]);
  assert.deepEqual(r.categorias.slice(0, 2).map(x => [x.nombre, x.partidas]), [['Animales', 2], ['Futbolistas', 1]]);
  assert.equal(r.categorias.length, 22);
});

test('Abacus: crea claves, reintenta lo que fallo y no pierde ni duplica', async () => {
  const n = {}; let caido = true, lecturas = 0;
  const c = crearContador('juego.example', async url => {
    const [, accion, espacio, clave] = new URL(url).pathname.split('/');
    assert.equal(espacio, 'juego.example'); assert.match(clave, /^[A-Za-z0-9_.-]{3,64}$/);
    if (caido) return new Response('', { status: 429 });
    if (accion === 'hit') { n[clave] = (n[clave] ?? 0) + 1; return Response.json({ value: n[clave] }); }
    lecturas++;
    return clave in n ? Response.json({ value: n[clave] }) : Response.json({ error: 'Key not found' }, { status: 404 });
  });
  c.partida('dolares', 'virtual');
  await c.reintentar();
  await assert.rejects(c.ranking());
  caido = false;
  await c.reintentar();
  assert.deepEqual(n, { 'modo-virtual': 1, 'tema-dolares': 1 });
  assert.equal((await c.ranking()).categorias[0].tema, 'dolares');
  assert.ok(lecturas <= 28, 'entra en el limite de 30 pedidos cada 10 segundos');
  caido = true;
  assert.equal((await c.ranking()).partidas, 1);
});

test('el servidor cuenta partidas locales y virtuales', async t => {
  const s = crearServidor(); s.http.listen(0); await once(s.http, 'listening');
  t.after(() => { s.wss.clients.forEach(w => w.terminate()); s.http.close(); });
  const base = `http://127.0.0.1:${s.http.address().port}`;
  const local = tema => fetch(base + '/partida', { method: 'POST', body: tema }).then(r => r.status);
  assert.equal(await local('comidas'), 204);
  assert.equal(await local('cualquiera'), 400);
  assert.equal((await fetch(base + '/partida')).status, 405);

  const abrir = async m => { const ws = new WebSocket(base.replace('http', 'ws') + '/ws'); const oir = []; ws.on('message', d => oir.push(JSON.parse(d))); await once(ws, 'open'); ws.send(JSON.stringify(m)); await espera(() => oir.some(x => x.t === 'entraste')); return { ws, oir }; };
  const ana = await abrir({ t: 'crear', nombre: 'Ana' });
  ana.ws.send('{"t":"empezar"}'); // sola no puede: no cuenta
  await espera(() => ana.oir.some(x => x.t === 'aviso'));
  const beto = await abrir({ t: 'entrar', sala: ana.oir.find(x => x.t === 'entraste').sala, nombre: 'Beto' });
  beto.ws.send('{"t":"empezar"}'); // no es el anfitrion: no cuenta
  await espera(() => beto.oir.some(x => x.t === 'aviso'));
  ana.ws.send('{"t":"empezar"}');
  await espera(() => ana.oir.some(x => x.fase === 'turno'));
  const r = await (await fetch(base + '/ranking.json')).json();
  assert.deepEqual([r.partidas, r.local, r.virtual], [2, 1, 1]);
  assert.match(await (await fetch(base + '/ranking')).text(), /más jugadas/);

  const estados = []; for (let i = 0; i < 10; i++) estados.push(await local('comidas'));
  assert.equal(estados.at(-1), 429);
});
