import * as J from './juego.js';
import { TEMAS, GRUPOS, MONTOS, ficha, dolares } from './mazos.js';

const app = document.getElementById('app');
const avisoEl = document.getElementById('aviso');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const VOTO = { si: 'Sí', no: 'No', nose: 'No sé', pista: 'Pista' };

// ---------- Memoria del navegador (puede no estar disponible) ----------
const memoria = {
  leer(k) { try { return JSON.parse(localStorage.getItem('enlafrente:' + k)); } catch { return null; } },
  guardar(k, v) {
    try { v === null ? localStorage.removeItem('enlafrente:' + k) : localStorage.setItem('enlafrente:' + k, JSON.stringify(v)); } catch { /* sigue sin guardar */ }
  },
};

// ---------- Estado ----------
let pantalla = 'inicio';      // inicio | armar | local | entrar | conectando | virtual
let local = memoria.leer('local') ?? { partida: J.nuevaPartida(), paso: 'nota' };
local.partida = { ...J.nuevaPartida(), ...local.partida };
if (!J.RITMOS.includes(local.partida.ritmo)) local.partida.ritmo = 'una'; // partidas guardadas con una version anterior
let red = null;               // ultimo estado que mando el servidor
let campos = { nombre: memoria.leer('nombre') ?? '', codigo: '', pregunta: '', numero: '', arriesgo: '' };
let sel = null;               // numero tocado en la tira
let tachados = memoria.leer('tachados') ?? {}; // tachados a mano, por jugador
let confirmaSalir = false;
let eligeTema = false;        // lista de categorias abierta
const Voz = window.SpeechRecognition ?? window.webkitSpeechRecognition;
let oido = null, oyendo = null; // dictado en curso y campo que se esta llenando

const p = () => local.partida;
const guardarLocal = () => memoria.guardar('local', local);

let relojAviso;
function avisar(texto) {
  avisoEl.textContent = texto;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => { avisoEl.textContent = ''; }, 3500);
}

function nuevoTurno() { campos.pregunta = ''; campos.numero = ''; campos.arriesgo = ''; callar(); sel = null; confirmaSalir = false; }

// ---------- Piezas ----------
const campo = (id, extra) => `<input id="${id}" data-campo="${id}" autocomplete="off" ${extra}>`;
const boton = (accion, texto, clase = '', valor = '') => `<button data-a="${accion}" data-v="${esc(valor)}" class="${clase}">${texto}</button>`;

function tira(v) {
  const yo = v.jugadores.find(j => j.id === v.yo);
  const plata = v.tema === 'dolares';
  const quedan = new Set(J.posibles(v.max, yo.historial, v.tema));
  const todos = plata ? MONTOS : Array.from({ length: v.max }, (_, i) => i + 1);
  const mios = tachados[v.yo] ?? [];
  const libres = [...quedan].filter(n => !mios.includes(n)).length;
  return `<h3>${libres === 1 ? `Queda 1 ${plata ? 'monto' : 'número'} posible` : `Quedan ${libres} ${plata ? 'montos' : 'números'} posibles`}</h3><div class="tira ${plata ? 'montos' : ''}" role="group">${todos.map(n => {
    const no = !quedan.has(n) || mios.includes(n);
    return `<button data-a="tocar" data-v="${n}" class="${no ? 'no' : ''} ${sel === n ? 'sel' : ''}" aria-label="${plata ? dolares(n) : n}${no ? ', tachado' : ''}" aria-pressed="${sel === n}">${plata ? dolares(n) : n}</button>`;
  }).join('')}</div>
  ${sel ? `<div class="fila cae">${boton('arriesgar', plata ? `Arriesgar ${dolares(sel)}` : `Arriesgar el ${sel}`, 'fuerte crece', sel)}${quedan.has(sel) ? boton('tachar', mios.includes(sel) ? 'Destachar' : 'Tachar', 'bnose', sel) : ''}${plata ? boton('tacharhasta', 'Tachar este y menores', 'bnose crece', sel) + boton('tachardesde', 'Tachar este y mayores', 'bnose crece', sel) : ''}</div>`
    : `<small>Tocá un ${plata ? 'monto' : 'número'} para arriesgarlo o tacharlo.</small>`}`;
}

// Lo que ya pregunto, siempre a la vista arriba de todo.
const sabido = lista => (lista.length ? `<section class="hoja sabido"><h3>Lo que ya preguntaste</h3><ul>${[...lista].reverse().map(h => `<li>${esc(h.texto)} <b class="v${h.r}">${VOTO[h.r]}</b></li>`).join('')}</ul></section>` : '');

function historial(lista, vacio) {
  if (!lista.length) return vacio ? `<p>${vacio}</p>` : '';
  return `<ul class="historial">${[...lista].reverse().map(h => `<li><span>${esc(h.texto)}</span><b class="v${h.r}">${VOTO[h.r]}</b></li>`).join('')}</ul>`;
}

