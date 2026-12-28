import test from 'node:test';
import assert from 'node:assert/strict';
import * as J from '../publico/juego.js';
import * as M from '../publico/mazos.js';

function mesa(tema, cartas) {
  const p = J.nuevaPartida(); J.configurar(p, { tema });
  cartas.forEach((_, i) => J.agregar(p, 'j' + i, 'Jugador ' + i));
  J.empezar(p); cartas.forEach((c, i) => { p.jugadores[i].carta = c; }); p.fase = 'turno';
  return p;
}
const todos = (p, v) => p.jugadores.forEach((j, i) => { if (p.fase === 'voto' && i !== p.turno) J.votar(p, j.id, v); });

for (const [k, t] of Object.entries(M.TEMAS)) if (t.mazo?.length) test('mazo completo: ' + k, () => {
  assert.ok(t.mazo.length >= 45);
  assert.equal(new Set(t.mazo.map(c => c.nombre)).size, t.mazo.length);
  for (const c of t.mazo) { assert.equal(typeof c.ficha, 'string', c.nombre); assert.ok(c.nombre.length <= 32); for (const f of [c.nombre, ...c.otras]) assert.ok(M.coincide(k, c.nombre, f), f); }
});
test('el arriesgo no confunde cartas parecidas', () => {
  const p = mesa('paises', ['Australia', 'Austria']);
  J.arriesgar(p, 'j0', 'austria'); assert.equal(p.ultimo.r, 'no'); J.arriesgar(p, 'j1', 'autria'); assert.equal(p.ultimo.r, 'si');
});
test('pistas: tres por carta, usan el turno y no existen con numeros', () => {
  const p = mesa('historia', ['Nikola Tesla', 'Platón']); const dichas = [];
  for (let i = 0; i < 3; i++) { J.pista(p, 'j0'); dichas.push(p.ultimo.texto); assert.equal(p.turno, 1); J.saltar(p, 'j1'); }
  assert.deepEqual(dichas, ['Empieza con N', 'Son 2 palabras y 11 letras', 'Termina con A']); assert.throws(() => J.pista(p, 'j0'), J.Aviso);
  const r = mesa('argentina', ['El bandoneón', 'El mate']); J.pista(r, 'j0'); assert.equal(r.ultimo.texto, 'Empieza con B');
  const q = mesa('dolares', [5, 10]); assert.throws(() => J.pista(q, 'j0'), J.Aviso);
});
test('todas las categorias estan en un grupo', () => assert.deepEqual(M.GRUPOS.flatMap(g => g[1]).sort(), Object.keys(M.TEMAS).sort()));
test('reconoce nombres con errores y apodos', () => {
  for (const [k, n, t] of [['historia', 'Nikola Tesla', 'tesla'], ['historia', 'Nikola Tesla', 'nicola tesla'], ['futbol', 'Kylian Mbappé', 'mbape'], ['musica', 'AC/DC', 'ac dc'], ['musica', 'The Beatles', 'los beatles'], ['musica', "Guns N' Roses", 'Guns and Roses']])
    assert.ok(M.coincide(k, n, t, true), t);
  assert.ok(!M.coincide('futbol', 'Diego Maradona', 'messi', true));
});
test('personajes: acertar por pregunta, fallar con otro del mazo y votar lo desconocido', () => {
  const p = mesa('historia', ['Nikola Tesla', 'Cleopatra', 'Napoleón Bonaparte']);
  J.preguntar(p, 'j0', '¿Fue político?'); todos(p, 'no'); assert.equal(p.turno, 1);
  J.arriesgar(p, 'j1', 'evita'); assert.equal(p.ultimo.r, 'no'); assert.equal(p.turno, 2);
  J.arriesgar(p, 'j2', 'el petiso corso'); assert.equal(p.fase, 'voto'); todos(p, 'si');
  assert.equal(p.jugadores[2].puesto, 1); assert.equal(p.turno, 0);
  J.preguntar(p, 'j0', '¿Soy Tesla?'); assert.equal(p.fase, 'fin'); assert.equal(p.jugadores[0].puesto, 2);
});
test('arriesgo votado que no: pasa el turno', () => {
  const p = mesa('propio', ['La abuela Marta', 'Un mate']);
  J.arriesgar(p, 'j0', 'el perro'); todos(p, 'nose'); assert.equal(p.ultimo.r, 'no'); assert.equal(p.turno, 1); assert.equal(p.jugadores[0].puesto, null);
});
test('dolares: se pregunta por cosas y se arriesga un monto', () => {
  const p = mesa('dolares', [1e6, 50]);
  assert.throws(() => J.preguntar(p, 'j0', '¿Es mayor que 100?'), J.Aviso); assert.equal(p.turno, 0);
  J.preguntar(p, 'j0', '¿Me alcanza para una casa?'); todos(p, 'si'); assert.equal(p.ultimo.r, 'si'); assert.equal(p.turno, 1);
  assert.throws(() => J.arriesgar(p, 'j1', 51), J.Aviso);
  J.arriesgar(p, 'j1', 100); J.arriesgar(p, 'j0', 1e6); assert.equal(p.fase, 'fin');
  assert.deepEqual([500, 2e4, 1e6, 1e7, 1e9].map(M.dolares), ['US$ 500', 'US$ 20.000', 'US$ 1 millón', 'US$ 10 millones', 'US$ 1.000 millones']);
});
test('mazo propio: siempre escriben ellos y la vista no filtra', () => {
  const p = J.nuevaPartida(); J.agregar(p, 'a', 'Ana'); J.agregar(p, 'b', 'Beto'); J.configurar(p, { tema: 'propio' }); J.configurar(p, { modo: 'azar' });
  assert.equal(p.modo, 'elegir'); J.empezar(p); J.elegir(p, 'a', 'Dato secreto'); J.elegir(p, 'b', 'Un mate');
  assert.ok(!JSON.stringify(J.vista(p, 'b')).includes('secreto')); assert.ok(JSON.stringify(J.vista(p, 'a')).includes('secreto'));
});
test('todas las categorias reparten cartas distintas a diez jugadores, varias veces', () => {
  for (const tema of Object.keys(M.TEMAS)) {
    const p = J.nuevaPartida(); for (let i = 0; i < 10; i++) J.agregar(p, 'x' + i, 'N' + i); J.configurar(p, { tema });
    for (let r = 0; r < 12; r++) { J.empezar(p); J.completarCartas(p); assert.equal(new Set(p.jugadores.map(j => j.carta)).size, 10, tema); p.fase = 'sala'; }
  }
  const p = J.nuevaPartida(); J.configurar(p, { tema: '__proto__' }); J.configurar(p, { tema: 'toString' }); assert.equal(p.tema, 'numeros');
});
