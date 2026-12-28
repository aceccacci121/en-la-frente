// Reglas del juego. Lo usan el servidor (modo Virtual) y el navegador (modo Local).

import { TEMAS, MONTOS, coincide, buscar, dolares } from './mazos.js';

export const MAX_JUGADORES = 10;
export const RANGOS = [20, 50, 100];
// Cuanto dura el turno: una sola pregunta, sea cual sea la respuesta, o hasta adivinar el numero.
export const RITMOS = ['una', 'adivinar'];

// ---------- Lector de preguntas ----------

const UNIDADES = { cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 };
const SUELTOS = {
  ...UNIDADES, diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17,
  dieciocho: 18, diecinueve: 19, veinte: 20, veintiuno: 21, veintidos: 22, veintitres: 23, veinticuatro: 24,
  veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29, cien: 100,
};
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };

function normalizar(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/\b(treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)(?: y (uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve))?\b/g,
      (_, d, u) => DECENAS[d] + (u ? UNIDADES[u] : 0))
    .replace(/\b[a-z]+\b/g, p => (Object.hasOwn(SUELTOS, p) ? SUELTOS[p] : p));
}

// Cada patron cubre la frase entera: si sobra algo ("par y mayor que 50"), no se interpreta.
const N = '(?:el |al |del )?(?:numero )?(\\d{1,4})';
const PATRONES = [
  [`(?:entre|del|desde) ${N} (?:y|al|a|hasta) ${N}`, (a, b) => ({ t: 'entre', a: Math.min(a, b), b: Math.max(a, b) })],
  [`(?:mayor|mas grande) o igual (?:que|a) ${N}`, a => ({ t: 'mayor', a: a - 1 })],
  [`(?:menor|mas chico) o igual (?:que|a) ${N}`, a => ({ t: 'menor', a: a + 1 })],
  [`(?:mayor (?:que|a|de)|mas grande que|mas alto que|mas de|mas que|arriba de|por encima de|supera) ${N}`, a => ({ t: 'mayor', a })],
  [`(?:menor (?:que|a|de)|mas chico que|mas bajo que|menos de|menos que|abajo de|debajo de|por debajo de) ${N}`, a => ({ t: 'menor', a })],
  ['par', () => ({ t: 'multiplo', a: 2 })],
  ['impar', () => ({ t: 'impar' })],
  ['primo', () => ({ t: 'primo' })],
  [`(?:multiplo de|divisible (?:por|entre)) ${N}`, a => (a > 0 ? { t: 'multiplo', a } : null)],
  ['(?:termina|terminado) (?:en|con) (\\d)', a => ({ t: 'termina', a })],
  ['(?:empieza|arranca|comienza) (?:en|con|por) (\\d)', a => ({ t: 'empieza', a })],
  ['(?:tiene|lleva|contiene) (?:un |el |algun )?(?:numero )?(\\d)', a => ({ t: 'contiene', a })],
  ['(?:de |tiene )?(una|\\d) (?:cifras?|digitos?)', a => ({ t: 'cifras', a: Number.isNaN(a) ? 1 : a })],
  [N, a => ({ t: 'igual', a })],
].map(([p, f]) => [new RegExp(`^${p}$`), f]);

const INICIO = /^(?:a ver |y )?(?:(?:mi|el|tu|este) (?:numero|carta) (?:mio )?)?(?:(?:es|esta|va|cae|sera) )?(?:un numero |numero )?/;

export function interpretar(texto) {
  const frase = normalizar(texto).replace(INICIO, '');
  for (const [patron, armar] of PATRONES) {
    const m = frase.match(patron);
    if (m) return armar(...m.slice(1).map(Number));
  }
  return null;
}

function esPrimo(n) {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
}

