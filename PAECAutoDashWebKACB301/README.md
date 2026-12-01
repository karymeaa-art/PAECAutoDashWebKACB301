# PAECAutoDashWebKACB301

AutoDash Web es una aplicación web diseñada como tablero digital para un vehículo eléctrico solar de dos plazas. Integra funciones de visualización de información, navegación, mantenimiento y reproducción multimedia, promoviendo la movilidad sustentable, la seguridad y la interacción intuitiva con el usuario.

## Desarrollo

Este proyecto usa React y Vite. Para iniciar el servidor de desarrollo:

```sh
npm install
npm run dev
```

Consulta la documentación de [Vite](https://vite.dev/) y [React](https://react.dev/) para más información.

## Centro multimedia

En la sección **Multimedia** puedes:

- **Spotify:** pegar un enlace de canción, álbum, playlist, episodio o programa, o una URI `spotify:...`. Se carga el Spotify Embed oficial. No se requiere una suscripción de AutoDash; Spotify aplica sus propios límites por cuenta, contenido y región. La reproducción y los controles disponibles en cuentas gratuitas dependen de Spotify.
- **YouTube:** pegar un enlace o un ID de video para cargar el reproductor oficial de YouTube. Se respetan los anuncios y las restricciones para reproducción integrada. Los títulos y miniaturas se solicitan al servicio público de oEmbed cuando está disponible.
- **Archivos locales:** seleccionar archivos de audio del dispositivo para crear una lista, reproducir, pausar, detener, saltar pistas y ajustar volumen; también se pueden seleccionar videos. El navegador determina los formatos realmente compatibles.

### Búsqueda de YouTube

La búsqueda usa YouTube Data API v3 y solo se habilita cuando se configura `VITE_YOUTUBE_API_KEY`. Crea un archivo `.env.local` en la raíz del proyecto:

```env
VITE_YOUTUBE_API_KEY=tu_clave_de_youtube_data_api
```

Reinicia Vite después de cambiar la variable. Una variable `VITE_` se incluye en el código que recibe el navegador; no es un secreto. Restringe la clave en Google Cloud Console (por API y sitio web) o integra la búsqueda mediante un backend propio antes de publicar. Sin clave, la reproducción por enlaces e IDs sigue disponible. El uso de YouTube Data API tiene cuota gratuita limitada y está sujeto a las condiciones de Google; no se añade un servicio de pago a AutoDash.

### Seguridad de video

YouTube y los videos locales permanecen bloqueados salvo que el navegador obtenga una velocidad GPS **directa**, con precisión de hasta 50 m, reciente (máximo 3 segundos) e igual a 0 km/h. Una velocidad desconocida, una señal perdida, permisos denegados, falta de HTTPS o lecturas de baja precisión bloquean el video. No se usa la velocidad simulada del velocímetro para autorizar reproducción. Spotify y el audio local no se bloquean por movimiento.

La API de geolocalización del navegador puede no exponer una velocidad GPS fiable, especialmente cuando el vehículo está detenido. En ese caso el video se mantiene bloqueado; esta aplicación web no recibe una señal certificada del vehículo y no debe considerarse un sistema de seguridad automotriz.

Los reproductores de Spotify y YouTube son contenido de terceros embebido. La disponibilidad, la autenticación o reproducción completa de Spotify, las restricciones de inserción de YouTube, los anuncios, la conectividad y la compatibilidad de formatos dependen de esos servicios y del navegador.

## Comprobaciones del módulo multimedia

Pruebas locales de validación de enlaces de Spotify/YouTube y de la regla de bloqueo por GPS:

```sh
node --test src/views/multimediaUtils.test.js
```

Para comprobar la interfaz compilada:

```sh
npm run build
```

La reproducción real de contenido externo requiere conexión a internet y debe verificarse en el navegador con las cuentas, permisos GPS, videos y archivos del usuario. La prueba automatizada no afirma haber validado esos servicios externos.
