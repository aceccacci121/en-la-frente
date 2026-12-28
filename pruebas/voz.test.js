import test from 'node:test';
import assert from 'node:assert/strict';

// Reconocedor de mentira: cada start() sigue el proximo guion.
let guiones = [], creados = [];
globalThis.SpeechRecognition = class {
  constructor() { creados.push(this); }
  start() { const g = guiones.shift(); if (g === 'explota') throw new Error('InvalidStateError'); this.onstart?.(); setTimeout(() => g?.(this), 5); }
  stop() { if (!this.mudo) setTimeout(() => this.onend?.(), 5); }
  abort() {}
};
const { unir, corregirNumeros, elegirMejor, escuchar } = await import('../publico/voz.js');
const { interpretar } = await import('../publico/juego.js');
const oir = (...alts) => r => { r.onresult({ results: [alts.map(transcript => ({ transcript }))] }); r.onend(); };
const nada = error => r => { if (error) r.onerror({ error }); r.onend(); };
function probar(...g) {
  guiones = g; creados = [];
  return new Promise(ok => { const estados = []; const e = escuchar({ estado: t => estados.push(t), texto() {}, fin: (v, problema) => ok({ v, problema, estados, veces: creados.length, e }) }); });
}

test('junta avances repetidos de Android', () => {
  assert.equal(unir(['es', 'es mayor', 'es mayor que 50']), 'es mayor que 50');
  assert.equal(unir(['¿está entre', '10 y 20']), '¿está entre 10 y 20');
});
test('arregla confusiones con numeros', () => {
  for (const [mal, regla] of [['es para', 'es par'], ['espar', 'es par'], ['está entre 1:25', 'esta entre 1 y 25'], ['entre 10 20', 'entre 10 y 20'], ['es mayor 50', 'es mayor que 50'], ['es en par', 'es impar'], ['es primero', 'es primo']])
    assert.deepEqual(interpretar(corregirNumeros(mal)), interpretar(regla), mal);
});
test('elige la version que el juego entiende', () => {
  assert.equal(elegirMejor(['es mayo que 50', 'es mayor que 50'], 'pregunta', 'numeros'), '¿Es mayor que 50?');
  assert.equal(elegirMejor(['nicola tela', 'Nikola Tesla'], 'arriesgo', 'historia'), 'Nikola Tesla');
  assert.equal(elegirMejor(['fue político.'], 'pregunta', 'historia'), '¿Fue político?');
});
test('si no oye nada o lo cortan, vuelve a escuchar solo', async () => {
  const r = await probar(nada('no-speech'), nada('aborted'), oir('es par'));
  assert.equal(r.problema, null); assert.equal(r.v[0], 'es par'); assert.equal(r.veces, 3);
});
test('si el microfono no arranca a la primera, insiste', async () => { const r = await probar('explota', oir('hola')); assert.equal(r.v[0], 'hola'); });
test('despues de cuatro intentos avisa', async () => { const r = await probar(nada(), nada(), nada(), nada()); assert.match(r.problema, /No te escuché/); assert.equal(r.veces, 4); });
test('sin permiso o con el microfono ocupado no insiste', async () => {
  let r = await probar(nada('not-allowed')); assert.match(r.problema, /bloqueado/); assert.equal(r.veces, 1);
  r = await probar(nada('audio-capture')); assert.match(r.problema, /llamada/); assert.equal(r.veces, 1);
});
test('cambia de idioma si el telefono no tiene español de Argentina', async () => {
  const r = await probar(nada('language-not-supported'), oir('hola')); assert.equal(r.v[0], 'hola'); assert.equal(creados[1].lang, 'es-US');
});
test('si el navegador nunca avisa que termino, sigue igual', async () => {
  const r = await probar(x => { x.mudo = true; x.onresult({ results: [[{ transcript: 'es impar' }]] }); }); assert.equal(r.v[0], 'es impar');
});