export function cumple(regla, n) {
  const { t, a, b } = regla;
  switch (t) {
    case 'entre': return n >= a && n <= b;
    case 'mayor': return n > a;
    case 'menor': return n < a;
    case 'multiplo': return n % a === 0;
    case 'impar': return n % 2 === 1;
    case 'primo': return esPrimo(n);
    case 'termina': return n % 10 === a;
    case 'empieza': return String(n)[0] === String(a);
    case 'contiene': return String(n).includes(String(a));
    case 'cifras': return String(n).length === a;
    case 'igual': return n === a;
  }
  throw new Error('Regla desconocida: ' + t);
}

// Numeros que siguen siendo posibles segun lo que ya contestaron.
export function posibles(max, historial, tema = 'numeros') {
  if (tema === 'dolares') return MONTOS;
  const lista = [];
  for (let n = 1; n <= max; n++) {
    if (historial.every(h => !h.regla || h.r === 'nose' || cumple(h.regla, n) === (h.r === 'si'))) lista.push(n);
  }
  return lista;
}

// ---------- Partida ----------

export class Aviso extends Error {}
const exigir = (ok, mensaje) => { if (!ok) throw new Aviso(mensaje); };

const limpiar = (texto, largo) => String(texto ?? '').replace(/\s+/g, ' ').trim().slice(0, largo);

function azar(n) {
  return crypto.getRandomValues(new Uint32Array(1))[0] % n;
}

export function nuevaPartida() {
  return { fase: 'sala', tema: 'numeros', usadas: [], max: 100, modo: 'azar', ritmo: 'una', jugadores: [], turno: 0, arranca: 0, pregunta: null, votos: {}, ultimo: null, movida: 0 };
}

export function agregar(p, id, nombre) {
  exigir(p.fase === 'sala', 'La partida ya empezó. Esperá a que termine para entrar.');
  exigir(p.jugadores.length < MAX_JUGADORES, `La sala está llena: entran hasta ${MAX_JUGADORES}.`);
  const limpio = String(nombre ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);
  exigir(limpio, 'Escribí tu nombre.');
  exigir(!p.jugadores.some(j => j.nombre.toLowerCase() === limpio.toLowerCase()), `Ya hay alguien que se llama ${limpio}.`);
  p.jugadores.push({ id, nombre: limpio, carta: null, historial: [], puesto: null, conectado: true, fuera: false });
}

export function quitar(p, id) {
  const i = p.jugadores.findIndex(j => j.id === id);
  if (i < 0) return;
  if (p.fase === 'sala') { p.jugadores.splice(i, 1); return; }
  const j = p.jugadores[i];
  j.fuera = true;
  j.conectado = false;
  if (p.fase === 'elegir') completarCartas(p, true);
  if (p.fase === 'turno' || p.fase === 'voto') {
    if (termino(p)) terminar(p);
    else if (p.turno === i) pasar(p);
    else revisarVotos(p);
  }
}

export function configurar(p, { tema, max, modo, ritmo }) {
  exigir(p.fase === 'sala', 'La partida ya empezó.');
  if (typeof tema === 'string' && Object.hasOwn(TEMAS, tema) && tema !== p.tema) {
    // En el mazo propio siempre escriben los jugadores.
    if (tema === 'propio') p.modo = 'elegir';
    else if (p.tema === 'propio') p.modo = 'azar';
    p.tema = tema;
  }
  if (RANGOS.includes(max)) p.max = max;
  if ((modo === 'azar' && p.tema !== 'propio') || modo === 'elegir') p.modo = modo;
  if (RITMOS.includes(ritmo)) p.ritmo = ritmo;
}

export function empezar(p) {
  exigir(p.fase === 'sala', 'La partida ya empezó.');
  exigir(p.jugadores.length >= 2, 'Hacen falta al menos 2 jugadores.');
  for (const j of p.jugadores) Object.assign(j, { carta: null, historial: [], puesto: null });
  Object.assign(p, { turno: p.arranca % p.jugadores.length, pregunta: null, votos: {}, ultimo: null });
  p.arranca = p.turno + 1;
  p.fase = 'elegir';
  if (p.modo === 'azar') completarCartas(p);
}

