# Corre y Anda · Intervalos

App web para entrenar por intervalos de correr y andar. Eliges cuánto corres, cuánto andas y cuántas veces lo repites, con calentamiento y vuelta a la calma opcionales.

## Qué hace

- Configuración con botones − / +, sesiones rápidas y vista previa de la sesión a escala.
- Cronómetro a pantalla completa: rojo cuando toca correr, azul cuando toca andar.
- **Funciona en segundo plano**: al empezar se genera una pista de audio con todos los pitidos de la sesión. Se puede bloquear el móvil o cambiar de app y los avisos siguen sonando; al volver, el cronómetro está sincronizado.
  - 3 pitidos cortos subiendo → a correr
  - 2 pitidos largos graves → a andar
  - tic · tic · tic → quedan 3 segundos
- Con la pantalla encendida, además, avisos por voz y vibración (la vibración no funciona en iPhone).
- Pausa, saltar tramo y terminar, también desde los controles multimedia de la pantalla de bloqueo.
- Se instala como app (PWA) y abre sin conexión.

## Archivos (todos en la raíz del repositorio)

| Archivo | Para qué sirve |
|---|---|
| `index.html` | Estructura de la app |
| `style.css` | Estilos |
| `script.js` | Lógica, cronómetro y generación del audio |
| `manifest.webmanifest` | Datos para instalarla como app |
| `service-worker.js` | Guarda la app para abrirla sin conexión |
| `corre.svg`, `corre-192.png`, `corre-512.png`, `apple-touch-icon.png` | Iconos |

## Publicar en GitHub Pages

1. Sube todos los archivos a la raíz del repositorio.
2. Settings → Pages → Deploy from a branch → `main` / `(root)` → Save.
3. Abre `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/` en el móvil y añádela a la pantalla de inicio.

## Actualizar

Al subir cambios, cambia la versión en `service-worker.js` (`corre-y-anda-v1` → `v2`…) para que los móviles cojan la versión nueva.
