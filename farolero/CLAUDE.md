# Farolero

Juego de supervivencia contra hordas en 3D low poly. JavaScript con módulos nativos y Three.js; sin compilación ni dependencias de npm. Se publica en GitHub Pages, así que todas las rutas son relativas.

## Comandos

- Jugar: `python -m http.server 8000` y abrir http://localhost:8000
- Pruebas: `npm test`
- Balance: `npm run simulate`

## Reglas

- `sim.js`, `world.js` y `config.js` no usan DOM ni Three.js: deben correr en Node.
- Los números de balance van solo en `config.js`.
- La simulación avanza en pasos fijos de 1/60 s y usa `run.rand()`, nunca `Math.random()`, para que una semilla repita la partida.
- `sim.js` avisa lo que pasa con `run.events`; `view.js` y `audio.js` reaccionan. La vista no modifica la partida.
- Todo lo que se repite en pantalla se dibuja con `Swarm` (instancias). No crees un `Mesh` por enemigo.
- Los modelos se arman en `models.js` con `part()`: `glow` es brillo propio y `limb` es la articulación.
- `vendor/three.js` solo exporta lo que se usa. Para agregar una clase hay que volver a empaquetarlo.
- Código en inglés; comentarios y textos del juego en español.

## Agregar contenido

- **Enemigo:** `ENEMIES` y `SPAWN_TABLE` en `config.js`, modelo en `models.js`, `MOB_LIMIT` y dibujo en `view.js`.
- **Arma:** `WEAPONS` en `config.js`, comportamiento en `updateWeapons`, efecto en `view.js`, ícono en `icons.js`.

Con `#prueba` en la dirección, `window.farolero` expone la partida en la consola.
