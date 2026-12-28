# En la frente

Juego web para grupos. Cada jugador tiene un papelito que ven todos menos él, y lo adivina con preguntas de sí o no. Tiene más de veinte categorías, una mezcla de todas y un mazo propio que escriben los jugadores.

- **Local:** un solo celular que se van pasando. No necesita servidor.
- **Virtual:** cada uno en su teléfono, en una sala con código. Necesita el servidor.

## Probarlo en la compu

Hace falta Node 20 o más nuevo.

```
npm install
npm start        # http://localhost:3000
npm test
```

## Archivos

| Archivo | Qué hace |
|---|---|
| `publico/juego.js` | Reglas y lector de preguntas. Lo usan los dos modos |
| `publico/mazos.js` | Categorías, primeros mazos y comparación de nombres |
| `publico/cartas.js` | El resto de los mazos. Para sumar una carta, agregar un renglón |
| `publico/app.js` | Pantallas, partida local y conexión con la sala |
| `publico/voz.js` | Dictado: reintentos, avisos y elección de lo que mejor se entiende |
| `publico/index.html` | Página y estilos |
| `publico/ranking.html` | Partidas empezadas y categorías más jugadas, en `/ranking` |
| `servidor.js` | Sirve la web y maneja las salas |
| `contador.js` | Cuenta partidas y categorías |
| `pruebas/` | Pruebas de las reglas y del servidor |

## Reglas

- Cada jugador hace una pregunta y pasa el turno, sea cual sea la respuesta. Gana quien adivina primero. Arriesgar también usa el turno.
- Opción al armar la partida: turnos "hasta adivinar". Ahí juegan todos y gana quien usa menos intentos.
- Las preguntas de cada uno, con sus respuestas, quedan a la vista.
- Si la app entiende la pregunta (mayor, menor, entre, par, primo, múltiplo, termina en...), hace la cuenta, corrige una respuesta equivocada y tacha los números. Las demás las decide la mayoría.
- "¿Es el 50?" cuenta como arriesgar.
- En dólares no valen preguntas sobre el número: se pregunta qué se puede comprar o tener.
- Al arriesgar un nombre, la app perdona errores chicos. Si no lo reconoce, deciden los demás.
- Con nombres se pueden pedir hasta tres pistas. Cada una usa el turno.
- El micrófono usa el dictado del navegador. Donde no existe, el botón no aparece.
- El servidor nunca le manda a un jugador su propia carta hasta que lo adivina o termina la partida.

## Publicarlo

Está en Render, con plan gratuito: https://en-la-frente.onrender.com. Se creó como Web Service desde la dirección pública del repo, así que los cambios no se publican solos: después de subirlos, en Render hay que tocar Manual Deploy > Deploy latest commit. Ese plan se duerme a los 15 minutos sin uso y tarda cerca de un minuto en despertar. Las partidas están en memoria: si el servidor se reinicia, se pierden.

Si la web se publica aparte (GitHub Pages, por ejemplo), poner la dirección del servidor en `window.SERVIDOR`, en `publico/index.html`.

## Contador

Suma uno cada vez que empieza una partida, con su modo y su categoría. No guarda nombres, preguntas ni direcciones. Las partidas locales sin internet no se cuentan.

En Render los totales se guardan en [Abacus](https://github.com/JasonLovesDoggo/abacus), un contador público y abierto, porque el plan gratuito borra el disco. Como cualquiera puede sumar, el número es orientativo. En la compu se cuenta en memoria.

## Licencia

MIT. Incluye qrcode-generator (MIT), Permanent Marker (Apache 2.0) y Figtree (SIL OFL 1.1).