// Cada uno le elige el numero al que sigue en la ronda.
export function destino(p, id) {
  const i = p.jugadores.findIndex(j => j.id === id);
  return p.jugadores[(i + 1) % p.jugadores.length];
}

export function elegir(p, id, valor) {
  exigir(p.fase === 'elegir', 'Ya están repartidas las cartas.');
  destino(p, id).carta = TEMAS[p.tema].tipo === 'texto' ? nombreElegido(p, valor) : valorPosible(p, valor);
  completarCartas(p, true);
}

function valorPosible(p, n) {
  if (p.tema === 'dolares') exigir(MONTOS.includes(n), 'Elegí uno de los montos de la lista.');
  else exigir(Number.isInteger(n) && n >= 1 && n <= p.max, `Elegí un número del 1 al ${p.max}.`);
  return n;
}

function nombreElegido(p, texto) {
  const limpio = limpiar(texto, 32);
  exigir(limpio.length >= 2, 'Escribí un nombre.');
  return buscar(p.tema, limpio) ?? limpio;
}

// Saca una carta que nadie tenga. Los nombres no se repiten entre partidas hasta que se acaba el mazo.
function sortear(p) {
  const tomadas = new Set(p.jugadores.map(j => j.carta));
  if (p.tema === 'numeros') {
    let n;
    do n = 1 + azar(p.max); while (tomadas.has(n));
    return n;
  }
  const todas = p.tema === 'dolares' ? MONTOS : TEMAS[p.tema === 'propio' ? 'mezcla' : p.tema].mazo.map(c => c.nombre);
  const libres = todas.filter(c => !tomadas.has(c));
  let nuevas = libres.filter(c => !p.usadas.includes(c));
  if (!nuevas.length || p.tema === 'dolares') nuevas = libres;
  const carta = nuevas[azar(nuevas.length)];
  if (p.tema !== 'dolares') p.usadas = [...p.usadas, carta].slice(-(p.tema === 'mezcla' ? 400 : 60));
  return carta;
}

// Reparte al azar. Con soloAusentes, solo cubre a quienes se fueron o se desconectaron.
export function completarCartas(p, soloAusentes = false) {
  if (p.fase !== 'elegir') return;
  for (const j of p.jugadores) {
    if (destino(p, j.id).carta !== null || (soloAusentes && !j.fuera)) continue;
    destino(p, j.id).carta = sortear(p);
  }
  if (p.jugadores.every(j => j.carta !== null)) {
    p.fase = 'turno';
    if (termino(p)) terminar(p);
    else if (p.jugadores[p.turno].fuera) pasar(p);
  }
}

const jugando = p => p.jugadores.filter(j => j.puesto === null && !j.fuera);

// Con "hasta adivinar" juegan todos y gana el de menos intentos. Con una pregunta por turno gana el primero en adivinar.
function termino(p) {
  const activos = p.jugadores.filter(j => !j.fuera).length;
  return activos <= 1 || jugando(p).length <= (p.ritmo === 'adivinar' ? 0 : 1);
}

function ubicar(p, j) {
  if (p.ritmo !== 'adivinar') { j.puesto = p.jugadores.filter(x => x.puesto !== null).length + 1; return; }
  j.puesto = 0;
  const listos = p.jugadores.filter(x => x.puesto !== null);
  for (const x of listos) x.puesto = 1 + listos.filter(y => y.historial.length < x.historial.length).length;
}

function exigirTurno(p, id) {
  exigir(p.fase === 'turno', 'Ahora no se puede preguntar.');
  exigir(p.jugadores[p.turno].id === id, 'Todavía no es tu turno.');
  return p.jugadores[p.turno];
}