// Como se nombra la carta de otro jugador.
function tiene(v, j) {
  if (v.tema === 'numeros') return `${esc(j.nombre)} tiene el ${j.carta}`;
  if (v.tema === 'dolares') return `${esc(j.nombre)} tiene ${dolares(j.carta)}`;
  return `${esc(j.nombre)} ${TEMAS[v.tema].persona ? 'es' : 'tiene'} ${esc(j.carta)}`;
}
const carta = (v, c) => (c === null ? '?' : v.tema === 'dolares' ? dolares(c) : esc(c));
const chica = v => (v.tema === 'numeros' ? '' : 'texto');
const laFicha = (v, c) => { const f = c === null ? '' : ficha(v.tema, c); return f ? `<p class="ficha">${esc(f)}</p>` : ''; };

const MICROFONO = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3" fill="currentColor"/><path d="M5 11.5a7 7 0 0 0 14 0M12 18.5v3"/></svg>';
const conVoz = (id, extra) => `<div class="fila">${campo(id, extra)}${Voz ? `<button type="button" data-a="dictar" data-v="${id}" class="mic ${oyendo === id ? 'oyendo' : ''}" aria-label="Decirlo en voz alta" aria-pressed="${oyendo === id}">${MICROFONO}</button>` : ''}</div>`;

// Pantalla de quien pregunta. No incluye nunca su carta: la vista del juego ya viene sin ella.
function preguntar(v) {
  const yo = v.jugadores.find(j => j.id === v.yo);
  const pistas = yo.historial.filter(h => h.r === 'pista').length;
  const solo = v.jugadores.filter(j => j.puesto === null && !j.fuera).length === 1;
  const aviso = v.ritmo === 'una' ? 'Hacé una pregunta y pasa el turno.' : 'Preguntá todo lo que quieras hasta adivinar.';
  return `<p>${aviso}</p>${sabido(yo.historial)}<section class="hoja">
    <form data-form="preguntar"><label for="pregunta">Tu pregunta</label>${conVoz('pregunta', `maxlength="120" placeholder="${{ numeros: '¿Está entre el 1 y el 25?', dolares: '¿Me alcanza para una moto?' }[v.tema] ?? TEMAS[v.tema].sugerencias[0]}" enterkeyhint="send"`)}</form>
    <div class="sugerencias">${TEMAS[v.tema].sugerencias.map(s => boton('sugerir', s.trim().replace(/([^?])$/, '$1…'), '', s)).join('')}</div>
    <p class="entendi" id="entendi"></p>
    ${boton('preguntar', 'Preguntar', 'fuerte')}
  </section>
  ${TEMAS[v.tema].tipo === 'texto' ? `<section class="hoja"><form data-form="arriesgar"><label for="arriesgo">¿Ya sabés ${TEMAS[v.tema].persona ? 'quién es' : 'qué es'}? Arriesgá</label>${conVoz('arriesgo', 'maxlength="40" placeholder="Escribí el nombre" enterkeyhint="send"')}</form>${boton('arriesgar', 'Arriesgar', 'bnose')}${pistas < J.PISTAS ? boton('pista', `Pedir una pista (${J.PISTAS - pistas === 1 ? 'queda 1' : `quedan ${J.PISTAS - pistas}`})`, 'chato') : ''}${v.ritmo === 'una' && pistas < J.PISTAS ? '<small>Pedir una pista usa tu turno.</small>' : ''}</section>` : `<section class="hoja">${tira(v)}</section>`}
  ${solo ? '' : boton('saltar', 'Pasar el turno', 'chato')}`;
}

function entendido() {
  const el = document.getElementById('entendi');
  if (!el) return;
  const v = enRed() ? red : p();
  const t = v.tema === 'numeros' ? campos.pregunta.trim() : '', r = t && J.interpretar(t);
  el.textContent = !t || /[^?\d]$/.test(t) && !r ? '' : !r ? 'Esta la contestan ustedes. Tachá los números a mano.'
    : r.t === 'igual' ? `Esto es arriesgar el ${r.a}: si fallás, ${v.ritmo === 'adivinar' ? 'suma un intento' : 'pasa el turno'}.`
    : r.t === 'entre' ? `Cuenta también el ${r.a} y el ${r.b}. Se tachan solos.` : 'Con la respuesta, los números se tachan solos.';
}

