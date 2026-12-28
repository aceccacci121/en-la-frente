// Sirve la web y maneja las salas del modo Virtual. Las partidas viven en memoria: no hay base de datos.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { randomInt, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import * as juego from './publico/juego.js';
import { crearContador } from './contador.js';

const PUBLICO = fileURLToPath(new URL('./publico/', import.meta.url));
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png',
  '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2',
};
const LETRAS = 'BCDFGHJKMNPQRSTVWXYZ'; // sin vocales: no se arman palabras
const MAX_SALAS = 500;
const SALA_VACIA_MS = 30 * 60_000;
const SIN_SENAL_MS = 60_000;

export function crearServidor(contador = crearContador()) {
  const salas = new Map(); // codigo -> { codigo, partida, sesiones: Map(token -> {id, ws}), vaciaDesde }

  const cupos = new Map(); // direccion -> partidas locales anotadas en el ultimo minuto
  let minuto = 0;

  // Una partida local empieza en el celular: avisa solo la categoria.
  function anotarLocal(req, res) {
    const ahora = Math.floor(Date.now() / 60_000);
    if (ahora !== minuto) { minuto = ahora; cupos.clear(); }
    const quien = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress).split(',')[0];
    const van = (cupos.get(quien) ?? 0) + 1;
    cupos.set(quien, van);
    if (van > 10) return res.writeHead(429).end();
    let texto = '';
    req.setEncoding('utf8');
    req.on('error', () => {});
    req.on('data', d => { texto += d; if (texto.length > 100) req.destroy(); });
    req.on('end', () => res.writeHead(contador.partida(texto, 'local') ? 204 : 400).end());
  }

  const http = createServer(async (req, res) => {
    const ruta = new URL(req.url, 'http://x').pathname;
    if (ruta === '/salud') return res.writeHead(200, { 'content-type': 'text/plain' }).end('ok');
    if (ruta === '/partida') return req.method === 'POST' ? anotarLocal(req, res) : res.writeHead(405).end();
    if (ruta === '/ranking.json') {
      try {
        const datos = JSON.stringify(await contador.ranking());
        return res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }).end(datos);
      } catch (e) {
        console.error(e.message);
        return res.writeHead(503).end();
      }
    }
    const archivo = ruta === '/' ? 'index.html' : ruta === '/ranking' ? 'ranking.html' : ruta.slice(1);
    if (!/^[\w-]+\.\w+$/.test(archivo)) return res.writeHead(404).end();
    try {
      const datos = await readFile(join(PUBLICO, archivo));
      res.writeHead(200, {
        'content-type': TIPOS[extname(archivo)] ?? 'application/octet-stream',
        'cache-control': 'no-cache', 'x-content-type-options': 'nosniff',
      }).end(datos);
    } catch {
      res.writeHead(404).end();
    }
  });

  const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 2048 });
  const enviar = (ws, datos) => { if (ws?.readyState === 1) ws.send(JSON.stringify(datos)); };

  function anfitrion(sala) {
    const js = sala.partida.jugadores;
    return (js.find(j => j.conectado) ?? js[0])?.id;
  }

  function difundir(sala) {
    const jefe = anfitrion(sala);
    for (const { id, ws } of sala.sesiones.values()) {
      enviar(ws, { t: 'estado', sala: sala.codigo, anfitrion: jefe, ...juego.vista(sala.partida, id) });
    }
  }

  function crearSala() {
    if (salas.size >= MAX_SALAS) throw new juego.Aviso('No quedan salas libres. Probá en un rato.');
    let codigo;
    do codigo = Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join(''); while (salas.has(codigo));
    const sala = { codigo, partida: juego.nuevaPartida(), sesiones: new Map(), vaciaDesde: null };
    salas.set(codigo, sala);
    return sala;
  }

  function entrar(ws, sala, nombre) {
    const id = randomUUID().slice(0, 8);
    const token = randomUUID();
    juego.agregar(sala.partida, id, nombre);
    sala.sesiones.set(token, { id, ws });
    Object.assign(ws, { sala, id, token });
    enviar(ws, { t: 'entraste', sala: sala.codigo, token });
  }

  function soltar(ws) {
    const { sala, token, id } = ws;
    ws.sala = null;
    const sesion = sala?.sesiones.get(token);
    if (!sesion || sesion.ws !== ws) return; // ya volvio con otra conexion
    sesion.ws = null;
    juego.conexion(sala.partida, id, false);
    if (![...sala.sesiones.values()].some(s => s.ws)) sala.vaciaDesde = Date.now();
    difundir(sala);
  }

  const soloAnfitrion = (sala, id) => {
    if (anfitrion(sala) !== id) throw new juego.Aviso('Eso lo maneja quien creó la sala.');
  };

  const acciones = {
    configurar: (s, id, m) => { soloAnfitrion(s, id); juego.configurar(s.partida, m); },
    empezar: (s, id) => { soloAnfitrion(s, id); juego.empezar(s.partida); contador.partida(s.partida.tema, 'virtual'); },
    completar: (s, id) => { soloAnfitrion(s, id); juego.completarCartas(s.partida); },
    otra: (s, id) => { soloAnfitrion(s, id); juego.volverASala(s.partida); },
    quitar: (s, id, m) => {
      soloAnfitrion(s, id);
      if (s.partida.fase !== 'sala' || m.id === id) return;
      juego.quitar(s.partida, m.id);
      for (const [token, ses] of s.sesiones) {
        if (ses.id !== m.id) continue;
        s.sesiones.delete(token);
        if (ses.ws) { ses.ws.sala = null; enviar(ses.ws, { t: 'afuera', texto: 'Te sacaron de la sala.' }); }
      }
    },
    elegir: (s, id, m) => juego.elegir(s.partida, id, m.valor),
    preguntar: (s, id, m) => juego.preguntar(s.partida, id, m.texto),
    arriesgar: (s, id, m) => juego.arriesgar(s.partida, id, m.valor),
    votar: (s, id, m) => juego.votar(s.partida, id, m.voto),
    cerrar: (s, id) => juego.cerrarVotos(s.partida, id),
    pista: (s, id) => juego.pista(s.partida, id),
    saltar: (s, id) => juego.saltar(s.partida, id),
  };

  function atender(ws, m) {
    if (m.t === 'latido') return;
    if (m.t === 'crear' || m.t === 'entrar') {
      if (ws.sala) return;
      let sala;
      if (m.t === 'crear') {
        if (!String(m.nombre ?? '').trim()) throw new juego.Aviso('Escribí tu nombre.');
        sala = crearSala();
      } else {
        if (++ws.intentos > 15) return ws.close();
        sala = salas.get(String(m.sala ?? '').toUpperCase());
        if (!sala) throw new juego.Aviso('No existe una sala con ese código.');
      }
      entrar(ws, sala, m.nombre);
      sala.vaciaDesde = null;
      return difundir(sala);
    }
    if (m.t === 'volver') {
      const sala = salas.get(String(m.sala ?? ''));
      const sesion = sala?.sesiones.get(String(m.token ?? ''));
      if (!sesion) return enviar(ws, { t: 'afuera', texto: 'Esa sala ya se cerró.' });
      if (sesion.ws && sesion.ws !== ws) { sesion.ws.sala = null; sesion.ws.close(); }
      sesion.ws = ws;
      Object.assign(ws, { sala, id: sesion.id, token: m.token });
      sala.vaciaDesde = null;
      juego.conexion(sala.partida, sesion.id, true);
      return difundir(sala);
    }
    const { sala, id, token } = ws;
    if (!sala) return enviar(ws, { t: 'afuera', texto: 'No estás en ninguna sala.' });
    if (m.t === 'salir') {
      sala.sesiones.delete(token);
      ws.sala = null;
      juego.quitar(sala.partida, id);
      if (!sala.sesiones.size) salas.delete(sala.codigo);
      return difundir(sala);
    }
    if (!Object.hasOwn(acciones, m.t)) return;
    acciones[m.t](sala, id, m);
    difundir(sala);
  }

  wss.on('connection', ws => {
    Object.assign(ws, { sala: null, intentos: 0, visto: Date.now(), cupo: 0 });
    ws.on('error', () => {});
    ws.on('close', () => soltar(ws));
    ws.on('message', crudo => {
      ws.visto = Date.now();
      if (++ws.cupo > 100) return ws.close(); // mas de 100 mensajes en 10 segundos
      let m;
      try { m = JSON.parse(crudo); } catch { return; }
      if (!m || typeof m !== 'object') return;
      try {
        atender(ws, m);
      } catch (e) {
        if (e instanceof juego.Aviso) enviar(ws, { t: 'aviso', texto: e.message });
        else console.error(e);
      }
    });
  });

  const reloj = setInterval(() => {
    contador.reintentar();
    const ahora = Date.now();
    for (const ws of wss.clients) {
      ws.cupo = 0;
      if (ahora - ws.visto > SIN_SENAL_MS) ws.terminate();
    }
    for (const s of salas.values()) if (s.vaciaDesde && ahora - s.vaciaDesde > SALA_VACIA_MS) salas.delete(s.codigo);
  }, 10_000);
  http.on('close', () => clearInterval(reloj));

  return { http, wss, salas };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const puerto = process.env.PORT ?? 3000;
  // Render pone la direccion publica del servicio: cada copia del juego cuenta lo suyo.
  crearServidor(crearContador(process.env.RENDER_EXTERNAL_HOSTNAME)).http.listen(puerto, () => console.log(`En la frente: http://localhost:${puerto}`));
}