export function preguntar(p, id, texto) {
  const j = exigirTurno(p, id);
  const limpio = limpiar(texto, 120);
  exigir(limpio, 'Escribí una pregunta.');
  let regla = null;
  if (TEMAS[p.tema].tipo === 'texto') {
    // "¿Soy Messi?" con el nombre justo cuenta como arriesgar.
    const nombre = limpio.replace(/[¿?¡!]/g, '').trim().replace(/^(?:soy|es|fui|fue|era|sera|será) /i, '');
    if (coincide(p.tema, j.carta, nombre)) return arriesgar(p, id, nombre);
  } else {
    regla = interpretar(limpio);
    if (regla?.t === 'igual') return arriesgar(p, id, regla.a);
    exigir(p.tema !== 'dolares' || !regla, 'Acá no valen preguntas sobre el número. Preguntá qué podrías comprar o tener.');
  }
  p.pregunta = { texto: limpio, regla };
  p.votos = {};
  p.fase = 'voto';
}

export function arriesgar(p, id, valor) {
  const j = exigirTurno(p, id);
  if (TEMAS[p.tema].tipo !== 'texto') {
    const n = valorPosible(p, valor);
    const texto = p.tema === 'dolares' ? `¿Son ${dolares(n)}?` : `¿Es el ${n}?`;
    const acierto = n === j.carta;
    anotar(p, j, { texto, regla: { t: 'igual', a: n }, r: acierto ? 'si' : 'no', arriesgo: true });
    return cerrarArriesgo(p, j, acierto);
  }
  const nombre = limpiar(valor, 40);
  exigir(nombre, 'Escribí a quién querés arriesgar.');
  // El perdon por errores no vale si escribio justo otra carta (Austria no es Australia).
  const otro = buscar(p.tema, nombre);
  const acierto = coincide(p.tema, j.carta, nombre, !otro);
  if (!acierto && !otro) {
    // La app no reconoce el nombre (un apodo, un error de dictado): deciden los demas.
    p.pregunta = { texto: `¿Es ${nombre}?`, regla: null, arriesgo: true };
    p.votos = {};
    p.fase = 'voto';
    return;
  }
  anotar(p, j, { texto: `¿Es ${acierto ? j.carta : otro}?`, regla: null, r: acierto ? 'si' : 'no', arriesgo: true });
  cerrarArriesgo(p, j, acierto);
}

function cerrarArriesgo(p, j, acierto) {
  if (acierto) ubicar(p, j);
  if (termino(p)) terminar(p);
  else if (acierto || p.ritmo !== 'adivinar') pasar(p);
}

// Una pista usa el turno, como una pregunta. Hay tres por carta y solo para nombres.
export const PISTAS = 3;
export function pista(p, id) {
  const j = exigirTurno(p, id);
  exigir(TEMAS[p.tema].tipo === 'texto', 'En esta categoría no hay pistas.');
  const dadas = j.historial.filter(h => h.r === 'pista').length;
  exigir(dadas < PISTAS, 'Ya usaste todas las pistas.');
  // Sin el articulo: "Empieza con E" no ayuda si la carta es "El mate".
  const nombre = j.carta.trim().replace(/^(?:el|la|los|las|un|una|the) (?=.)/i, '');
  const letras = nombre.replace(/[^\p{L}\p{N}]/gu, '') || nombre, palabras = nombre.split(/\s+/).length;
  const texto = [
    `Empieza con ${letras[0].toUpperCase()}`,
    `${palabras === 1 ? 'Es 1 palabra' : `Son ${palabras} palabras`} y ${letras.length} letras`,
    `Termina con ${letras.at(-1).toUpperCase()}`,
  ][dadas];
  anotar(p, j, { texto, regla: null, r: 'pista' });
  if (p.ritmo === 'una') pasar(p);
}

export function votar(p, id, voto) {
  exigir(p.fase === 'voto', 'No hay ninguna pregunta para contestar.');
  exigir(p.jugadores[p.turno].id !== id, 'Tu pregunta la contestan los demás.');
  exigir(['si', 'no', 'nose'].includes(voto), 'Respuesta desconocida.');
  p.votos[id] = voto;
  revisarVotos(p);
}

// En modo Local los demas contestan en voz alta y uno solo toca la respuesta.
export function responder(p, voto) {
  exigir(p.fase === 'voto', 'No hay ninguna pregunta para contestar.');
  p.votos = { todos: voto };
  resolver(p);
}