const AYUDA = {
  dolares: 'Te toca un monto en dólares. Preguntá qué podrías comprar o tener con esa plata.',
  mezcla: 'Puede tocar cualquier cosa: un prócer, una comida, un país, una película…',
  propio: 'Cada uno le escribe al siguiente lo que quiera: un amigo, un objeto, un chiste interno.',
};
const RITMO = { una: '1 pregunta', adivinar: 'Hasta adivinar' };
function ajustes(v) {
  return `<div class="fila"><div class="crece"><small>Categoría</small><h3 class="elegida">${TEMAS[v.tema].nombre}</h3></div>${boton('vertemas', eligeTema ? 'Cerrar' : 'Cambiar', 'nota')}</div>
  ${eligeTema ? GRUPOS.map(([titulo, temas]) => `<fieldset class="opciones temas"><legend>${titulo}</legend>${temas.map(k => `<button data-a="tema" data-v="${k}" aria-pressed="${v.tema === k}">${TEMAS[k].nombre}</button>`).join('')}</fieldset>`).join('') : ''}
  ${AYUDA[v.tema] ? `<small>${AYUDA[v.tema]}</small>` : ''}
  ${v.tema === 'numeros' ? `<fieldset class="opciones"><legend>Números</legend>${J.RANGOS.map(n => `<button data-a="max" data-v="${n}" aria-pressed="${v.max === n}">1 al ${n}</button>`).join('')}</fieldset>` : ''}
  ${v.tema === 'propio' ? '' : `<fieldset class="opciones"><legend>Quién reparte</legend>
    <button data-a="modo" data-v="azar" aria-pressed="${v.modo === 'azar'}">Al azar</button>
    <button data-a="modo" data-v="elegir" aria-pressed="${v.modo === 'elegir'}">Elegimos nosotros</button></fieldset>`}
  <fieldset class="opciones"><legend>Cada turno dura</legend>${J.RITMOS.map(r => `<button data-a="ritmo" data-v="${r}" aria-pressed="${v.ritmo === r}">${RITMO[r]}</button>`).join('')}</fieldset>
  <small>${v.ritmo === 'adivinar' ? 'Juegan todos y gana quien adivina con menos intentos.' : 'Gana quien adivina primero.'}</small>`;
}

const respuestas = marcado => `<div class="respuestas">${['si', 'no', 'nose'].map(r => boton('votar', VOTO[r], `b${r} ${r} ${marcado === r ? 'elegido' : ''}`, r)).join('')}</div>`;

const salir = () => (confirmaSalir
  ? `<div class="fila cae"><span class="crece">¿Salir de la partida?</span>${boton('salir', 'Salir', 'fuerte')}${boton('nosalir', 'Seguir')}</div>`
  : boton('pedirsalir', 'Salir de la partida', 'chato'));

function final(v, puedeSeguir) {
  const orden = [...v.jugadores].sort((a, b) => (a.puesto ?? 99) - (b.puesto ?? 99));
  const ganan = orden.filter(j => j.puesto === 1).map(j => esc(j.nombre));
  const titulo = !ganan.length ? 'Fin de la partida' : ganan.length === 1 ? `Ganó ${ganan[0]}` : `Empate: ${ganan.join(' y ')}`;
  return `<h1>${titulo}</h1>
  <section class="hoja"><ol class="podio ${chica(v)}">${orden.map(j => `<li><div class="papelito ${chica(v)}">${carta(v, j.carta)}</div><div><strong>${esc(j.nombre)}</strong>
    <small>${j.puesto ? `Adivinó en ${j.historial.length} ${j.historial.length === 1 ? 'intento' : 'intentos'}` : j.fuera ? 'Se fue' : 'No llegó a adivinar'}</small>
    ${j.historial.length ? `<details><summary>Ver preguntas</summary>${historial(j.historial)}</details>` : ''}</div></li>`).join('')}</ol></section>
  <div class="abajo">${puedeSeguir ? boton('otra', 'Jugar otra', 'nota') : '<p>Quien maneja la sala puede armar otra partida.</p>'}${boton('salir', 'Salir', 'chato')}</div>`;
}

function formElegir(v) {
  if (v.tema === 'dolares') return `<section class="hoja"><div class="tira montos">${MONTOS.map(n => boton('elegir', dolares(n), '', n)).join('')}</div></section>`;
  const dato = v.tema === 'numeros' ? ['Número del 1 al ' + v.max, 'inputmode="numeric" maxlength="3"'] : ['Nombre', 'maxlength="32"'];
  return `<form data-form="elegir" class="hoja"><label>${dato[0]}${campo('numero', dato[1])}</label><button class="fuerte">Listo</button></form>`;
}

// ---------- Pantallas ----------
const DIBUJO = `<svg viewBox="0 0 400 260" role="img" aria-label="Una persona con un papelito en la frente que tiene un signo de pregunta">
  <path d="M40 260C46 226 92 214 150 208h100c58 6 104 18 110 52z" fill="#2b0f2e"/>
  <path d="M168 176h64v40c-14 16-50 16-64 0z" fill="#c67d58"/>
  <path d="M94 120C82 40 134 2 200 2s118 38 106 118l-14 20H108z" fill="#2b0f2e"/>
  <ellipse cx="112" cy="132" rx="13" ry="19" fill="#dc936b"/><ellipse cx="288" cy="132" rx="13" ry="19" fill="#dc936b"/>
  <path d="M114 90c0-44 34-62 86-62s86 18 86 62v36c0 44-38 76-86 76s-86-32-86-76z" fill="#eaa67c"/>
  <g transform="rotate(-4 200 60)"><path d="M150 14h100v76l-14 12H150z" fill="#ffe45c"/><path d="M250 90h-14v12z" fill="#d9b92e"/>
    <text x="198" y="84" text-anchor="middle" font-family="Permanent Marker,cursive" font-size="72" fill="#2b0f2e">?</text></g>
  <path d="M142 122q18-13 36-4M222 118q18-9 36 4" stroke="#2b0f2e" stroke-width="6" fill="none" stroke-linecap="round"/>
  <ellipse cx="162" cy="139" rx="14" ry="11" fill="#fff"/><ellipse cx="238" cy="139" rx="14" ry="11" fill="#fff"/>
  <circle cx="163" cy="133" r="6.5" fill="#2b0f2e"/><circle cx="239" cy="133" r="6.5" fill="#2b0f2e"/>
  <path d="M200 142q-9 18 3 20" stroke="#b96f4c" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M182 180q20-8 34 3" stroke="#2b0f2e" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`;

