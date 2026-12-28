// Cuenta partidas empezadas y categorias usadas. Solo numeros: ni nombres, ni preguntas, ni direcciones.
// En Render gratis el disco se borra cuando el servidor se duerme, por eso el total vive en Abacus,
// un contador publico y de codigo abierto: https://github.com/JasonLovesDoggo/abacus
import { TEMAS } from './publico/mazos.js';

const temas = Object.keys(TEMAS);
const MODOS = ['local', 'virtual'];
const CLAVES = [...MODOS.map(m => 'modo-' + m), ...temas.map(t => 'tema-' + t)];
const BASE = 'https://abacus.jasoncameron.dev';
const CACHE_MS = 60_000;

function enMemoria() {
  const n = new Map();
  return { sumar: async c => { n.set(c, (n.get(c) ?? 0) + 1); }, leer: async c => n.get(c) ?? 0 };
}

function enAbacus(espacio, pedir) {
  const ir = (accion, clave) => pedir(`${BASE}/${accion}/${espacio}/${clave}`, { signal: AbortSignal.timeout(8000) });
  return {
    async sumar(clave) {
      const r = await ir('hit', clave);
      if (!r.ok) throw new Error('contador: ' + r.status);
    },
    async leer(clave) {
      const r = await ir('get', clave);
      if (r.status === 404) return 0; // todavia nadie la uso
      if (!r.ok) throw new Error('contador: ' + r.status);
      return Number((await r.json()).value) || 0;
    },
  };
}

// Sin espacio cuenta en memoria: sirve para probar sin ensuciar los numeros reales.
export function crearContador(espacio, pedir = fetch) {
  const guardado = espacio ? enAbacus(espacio, pedir) : enMemoria();
  const pendientes = []; // lo que no se pudo anotar se reintenta
  let vaciando = null, leyendo = null, ultimo = null, leidoEn = 0;

  async function vaciar() {
    while (pendientes.length) {
      try { await guardado.sumar(pendientes[0]); } catch { return; }
      pendientes.shift();
    }
  }
  const anotar = () => (vaciando ??= vaciar().finally(() => { vaciando = null; }));

  async function leer() {
    const valores = await Promise.all(CLAVES.map(guardado.leer));
    const n = Object.fromEntries(CLAVES.map((c, i) => [c, valores[i]]));
    leidoEn = Date.now();
    return ultimo = {
      partidas: n['modo-local'] + n['modo-virtual'], local: n['modo-local'], virtual: n['modo-virtual'],
      categorias: temas.map(t => ({ tema: t, nombre: TEMAS[t].nombre, partidas: n['tema-' + t] })).sort((a, b) => b.partidas - a.partidas),
    };
  }

  return {
    partida(tema, modo) {
      if (!Object.hasOwn(TEMAS, tema) || !MODOS.includes(modo)) return false;
      if (pendientes.length < 1000) pendientes.push('modo-' + modo, 'tema-' + tema);
      anotar();
      return true;
    },
    reintentar: anotar,
    async ranking() {
      if (ultimo && espacio && Date.now() - leidoEn < CACHE_MS) return ultimo;
      try { return await (leyendo ??= leer().finally(() => { leyendo = null; })); }
      catch (e) { if (ultimo) return ultimo; throw e; }
    },
  };
}