export function cerrarVotos(p, id) {
  exigir(p.fase === 'voto' && p.jugadores[p.turno].id === id, 'No es tu pregunta.');
  exigir(Object.keys(p.votos).length > 0, 'Todavía no contestó nadie.');
  resolver(p);
}

export function conexion(p, id, conectado) {
  const j = p.jugadores.find(x => x.id === id);
  if (!j || j.fuera) return;
  j.conectado = conectado;
  if (!conectado) revisarVotos(p);
}

function revisarVotos(p) {
  if (p.fase !== 'voto') return;
  const faltan = p.jugadores.filter((j, i) => i !== p.turno && j.conectado && !(j.id in p.votos));
  if (!faltan.length && Object.keys(p.votos).length) resolver(p);
}

function resolver(p) {
  const j = p.jugadores[p.turno];
  const votos = Object.values(p.votos);
  const si = votos.filter(v => v === 'si').length;
  const no = votos.filter(v => v === 'no').length;
  const dijeron = si > no ? 'si' : no > si ? 'no' : 'nose';
  const { texto, regla, arriesgo = false } = p.pregunta;
  // Si la app entiende la pregunta, manda la cuenta y no un dedo equivocado.
  const r = regla ? (cumple(regla, j.carta) ? 'si' : 'no') : arriesgo && dijeron !== 'si' ? 'no' : dijeron;
  anotar(p, j, { texto, regla, r, corregida: Boolean(regla) && r !== dijeron, arriesgo });
  p.pregunta = null;
  p.votos = {};
  p.fase = 'turno';
  if (arriesgo) cerrarArriesgo(p, j, r === 'si');
  else if (p.ritmo === 'una') pasar(p);
}

function anotar(p, j, entrada) {
  j.historial.push(entrada);
  p.ultimo = { ...entrada, id: j.id, nombre: j.nombre };
  p.movida++;
}

function pasar(p) {
  p.pregunta = null;
  p.votos = {};
  p.fase = 'turno';
  do p.turno = (p.turno + 1) % p.jugadores.length;
  while (p.jugadores[p.turno].puesto !== null || p.jugadores[p.turno].fuera);
}

// El que tiene el turno puede pasar. Los demas, solo si esa persona se desconecto.
export function saltar(p, id) {
  exigir(p.fase === 'turno' || p.fase === 'voto', 'Ahora no hay turno para pasar.');
  const actual = p.jugadores[p.turno];
  exigir(actual.id === id || !actual.conectado, 'Todavía no es tu turno.');
  pasar(p);
}

function terminar(p) {
  p.fase = 'fin';
  p.pregunta = null;
  p.votos = {};
}

export function volverASala(p) {
  exigir(p.fase === 'fin', 'La partida no terminó.');
  p.jugadores = p.jugadores.filter(j => !j.fuera);
  p.fase = 'sala';
  p.ultimo = null;
}

// Lo que puede saber un jugador. Su propia carta no sale nunca de aca hasta que la adivina o termina la partida.
export function vista(p, id) {
  const repartidas = p.fase !== 'elegir' && p.fase !== 'sala';
  return {
    yo: id, fase: p.fase, tema: p.tema, max: p.max, modo: p.modo, ritmo: p.ritmo, ultimo: p.ultimo, movida: p.movida,
    turno: p.jugadores[p.turno]?.id ?? null,
    pregunta: p.pregunta,
    votaron: Object.keys(p.votos),
    miVoto: p.votos[id] ?? null,
    leElijoA: p.fase === 'elegir' ? destino(p, id).nombre : null,
    yaElegi: p.fase === 'elegir' && destino(p, id).carta !== null,
    jugadores: p.jugadores.map(j => ({
      id: j.id, nombre: j.nombre, puesto: j.puesto, conectado: j.conectado, fuera: j.fuera, historial: j.historial,
      carta: repartidas && (j.id !== id || j.puesto !== null || p.fase === 'fin') ? j.carta : null,
    })),
  };
}