const PANTALLAS = {
  inicio: () => `<header><h1>En la frente</h1><p>Todos ven tu papelito menos vos. Preguntá hasta adivinarlo.</p></header>${DIBUJO}
    <div class="modos">
      ${p().fase !== 'sala' && p().fase !== 'fin' ? boton('seguir', 'Seguir la partida<span>Quedó una partida local sin terminar</span>') : ''}
      ${boton('local', 'Local<span>Un solo celular que se van pasando</span>', 'nota')}
      ${boton('virtual', 'Virtual<span>Cada uno en su teléfono, con un código de sala</span>')}
      <details><summary>Cómo se juega</summary><ol>
        <li>Elijan una categoría. Hay de todo: personajes, películas, animales, comidas, números y más.</li><li>Cada jugador tiene un papelito. Lo ven todos menos él.</li><li>En tu turno hacés una pregunta de sí o no.</li>
        <li>Te contesten lo que te contesten, le toca al siguiente.</li><li>La app te guarda tus preguntas y las respuestas para tu próximo turno.</li><li>En tu turno también podés arriesgar. Gana quien adivina primero.</li></ol></details>
    </div>`,

  armar: () => `<div>${boton('inicio', 'Volver', 'chato')}<h2>¿Quiénes juegan?</h2></div>
    <section class="hoja">
      <form data-form="sumar" class="fila">${campo('nombre', 'maxlength="14" placeholder="Nombre" aria-label="Nombre del jugador" enterkeyhint="done"')}<button class="nota">Sumar</button></form>
      ${p().jugadores.length ? `<ul class="lista">${p().jugadores.map(j => `<li>${esc(j.nombre)}${boton('sacar', 'Sacar', 'chato', j.id)}</li>`).join('')}</ul>` : '<p>Sumá al menos dos jugadores, en el orden en que están sentados.</p>'}
    </section>
    <section class="hoja">${ajustes(p())}</section>
    <div class="abajo"><button data-a="empezar" class="nota" ${p().jugadores.length < 2 ? 'disabled' : ''}>Empezar</button></div>`,

  local: () => {
    const x = p();
    if (x.fase === 'fin' && local.paso !== 'resultado') return final(J.vista(x, x.jugadores[0].id), true);
    if (x.fase === 'elegir') {
      const quien = x.jugadores.find(j => J.destino(x, j.id).carta === null);
      const para = J.destino(x, quien.id);
      return `<h2>${esc(quien.nombre)}, elegile ${TEMAS[x.tema].elegi} a ${esc(para.nombre)}</h2><p>${esc(para.nombre)} no puede mirar la pantalla.</p>
        ${formElegir(x)}
        <div class="abajo">${salir()}</div>`;
    }
    if (local.paso === 'resultado') {
      const u = x.ultimo, gano = u.arriesgo && u.r === 'si', sigue = x.fase === 'turno' && x.jugadores[x.turno].id === u.id;
      const titulo = gano ? '¡Era!' : u.arriesgo ? 'No es' : VOTO[u.r];
      return `<div class="crece medio abajo" style="align-content:center">${u.r === 'pista' ? `<p>Pista para ${esc(u.nombre)}</p><h2>${esc(u.texto)}</h2>` : `<p>${esc(u.nombre)} preguntó: ${esc(u.texto)}</p><p class="grande">${titulo}</p>`}
        ${u.corregida ? '<p>La app hizo la cuenta y corrigió la respuesta.</p>' : ''}</div>
        <div class="abajo">${x.fase === 'fin' ? boton('verfinal', 'Ver cómo quedó', 'nota') : sigue ? boton('nota', 'Seguir preguntando', 'nota')
          : `<p>Pasale el celular a <strong>${esc(x.jugadores[x.turno].nombre)}</strong>.</p>${boton('nota', `Soy ${esc(x.jugadores[x.turno].nombre)}`, 'nota')}`}</div>`;
    }
    const actual = x.jugadores[x.turno];
    if (x.fase === 'voto' && local.paso === 'carta') return `<h2>${esc(x.pregunta.texto)}</h2><div class="numero ${chica(x)}">${carta(x, actual.carta)}</div>${laFicha(x, actual.carta)}${respuestas(null)}`;
    if (x.fase === 'voto') return `<div class="crece medio abajo" style="align-content:center"><h2>${esc(actual.nombre)}, ponete el celular en la frente</h2>
        <p>Con la pantalla hacia los demás. Preguntá en voz alta: ${esc(x.pregunta.texto)}</p></div>
        <div class="abajo"><p>Los demás tocan acá cuando ${esc(actual.nombre)} ya no pueda ver.</p>${boton('mostrar', 'Mostrar el papelito', 'nota')}</div>`;
    return `<h2>Turno de ${esc(actual.nombre)}</h2>${preguntar(J.vista(x, actual.id))}${salir()}`;
  },

  entrar: () => `<div>${boton('inicio', 'Volver', 'chato')}<h2>Jugar cada uno en su teléfono</h2></div>
    <section class="hoja"><label>Tu nombre${campo('nombre', 'maxlength="14"')}</label></section>
    <form data-form="entrar" class="hoja"><label>Código de la sala${campo('codigo', 'maxlength="4" placeholder="4 letras" autocapitalize="characters" enterkeyhint="go"')}</label><button class="fuerte">Entrar a la sala</button></form>
    <div class="abajo">${boton('crear', 'Crear una sala nueva', 'nota')}</div>`,

  conectando: () => `<div class="crece medio abajo" style="align-content:center"><h2>Conectando con la sala…</h2><p>La primera vez puede tardar cerca de un minuto.</p></div>${boton('inicio', 'Cancelar', 'chato')}`,

  virtual: () => {
    const v = red, jefe = v.anfitrion === v.yo;
    const actual = v.jugadores.find(j => j.id === v.turno);
    if (v.fase === 'fin') return final(v, jefe);
    if (v.fase === 'sala') {
      const link = `${location.origin}${location.pathname}?sala=${v.sala}`;
      return `<h2>Pasales este código a tus amigos</h2><div class="papelito codigo" aria-label="Código ${v.sala.split('').join(' ')}">${v.sala}</div>
        <div class="fila"><div class="qr" role="img" aria-label="Código QR para entrar a la sala">${qr(link)}</div><div class="crece">${boton('compartir', 'Compartir link', '', link)}</div></div>
        <section class="hoja"><h3>${v.jugadores.length === 1 ? 'Por ahora estás solo en la sala' : `Son ${v.jugadores.length} en la sala`}</h3><ul class="lista">${v.jugadores.map(j => `<li>${esc(j.nombre)}${j.id === v.yo ? ' (vos)' : ''}${j.conectado ? '' : ' (sin conexión)'}${jefe && j.id !== v.yo ? boton('sacar', 'Sacar', 'chato', j.id) : ''}</li>`).join('')}</ul></section>
        ${jefe ? `<section class="hoja">${ajustes(v)}</section>` : `<p>Categoría: ${TEMAS[v.tema].nombre}${v.tema === 'numeros' ? `, del 1 al ${v.max}` : ''}, ${v.modo === 'azar' ? 'al azar' : 'eligen ustedes'}. Cada turno: ${RITMO[v.ritmo].toLowerCase()}.</p>`}
        <div class="abajo">${jefe ? `<button data-a="empezar" class="nota" ${v.jugadores.length < 2 ? 'disabled' : ''}>Empezar</button>` : '<p>Empieza cuando lo decida quien maneja la sala.</p>'}${boton('salir', 'Salir de la sala', 'chato')}</div>`;
    }
    if (v.fase === 'elegir') return v.yaElegi
      ? `<h2>Esperando a que los demás elijan</h2>${jefe ? `<p>Si alguien no contesta, podés repartir al azar los que faltan.</p>${boton('completar', 'Repartir los que faltan', 'nota')}` : ''}<div class="abajo">${salir()}</div>`
      : `<h2>Elegile ${TEMAS[v.tema].elegi} a ${esc(v.leElijoA)}</h2>${formElegir(v)}<div class="abajo">${salir()}</div>`;

    const yo = v.jugadores.find(j => j.id === v.yo), miTurno = v.turno === v.yo, u = v.ultimo;
    const mesa = `<ul class="mesa ${chica(v)}">${v.jugadores.filter(j => !j.fuera).map(j => `<li class="${j.id === v.turno ? 'actual' : ''} ${j.conectado ? '' : 'ausente'}"><div class="papelito ${j.carta === null ? '' : chica(v)}">${carta(v, j.carta)}</div>${j.id === v.yo ? 'Vos' : esc(j.nombre)}${j.puesto ? `<br>${v.ritmo === 'adivinar' ? `en ${j.historial.length}` : `${j.puesto}.º`}` : ''}${j.conectado ? '' : '<br>sin conexión'}</li>`).join('')}</ul>`;
    const banda = u ? `<p class="banda">${u.id === v.yo ? 'Vos' : esc(u.nombre)}: ${esc(u.texto)} <strong>${VOTO[u.r]}</strong>${u.corregida ? ' (lo corrigió la app)' : ''}</p>` : '';
    let centro;
    if (v.fase === 'voto') {
      const faltan = v.jugadores.filter(j => j.conectado && j.id !== v.turno && !v.votaron.includes(j.id)).map(j => (j.id === v.yo ? 'vos' : esc(j.nombre)));
      centro = miTurno
        ? `<h2>${esc(v.pregunta.texto)}</h2><p>${faltan.length ? `Falta que contesten: ${faltan.join(', ')}.` : 'Esperando que alguien se conecte.'}</p>${v.votaron.length ? boton('cerrar', 'No esperar más', 'nota') : ''}`
        : `<section class="hoja"><div><h3>${tiene(v, actual)} y ${v.pregunta.arriesgo ? 'arriesga' : 'pregunta'}:</h3>${laFicha(v, actual.carta)}</div><h2>${esc(v.pregunta.texto)}</h2>${respuestas(v.miVoto)}${v.miVoto ? `<p>Falta: ${faltan.join(', ')}.</p>` : ''}</section>`;
    } else centro = miTurno ? `<h2>Te toca preguntar</h2>${preguntar(v)}` : `<h2>${esc(actual.nombre)} está pensando su pregunta</h2>`;
    if (!miTurno && !actual.conectado) centro += boton('saltar', `Pasar el turno de ${esc(actual.nombre)}`);
    const notas = miTurno && v.fase === 'turno' ? '' : `<section class="hoja"><h3>Lo que ya preguntaste</h3>${historial(yo.historial, 'Todavía no preguntaste nada.')}</section>`;
    return mesa + banda + centro + notas + salir();
  },
};

