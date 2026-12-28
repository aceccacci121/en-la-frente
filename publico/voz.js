// Dictado con el reconocimiento de voz del navegador. Reintenta solo cuando no escucha nada.
import { interpretar } from './juego.js';
import { buscar } from './mazos.js';

const Reconocedor = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
export const hayVoz = Boolean(Reconocedor);

const IDIOMAS = ['es-AR', 'es-US', 'es-ES'];
const INTENTOS = 4;
const esperas = { arranque: 15_000, mudo: 10_000, silencio: 2_200, cierre: 1_500, reintento: 300 };

// ---------- Texto ----------

// Algunos Android mandan cada avance como un resultado nuevo que repite lo anterior ("es", "es mayor"...).
export function unir(partes) {
  let todo = '';
  for (const parte of partes.map(p => p.trim()).filter(Boolean)) {
    const a = todo.toLowerCase(), b = parte.toLowerCase();
    if (b.startsWith(a)) todo = parte;
    else if (!a.endsWith(b)) todo += ' ' + parte;
  }
  return todo.trim();
}

// Confusiones tipicas del dictado con preguntas de numeros.
export function corregirNumeros(texto) {
  return texto.trim()
    .replace(/(\d{1,3})[:.,](\d{2})\b/g, '$1 y $2')
    .replace(/\b(entre(?: el)?) (\d+) (?:(?:e|i|en|hay|y el|al?) )?(\d+)/i, '$1 $2 y $3')
    .replace(/\bespar\b/i, 'es par')
    .replace(/\b(es|número) (?:para|bar|paz|pan|padre|parte|part)$/i, '$1 par')
    .replace(/\b(?:in par|en par|un par|y en par|inpar|impart|imparte)$/i, 'impar')
    .replace(/\b(es|número) (?:prima|primos|primero)$/i, '$1 primo')
    .replace(/\b(mayor|menor) (?:qué|k|ke|aqu[eé]) /i, '$1 que ')
    .replace(/\b(mayor|menor) (\d+)$/i, '$1 que $2');
}

// El navegador propone varias versiones de lo que oyo. Sirve la primera que el juego entiende.
export function elegirMejor(versiones, campo, tema) {
  const limpias = [...new Set(versiones.map(v => v.replace(/[¿?¡!]/g, '').replace(/[.,]$/, '').trim()).filter(Boolean))];
  if (!limpias.length) return '';
  if (campo === 'arriesgo') return limpias.find(v => buscar(tema, v)) ?? limpias[0];
  let mejor = limpias[0];
  if (tema === 'numeros') mejor = limpias.find(v => interpretar(v)) ?? limpias.map(corregirNumeros).find(v => interpretar(v)) ?? mejor;
  return `¿${mejor.replace(/^./, c => c.toUpperCase())}?`;
}

// ---------- Escucha ----------

const enInicioDeIphone = () => globalThis.navigator?.standalone === true;
const MENSAJES = {
  'not-allowed': 'El micrófono está bloqueado. Dale permiso a esta página en los ajustes del navegador.',
  'service-not-allowed': 'El teléfono no deja usar el dictado. En iPhone, activá Siri y Dictado en Ajustes.',
  'audio-capture': 'Otra app está usando el micrófono. Si estás en una llamada, cortala o escribí la pregunta.',
  network: 'El dictado necesita internet y ahora no responde. Probá de nuevo o escribí la pregunta.',
  nada: 'No te escuché. Acercate al micrófono y tocá para probar de nuevo, o escribila.',
};
const mensaje = error => (enInicioDeIphone() && error !== 'audio-capture'
  ? 'En iPhone el dictado puede fallar desde el ícono de inicio. Abrí el juego en Safari.' : MENSAJES[error] ?? MENSAJES.nada);

// avisos: { estado(texto), texto(parcial), fin(versiones, mensajeDeError) }
export function escuchar(avisos) {
  let rec = null, intentos = 0, idioma = 0, oido = '', versiones = [], error = 'nada', cortar = false, terminado = false;
  let reloj;
  const luego = (f, ms) => { clearTimeout(reloj); reloj = setTimeout(() => { if (!terminado) f(); }, ms); };

  function terminar() {
    if (terminado) return;
    terminado = true;
    clearTimeout(reloj);
    soltar();
    avisos.fin([oido, ...versiones], oido ? null : mensaje(error));
  }
  function soltar() {
    const r = rec;
    rec = null;
    try { r?.abort(); } catch { /* ya estaba cerrado */ }
  }
  // Algunos navegadores no avisan que terminaron: si no llega el cierre, se sigue igual.
  function cerrar() {
    try { rec?.stop(); } catch { /* sigue por el reloj */ }
    luego(terminar, esperas.cierre);
  }
  function otraVez() {
    if (oido || cortar || ++intentos >= INTENTOS) return terminar();
    avisos.estado('No te escuché. Seguí hablando…');
    if (intentos === INTENTOS - 1) idioma = IDIOMAS.length - 1; // ultimo intento, con otro idioma
    luego(arrancar, esperas.reintento);
  }

  function arrancar() {
    soltar();
    const r = rec = new Reconocedor();
    const vivo = () => rec === r && !terminado;
    const listo = () => {
      if (!vivo() || oido) return;
      avisos.estado('Te escucho. Hablá ahora');
      luego(otraVez, esperas.mudo); // por si se queda abierto sin contestar
    };
    Object.assign(r, { lang: IDIOMAS[idioma], interimResults: true, continuous: false, maxAlternatives: 5 });
    r.onstart = listo;
    r.onaudiostart = listo;
    r.onspeechstart = () => { if (vivo() && !oido) { avisos.estado('Escuchando…'); luego(otraVez, esperas.mudo); } };
    r.onresult = e => {
      if (!vivo()) return;
      const partes = [...e.results];
      oido = unir(partes.map(p => p[0].transcript)) || oido;
      if (partes.length === 1) versiones = [...partes[0]].map(a => a.transcript);
      if (!oido) return;
      avisos.texto(oido);
      luego(cerrar, esperas.silencio);
    };
    r.onerror = e => {
      if (!vivo()) return;
      if (e.error === 'language-not-supported' && idioma < IDIOMAS.length - 1) idioma++;
      else if (MENSAJES[e.error]) {
        error = e.error;
        if (e.error !== 'network') cortar = true; // sin permiso o sin microfono no sirve insistir
      }
    };
    r.onend = () => { if (vivo()) { rec = null; oido ? terminar() : otraVez(); } };
    luego(otraVez, esperas.arranque);
    try { r.start(); } catch { rec = null; luego(otraVez, esperas.reintento); }
  }

  arrancar();
  return {
    listo() { cortar = true; cerrar(); },                      // la persona toco para terminar
    cancelar() { terminado = true; clearTimeout(reloj); soltar(); }, // cambio de pantalla o de turno
  };
}
