import test from 'node:test';
import assert from 'node:assert/strict';
import * as J from '../publico/juego.js';

const casos = [
  ['¿Está entre el 1 y el 25?', [1, 25], [26]], ['¿el número está entre 10 y 20?', [10, 20], [9, 21]],
  ['¿Es mayor que 50?', [51], [50]], ['es menor a cincuenta', [49], [50]], ['¿Es mayor o igual que 50?', [50], [49]],
  ['¿Es par?', [2], [3]], ['mi número es impar', [3], [2]], ['¿Es un número primo?', [2, 97], [1, 91]],
  ['¿Es múltiplo de 3?', [9], [10]], ['¿Es múltiplo de tres?', [9], [10]], ['¿Termina en 5?', [35], [53]],
  ['¿Empieza con 7?', [7, 71], [17]], ['¿Tiene un 7?', [17, 70], [18]], ['¿Tiene dos cifras?', [10, 99], [9, 100]],
  ['¿Es de una cifra?', [9], [10]], ['¿Es mayor que treinta y cinco?', [36], [35]], ['¿Es el 50?', [50], [51]], ['¿Es más de 10?', [11], [10]],
];
for (const [q, si, no] of casos) test('entiende ' + q, () => {
  const r = J.interpretar(q);
  assert.ok(r, 'no la entendio');
  for (const n of si) assert.equal(J.cumple(r, n), true, `${n} deberia ser si`);
  for (const n of no) assert.equal(J.cumple(r, n), false, `${n} deberia ser no`);
});
for (const q of ['¿Es par y mayor que 50?', '¿No es par?', '¿Es mi edad?', '¿Es múltiplo de 0?', '¿Es par o primo?', '', 'constructor'])
  test('no adivina con ' + q, () => assert.equal(J.interpretar(q), null));

function mesa(cartas, ritmo = 'no') {
  const p = J.nuevaPartida();
  J.configurar(p, { ritmo });
  cartas.forEach((_, i) => J.agregar(p, 'j' + i, 'Jugador ' + i));
  J.empezar(p);
  cartas.forEach((c, i) => { p.jugadores[i].carta = c; });
  return p;
}

test('con si sigue, con no pasa', () => {
  const p = mesa([50, 7, 9]);
  J.preguntar(p, 'j0', '¿Es par?'); J.votar(p, 'j1', 'si'); assert.equal(p.fase, 'voto'); J.votar(p, 'j2', 'si');
  assert.equal(p.turno, 0);
  J.preguntar(p, 'j0', '¿Es mayor que 60?'); J.votar(p, 'j1', 'no'); J.votar(p, 'j2', 'no');
  assert.equal(p.turno, 1);
  assert.deepEqual([J.posibles(100, p.jugadores[0].historial)[0], J.posibles(100, p.jugadores[0].historial).at(-1)], [2, 60]);
});
test('hasta adivinar: sigue con no y al arriesgar mal, y gana el de menos intentos', () => {
  const p = mesa([50, 7, 9], 'adivinar');
  J.preguntar(p, 'j0', '¿Es impar?'); J.votar(p, 'j1', 'no'); J.votar(p, 'j2', 'no'); assert.equal(p.turno, 0);
  J.arriesgar(p, 'j0', 48); assert.equal(p.turno, 0);
  J.arriesgar(p, 'j0', 50); assert.equal(p.turno, 1);
  J.arriesgar(p, 'j1', 7); assert.equal(p.turno, 2); assert.equal(p.fase, 'turno');
  J.saltar(p, 'j2'); assert.equal(p.turno, 2, 'queda uno solo');
  J.arriesgar(p, 'j2', 9); assert.equal(p.fase, 'fin');
  assert.deepEqual(p.jugadores.map(j => j.puesto), [3, 1, 1]);
});
test('hasta adivinar: si se va el ultimo que faltaba, termina', () => {
  const p = mesa([50, 7, 9], 'adivinar'); J.arriesgar(p, 'j0', 50); J.arriesgar(p, 'j1', 7); J.quitar(p, 'j2'); assert.equal(p.fase, 'fin');
});
test('de a tres preguntas', () => {
  const p = mesa([50, 7], 'tres');
  for (const q of ['¿Es impar?', '¿Es primo?']) { J.preguntar(p, 'j0', q); J.votar(p, 'j1', 'no'); assert.equal(p.turno, 0); }
  J.preguntar(p, 'j0', '¿Da suerte?'); J.votar(p, 'j1', 'nose'); assert.equal(p.turno, 0);
  J.preguntar(p, 'j0', '¿Es par?'); J.votar(p, 'j1', 'si'); assert.equal(p.turno, 1); assert.equal(p.hechas, 0);
});
test('corrige un voto equivocado', () => {
  const p = mesa([50, 7]);
  J.preguntar(p, 'j0', '¿Es par?'); J.votar(p, 'j1', 'no');
  assert.equal(p.ultimo.r, 'si'); assert.equal(p.ultimo.corregida, true);
});
test('pregunta libre: decide la mayoria y el empate es no se', () => {
  const p = mesa([50, 7, 9]);
  J.preguntar(p, 'j0', '¿Es un número de la suerte?'); J.votar(p, 'j1', 'no'); J.votar(p, 'j2', 'si');
  assert.equal(p.ultimo.r, 'nose'); assert.equal(p.turno, 0);
});
test('arriesgar, puestos y final', () => {
  const p = mesa([50, 7, 9]);
  J.arriesgar(p, 'j0', 50); assert.equal(p.jugadores[0].puesto, 1); assert.equal(p.turno, 1);
  J.arriesgar(p, 'j1', 8); assert.equal(p.turno, 2);
  J.arriesgar(p, 'j2', 10); assert.equal(p.turno, 1, 'saltea al que ya adivino');
  J.preguntar(p, 'j1', '¿Es el 7?'); assert.equal(p.fase, 'fin'); assert.equal(p.jugadores[1].puesto, 2);
});
test('la vista nunca trae la carta propia', () => {
  const p = mesa([50, 7]);
  assert.equal(J.vista(p, 'j0').jugadores[0].carta, null); assert.equal(J.vista(p, 'j0').jugadores[1].carta, 7);
});
test('se va el del turno', () => { const p = mesa([1, 2, 3]); J.quitar(p, 'j0'); assert.equal(p.turno, 1); J.quitar(p, 'j1'); assert.equal(p.fase, 'fin'); });
test('se desconecta el unico que faltaba votar', () => {
  const p = mesa([50, 7, 9]); J.preguntar(p, 'j0', '¿Es par?'); J.votar(p, 'j1', 'si'); J.conexion(p, 'j2', false);
  assert.equal(p.fase, 'turno');
});
test('elegir entre todos', () => {
  const p = J.nuevaPartida(); J.agregar(p, 'a', 'Ana'); J.agregar(p, 'b', 'Beto'); J.configurar(p, { max: 20, modo: 'elegir' }); J.empezar(p);
  assert.throws(() => J.elegir(p, 'a', 21), J.Aviso);
  J.elegir(p, 'a', 5); assert.equal(p.fase, 'elegir');
  assert.ok(!JSON.stringify(J.vista(p, 'b')).includes('"carta":5'));
  J.elegir(p, 'b', 5); assert.equal(p.fase, 'turno'); assert.equal(p.jugadores[1].carta, 5);
});
test('diez jugadores con cartas distintas', () => {
  const p = J.nuevaPartida(); J.configurar(p, { max: 20 }); for (let i = 0; i < 10; i++) J.agregar(p, 'x' + i, 'N' + i); J.empezar(p);
  assert.equal(new Set(p.jugadores.map(j => j.carta)).size, 10);
});