function qr(texto) {
  const q = window.qrcode(0, 'M');
  q.addData(texto);
  q.make();
  return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}

let pintado = '';
function pintar(arriba = false) {
  const html = PANTALLAS[pantalla]();
  app.className = pantalla === 'inicio' ? 'tapa' : pantalla === 'local' && p().fase === 'voto' && local.paso === 'carta' ? 'carta' : '';
  document.documentElement.style.background = document.body.style.background = app.className === 'carta' ? 'var(--nota)' : '';
  if (html !== pintado) {
    const foco = document.activeElement?.dataset?.campo, desde = document.activeElement?.selectionStart;
    const corrida = app.querySelector('.sugerencias')?.scrollLeft;
    app.innerHTML = pintado = html;
    if (corrida) app.querySelector('.sugerencias')?.scrollTo(corrida, 0);
    for (const el of app.querySelectorAll('[data-campo]')) el.value = campos[el.dataset.campo];
    const el = foco && document.getElementById(foco);
    if (el) { el.focus({ preventScroll: true }); el.setSelectionRange(desde, desde); }
  } else for (const el of app.querySelectorAll('[data-campo]')) if (el.value !== campos[el.dataset.campo]) el.value = campos[el.dataset.campo];
  entendido();
  if (arriba) scrollTo(0, 0);
}
function ir(a) { callar(); eligeTema = false; pantalla = a; confirmaSalir = false; pintar(true); }

