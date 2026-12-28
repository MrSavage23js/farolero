# Farolero

Juego 3D low poly de supervivencia contra hordas. Eres un farolero en un panteón de noche: tus armas atacan solas, tú te mueves, esquivas y eliges mejoras. Aguanta ocho minutos, vence al Gran Nahual y haz que amanezca.

![Partida de Farolero](docs/captura.png)

## Controles

| Acción | Teclado | Celular | Control |
|---|---|---|---|
| Moverse | WASD o flechas | Arrastrar el dedo | Palanca izquierda |
| Esquivar | Espacio o Shift | Botón naranja | Botón A |
| Elegir mejora | 1, 2, 3 | Tocar la tarjeta | |
| Cambiar opciones | R | Botón | |
| Pausa | Esc o P | Botón | |
| Sonido | M | Menú o pausa | |

## Qué incluye

- 6 armas con 5 niveles y 7 amuletos. En cada partida caben 4 de cada uno.
- 4 tipos de enemigos, dos encuentros con el Nahual y un jefe final.
- Un altar con mejoras permanentes que se compran con monedas.
- Mundo infinito generado por parcelas, con luces, sombras y brillo.
- Música y efectos generados por código.
- Tres niveles de gráficos, que bajan solos si el equipo no alcanza.

## Ejecutarlo

No hay que instalar ni compilar nada, pero necesita un servidor local; no funciona con doble clic en `index.html`.

```bash
python -m http.server 8000
```

Abre http://localhost:8000.

## Pruebas y balance

Con Node 22 o posterior:

```bash
npm test            # reglas del juego
npm run simulate    # juega partidas completas sin pantalla
```

## Estructura

```
src/config.js   todos los números de balance
src/sim.js      reglas de la partida (sin gráficos, corre en Node)
src/world.js    generación del mundo y obstáculos
src/models.js   modelos 3D hechos con código
src/view.js     escena, luces, efectos y cámara
src/ui.js       marcador, menús y tarjetas
src/audio.js    música y efectos
src/input.js    teclado, táctil y control
src/save.js     progreso en localStorage
src/main.js     une todo
vendor/         Three.js r188 empaquetado
```

## Créditos

- [Three.js](https://threejs.org), licencia MIT (`vendor/three-LICENSE.txt`).
- Tipografías Grenze Gotisch y Alegreya Sans, licencia SIL OFL (`fonts/`).
- Los modelos, íconos, música y efectos son propios del proyecto.