// ---------- Conexion (modo Virtual) ----------
const BASE = (window.SERVIDOR || location.origin).replace(/\/$/, '');
let ws = null, reintento = null, primerMensaje = null, alConectarFalla = 0;

async function hayServidor() {
  try {
    const r = await fetch(BASE + '/salud', { cache: 'no-store' });
    return r.ok && (await r.text()).trim() === 'ok';
  } catch { return false; }
}

async function conectar(mensaje) {
  primerMensaje = mensaje;
  alConectarFalla = 0;
  ir('conectando');
  const hay = await hayServidor();
  if (pantalla !== 'conectando') return;
  if (!hay) { ir('entrar'); return avisar('Las salas virtuales no están disponibles acá. Mientras tanto, pueden jugar en Local.'); }
  abrir();
}

function abrir() {
  clearTimeout(reintento);
  const esta = ws = new WebSocket(BASE.replace(/^http/, 'ws') + '/ws');
  esta.onopen = () => {
    const sesion = sesionViva ?? memoria.leer('sesion');
    esta.send(JSON.stringify(primerMensaje ?? { t: 'volver', ...sesion }));
  };
  esta.onmessage = e => { if (ws === esta) recibir(JSON.parse(e.data)); };
  esta.onclose = () => {
    if (ws !== esta) return;
    ws = null;
    if (!sesionViva) {
      if (pantalla === 'conectando') { ir('entrar'); avisar('No se pudo conectar con la sala. Probá de nuevo o cambiá de wifi a datos.'); }
      return;
    }
    if (pantalla === 'virtual') avisar('Se cortó la conexión. Volviendo a entrar…');
    reintento = setTimeout(abrir, Math.min(1000 * 2 ** alConectarFalla++, 10_000));
  };
}

let sesionViva = memoria.leer('sesion');

function recibir(m) {
  if (m.t === 'entraste') {
    primerMensaje = null;
    sesionViva = { sala: m.sala, token: m.token };
    memoria.guardar('sesion', sesionViva);
    tachados = {};
    memoria.guardar('tachados', tachados);
  } else if (m.t === 'estado') {
    alConectarFalla = 0;
    const cambio = !red || red.fase !== m.fase || red.turno !== m.turno;
    if (m.fase === 'sala' && Object.keys(tachados).length) { tachados = {}; memoria.guardar('tachados', tachados); }
    if (cambio || red.movida !== m.movida) nuevoTurno();
    red = m;
    const nueva = pantalla !== 'virtual';
    pantalla = 'virtual';
    pintar(nueva || cambio);
  } else if (m.t === 'afuera') {
    cortar();
    ir('entrar');
    avisar(m.texto);
  } else if (m.t === 'aviso') {
    if (pantalla === 'conectando') { cortar(); ir('entrar'); }
    avisar(m.texto);
  }
}

function cortar() {
  clearTimeout(reintento);
  sesionViva = null;
  red = null;
  primerMensaje = null;
  memoria.guardar('sesion', null);
  const vieja = ws;
  ws = null;
  vieja?.close();
}

function mandar(m) {
  if (ws?.readyState === 1) ws.send(JSON.stringify(m));
  else avisar('Sin conexión. Probá en unos segundos.');
}
setInterval(() => { if (ws?.readyState === 1) ws.send('{"t":"latido"}'); }, 20_000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && sesionViva && pantalla === 'virtual' && ws?.readyState !== 1 && ws?.readyState !== 0) abrir();
});

// ---------- Voz ----------
function callar() { oido?.abort(); oido = null; oyendo = null; }

function dictar(id) {
  if (oyendo === id) { oido.stop(); return; }
  callar();
  const este = oido = new Voz();
  oyendo = id;
  Object.assign(este, { lang: 'es-AR', interimResults: true, continuous: false });
  este.onresult = e => {
    if (oido !== este) return;
    const dicho = [...e.results].map(r => r[0].transcript).join('').trim();
    campos[id] = id === 'pregunta' ? `¿${dicho.replace(/[¿?.]/g, '').replace(/^./, c => c.toUpperCase())}?` : dicho.replace(/[.]$/, '');
    const el = document.getElementById(id);
    if (el) el.value = campos[id];
    entendido();
  };
  este.onerror = e => {
    if (oido !== este || e.error === 'aborted') return;
    avisar({ 'not-allowed': 'Falta permiso para usar el micrófono. También podés dictar con el micrófono del teclado.', 'no-speech': 'No se escuchó nada. Tocá el micrófono y probá de nuevo.' }[e.error]
      ?? 'La voz no anda en este navegador. Probá con el micrófono del teclado.');
  };
  este.onend = () => { if (oido === este) { oido = null; oyendo = null; pintar(); } };
  try { este.start(); } catch { callar(); avisar('No se pudo usar el micrófono.'); }
  pintar();
}

function tacharVarios(cumple) {
  const id = idActual();
  tachados[id] = [...new Set([...(tachados[id] ?? []), ...MONTOS.filter(cumple)])];
  memoria.guardar('tachados', tachados);
  sel = null;
  pintar();
}

// ---------- Acciones ----------
const enRed = () => pantalla === 'virtual';
const idActual = () => (enRed() ? red.yo : p().jugadores[p().turno].id);

function jugada(mensaje, enLocal) {
  if (enRed()) return mandar(mensaje);
  enLocal();
  guardarLocal();
  pintar(true);
}

const acciones = {
  inicio() { cortar(); ir('inicio'); },
  local() {
    if (p().fase === 'fin') J.volverASala(p());
    else if (p().fase !== 'sala') {
      const { jugadores, max, modo, ritmo, tema, usadas } = p();
      local.partida = { ...J.nuevaPartida(), max, modo, ritmo, tema, usadas };
      for (const j of jugadores) J.agregar(local.partida, j.id, j.nombre);
    }
    campos.nombre = '';
    ir('armar');
  },
  seguir() { if (local.paso === 'carta') local.paso = 'tapa'; nuevoTurno(); ir('local'); },
  virtual() { campos.nombre = memoria.leer('nombre') ?? ''; ir('entrar'); },
  sumar() {
    J.agregar(p(), 'l' + Date.now() + Math.random().toString(36).slice(2, 6), campos.nombre);
    campos.nombre = '';
    guardarLocal(); pintar();
    document.getElementById('nombre').focus();
  },
  sacar(id) { jugada({ t: 'quitar', id }, () => J.quitar(p(), id)); },
  vertemas() { eligeTema = !eligeTema; pintar(); },
  tema(t) { eligeTema = false; jugada({ t: 'configurar', tema: t }, () => J.configurar(p(), { tema: t })); },
  max(n) { jugada({ t: 'configurar', max: +n }, () => J.configurar(p(), { max: +n })); },
  modo(m) { jugada({ t: 'configurar', modo: m }, () => J.configurar(p(), { modo: m })); },
  ritmo(r) { jugada({ t: 'configurar', ritmo: r }, () => J.configurar(p(), { ritmo: r })); },
  empezar() {
    jugada({ t: 'empezar' }, () => {
      J.empezar(p());
      tachados = {}; memoria.guardar('tachados', tachados);
      nuevoTurno(); local.paso = 'nota'; pantalla = 'local';
    });
  },
  elegir(monto) {
    const v = enRed() ? red : p();
    const valor = v.tema === 'dolares' ? +monto : v.tema !== 'numeros' ? campos.numero : /^\d+$/.test(campos.numero.trim()) ? +campos.numero : 0;
    if (enRed()) { mandar({ t: 'elegir', valor }); return; }
    const x = p(), quien = x.jugadores.find(j => J.destino(x, j.id).carta === null);
    J.elegir(x, quien.id, valor);
    campos.numero = '';
    guardarLocal(); pintar(true);
  },
  completar() { mandar({ t: 'completar' }); },
  sugerir(t) {
    campos.pregunta = t;
    pintar();
    const el = document.getElementById('pregunta');
    if (!t.endsWith('?')) { el.focus(); el.setSelectionRange(t.length, t.length); }
  },
  preguntar() {
    jugada({ t: 'preguntar', texto: campos.pregunta }, () => {
      J.preguntar(p(), idActual(), campos.pregunta);
      local.paso = p().fase === 'voto' ? 'tapa' : 'resultado'; // "¿Es el 50?" cuenta como arriesgar
      nuevoTurno();
    });
  },
  tocar(n) { sel = sel === +n ? null : +n; pintar(); },
  tachar(n) {
    const id = idActual(), lista = tachados[id] ?? [];
    tachados[id] = lista.includes(+n) ? lista.filter(x => x !== +n) : [...lista, +n];
    memoria.guardar('tachados', tachados);
    sel = null; pintar();
  },
  tacharhasta(n) { tacharVarios(m => m <= +n); },
  tachardesde(n) { tacharVarios(m => m >= +n); },
  dictar,
  pista() { jugada({ t: 'pista' }, () => { J.pista(p(), idActual()); local.paso = 'resultado'; nuevoTurno(); }); },
  arriesgar(n) {
    const valor = TEMAS[(enRed() ? red : p()).tema].tipo === 'texto' ? campos.arriesgo : +n;
    jugada({ t: 'arriesgar', valor }, () => {
      J.arriesgar(p(), idActual(), valor);
      local.paso = p().fase === 'voto' ? 'tapa' : 'resultado';
      nuevoTurno();
    });
  },
  mostrar() { local.paso = 'carta'; guardarLocal(); pintar(true); },
  votar(voto) { jugada({ t: 'votar', voto }, () => { J.responder(p(), voto); local.paso = 'resultado'; }); },
  cerrar() { mandar({ t: 'cerrar' }); },
  nota() { local.paso = 'nota'; nuevoTurno(); guardarLocal(); pintar(true); },
  verfinal() { acciones.nota(); },
  saltar() { jugada({ t: 'saltar' }, () => { J.saltar(p(), idActual()); nuevoTurno(); }); },
  otra() { jugada({ t: 'otra' }, () => { J.volverASala(p()); campos.nombre = ''; pantalla = 'armar'; }); },
  pedirsalir() { confirmaSalir = true; pintar(); },
  nosalir() { confirmaSalir = false; pintar(); },
  salir() {
    if (enRed()) { mandar({ t: 'salir' }); cortar(); }
    ir('inicio');
  },
  crear() {
    if (!campos.nombre.trim()) return avisar('Escribí tu nombre.');
    memoria.guardar('nombre', campos.nombre.trim());
    conectar({ t: 'crear', nombre: campos.nombre });
  },
  entrar() {
    if (!campos.nombre.trim()) return avisar('Escribí tu nombre.');
    if (campos.codigo.trim().length !== 4) return avisar('El código tiene 4 letras.');
    memoria.guardar('nombre', campos.nombre.trim());
    conectar({ t: 'entrar', sala: campos.codigo.trim(), nombre: campos.nombre });
  },
  async compartir(link) {
    try {
      if (navigator.share) await navigator.share({ title: 'En la frente', text: `Entrá a jugar con el código ${red.sala}`, url: link });
      else { await navigator.clipboard.writeText(link); avisar('Link copiado.'); }
    } catch (e) { if (e.name !== 'AbortError') avisar(`Pasales el código: ${red.sala}`); }
  },
};

function hacer(accion, valor) {
  try { acciones[accion](valor); } catch (e) { if (e instanceof J.Aviso) avisar(e.message); else throw e; }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) hacer(b.dataset.a, b.dataset.v); });
document.addEventListener('submit', e => { e.preventDefault(); hacer(e.target.dataset.form); });
document.addEventListener('input', e => { const c = e.target.dataset.campo; if (c) { campos[c] = e.target.value; entendido(); } });

// ---------- Arranque ----------
const codigo = new URLSearchParams(location.search).get('sala');
if (codigo) {
  campos.codigo = codigo.toUpperCase().slice(0, 4);
  history.replaceState(null, '', location.pathname);
}
if (sesionViva && (!codigo || sesionViva.sala === campos.codigo)) { pantalla = 'conectando'; pintar(); abrir(); }
else { sesionViva = null; pantalla = codigo ? 'entrar' : 'inicio'; pintar(); }

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
