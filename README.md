# PAECAutoDashWebKACB301

AutoDash Web es un panel digital para vehículos eléctricos solares de dos plazas. La aplicación centraliza información clave del recorrido, autonomía, clima, consumo y estado de la batería para ofrecer una experiencia más intuitiva, segura y sostenible.

## Descripción general

El proyecto combina una interfaz moderna con componentes interativos para simular el funcionamiento de un tablero de control eléctrico:

- Velocímetro y seguimiento de distancia del viaje
- Control de batería y estimación de autonomía
- Historial de recorridos y kilometraje acumulado
- Información climática en tiempo real
- Personalización visual del panel
- Navegación entre secciones del dashboard

## Tecnologías

- React
- Vite
- Leaflet
- CSS personalizado

## Requisitos

- Node.js 18 o superior
- npm

## Instalación

```bash
npm install
```

## Ejecución en modo desarrollo

```bash
npm run dev
```

La aplicación quedará disponible en el puerto local de Vite, normalmente en `http://localhost:5173`.

## Compilación para producción

```bash
npm run build
```

## Estructura principal

```text
src/
├── components/
│   ├── ClimaApi.jsx
│   ├── ControlBateria.jsx
│   ├── HistorialConsumo.jsx
│   ├── NavigationPanel.jsx
│   ├── Velocimetro.jsx
│   └── gpsLogic.js
├── views/
│   └── Dashboard.jsx
├── App.jsx
├── App.css
├── main.jsx
└── index.css
```

## Funcionalidades destacadas

- Medición de velocidad con actualización visual
- Registro de distancia recorrida por viaje
- Cálculo de consumo y autonomía estimada
- Persistencia local con `localStorage` para historial y configuración
- Cambios de tema y tonos personalizados del tablero

## Documentación adicional

Consulta la documentación oficial de [Vite](https://vite.dev/) y [React](https://react.dev/) para ampliar la información del proyecto.

## Centro multimedia

En **Multimedia > Spotify**, pega un enlace o URI `spotify:...` de canción, álbum, playlist, episodio o programa y selecciona **Cargar Spotify**. AutoDash usa Spotify Embed como reproductor principal. En playlists y álbumes, el reproductor oficial incluye la lista interactiva: desplázate dentro del Embed para recorrerla y selecciona canciones desde sus controles. La vista amplia permite ver más canciones a la vez; playlists extensas mantienen su propio desplazamiento. El botón **Abrir playlist completa en Spotify** abre la URL canónica de la playlist.

Spotify Embed muestra las portadas e información que Spotify decide exponer en su reproductor. No ofrece a AutoDash los datos estructurados de cada canción (por ejemplo, todos los álbumes y portadas por pista) para crear una lista paralela. La integración no raspa el reproductor ni usa endpoints privados. Mostrar ese catálogo como datos propios requeriría la Web API oficial y su autenticación/configuración, que no forma parte de este Embed sin backend.

Una cuenta gratuita puede usar el Embed, pero la reproducción de cada tema depende de Spotify, la cuenta, el contenido y la región; Spotify puede aplicar anuncios, reproducción aleatoria, vistas previas o pedir autenticación. Si una pista solo ofrece una vista previa, el reproductor oficial indica esa modalidad. AutoDash no simula reproducción ni elimina restricciones. Si Spotify pide iniciar sesión o el contenido no está disponible, usa **Abrir playlist completa en Spotify**. Se admiten enlaces regionales como `/intl-es/` y URI `spotify:...`; se normalizan a URLs oficiales. Se necesita internet y un navegador que permita contenido incrustado.

### YouTube y seguridad de video

YouTube admite enlaces completos, cortos e IDs, y carga el reproductor oficial sin GPS ni API Key. La búsqueda es opcional y requiere `VITE_YOUTUBE_API_KEY` (aplica la cuota y las políticas de Google). Cargar o preparar un video no lo reproduce. En **Ajustes y diagnóstico de seguridad** se puede activar o desactivar la detección GPS y consultar el permiso, velocidad, señal del vehículo, freno y causa de bloqueo. Para reproducir un video se requieren varias lecturas GPS recientes y consistentes que confirmen una velocidad dentro de la tolerancia de detención, además de un reporte independiente del controlador que confirme exactamente 0 km/h, freno activado y `isSimulated: false`. Dos lecturas consecutivas de velocidad alta confirman movimiento; lecturas intermedias invalidan la confirmación de detención. Si falta una señal, está desactualizada o es contradictoria, el video permanece pausado y bloqueado. Desactivar GPS mantiene bloqueados los videos, pero no interrumpe el audio.

La app web por sí sola no tiene acceso a un sensor certificado del vehículo. El host nativo debe integrar el evento `autodash:vehicle-safety` con un reporte que incluya `source: "vehicle-controller"`, `isSimulated: false`, `parkingBrakeEngaged: true`, `speedKmh: 0` y `receivedAt` en milisegundos Unix. No envíes este evento desde un control de la página, desde el velocímetro simulado ni desde la consola: un evento JavaScript no autentica por sí mismo el hardware. Sin una integración nativa confiable, la reproducción de videos queda bloqueada. Esta función no reemplaza un sistema de seguridad vehicular certificado.

### Radio en internet

En **Multimedia > Radio**, busca por nombre, género o país o elige una categoría. Los resultados proceden del directorio comunitario gratuito [Radio Browser](https://www.radio-browser.info/); no se inventan emisoras ni URLs. AutoDash solo admite estaciones que el directorio marca como activas y revisadas en los últimos siete días, exige enlaces HTTPS en contextos seguros y prueba la transmisión con audio HTML5 silenciado antes de mostrarla. Al reproducir, el audio se vuelve audible; una emisión puede desconectarse o dejar de funcionar después de la prueba.

Los favoritos se guardan en `localStorage` del dispositivo. Pausar transmisiones en directo depende de la emisora y del formato. Algunas URLs, codecs, HLS, CORS o restricciones del emisor pueden impedir la reproducción; si el navegador no consigue iniciar el flujo, muestra un error en lugar de anunciar la estación como disponible. Radio Browser es un servicio comunitario sin garantía de disponibilidad; la programación y los derechos de cada emisora pertenecen a su emisor.

Durante la verificación de desarrollo, el directorio informó como activas emisoras HTTPS de Radio Armisa, SWR3, Heart 80s y Christmas FM. Se recibieron bytes de audio en las URLs de Radio Armisa (HTTP 206, `audio/mpeg`), SWR3 (HTTP 200, `audio/mpeg`), Heart 80s (HTTP 200, `audio/mpeg`) y Christmas FM (HTTP 206, `audio/aac`). Es una comprobación puntual de red; no garantiza disponibilidad futura ni confirma reproducción en todos los navegadores.

### Archivos locales

Los archivos de audio se reproducen con los controles HTML5 y una lista local; los videos locales conservan el mismo bloqueo de seguridad que YouTube. El navegador determina los formatos de audio/video que puede decodificar. Spotify, radio y audio local no se bloquean por movimiento ni por desactivar GPS.

Pruebas automatizadas de parsing de enlaces, reglas de seguridad, datos del directorio, favoritos y verificación del reproductor:

```sh
node --test src/views/multimediaUtils.test.js
```

Las pruebas automatizadas no sustituyen una prueba de reproducción dentro del navegador ni la integración de un controlador físico del vehículo.

## Accesibilidad por voz y diagnóstico

El tablero incluye controles de síntesis de voz con Web Speech API. Permiten activar o desactivar la voz, elegir una voz en español disponible, ajustar velocidad y volumen, configurar un límite de velocidad y cancelar mensajes pendientes. Las alertas se generan una sola vez por cruce del límite y vuelven a activarse después de que la velocidad regrese a la zona normal.

La navegación puede leer, cuando los datos están disponibles, distancia restante, ETA, dirección y avisos generales de ruta. El botón **Leer navegación** está dentro de Ajustes de voz.

El apartado **Diagnóstico** muestra carga de navegación, respuesta inicial, DOM interactivo, una estimación aproximada de respuesta táctil, estado de conexión, memoria JavaScript compatible y errores registrados. RAM física, CPU y consumo eléctrico requieren herramientas externas; el navegador no debe inventar esas mediciones.

## PWA y pantalla vehicular

AutoDash incluye manifiesto instalable (modo `standalone`), iconos SVG de 192 y 512 px y un Service Worker de producción. Al instalarse, el Service Worker guarda el HTML de la app y los recursos compilados referenciados por Vite; guarda también recursos locales a medida que se usan y elimina cachés de versiones anteriores. El botón **Instalar** inicia el diálogo nativo cuando el navegador lo ofrece o muestra instrucciones para instalar desde el menú del navegador. Las actualizaciones esperan confirmación en **Actualizar** antes de activar la nueva versión y recargar.

Sin conexión siguen disponibles el tablero y los datos persistidos localmente. Mapas, GPS/rutas en línea, clima, Spotify, YouTube, radio y servicios externos requieren internet y no se simulan como disponibles. Los medios que el usuario seleccione localmente continúan sujetos al estado de la sesión y a la compatibilidad del navegador.

Para validar la versión de producción en local:

```sh
npm run build
npm run preview -- --host 0.0.0.0
```

La instalación y el Service Worker requieren HTTPS (localhost también es válido). Chrome y Edge permiten instalar desde el botón de la app o el menú del navegador; en iOS, abre AutoDash en Safari y usa **Compartir > Añadir a pantalla de inicio**. En GitHub Pages, conserva `base` en `vite.config.js` sincronizado con el nombre del repositorio y publica la carpeta `dist`.

## Asistente IA

La pestaña **Asistente IA** utiliza respuestas locales predefinidas y consulta los datos disponibles del Dashboard. Puede informar batería, velocidad, kilometraje y tareas de mantenimiento sin inventar valores.

Para habilitar un modelo externo, configure un endpoint seguro en `.env`:

```env
VITE_CHATBOT_API_URL=https://tu-servicio.example/api/chat
```

El endpoint recibe `question`, `messages` y `dashboardContext`, y debe devolver JSON con `{ "answer": "..." }`. Las claves privadas deben mantenerse en el backend. Sin esta variable, el chatbot siempre usa el modo local.

Con una API configurada, los datos del vehículo no se envían por defecto; el usuario debe marcar la casilla de consentimiento para compartir el contexto del tablero. Ante un error de API, el asistente genera una respuesta local y muestra un aviso.

Prueba del chatbot:

```sh
node --test src/services/chatbotService.test.js
```

### Conversación por voz

En **Asistente IA**, selecciona **Hablar** para iniciar reconocimiento de voz en español de México (`es-MX`). La transcripción aparece en el campo de texto y puede corregirse antes del envío desactivando **Enviar automáticamente la pregunta reconocida**. El micrófono solo se inicia tras pulsar el botón, se detiene al terminar el reconocimiento y se interrumpe cuando comienza la respuesta hablada.

Activa **Respuestas habladas** para que el asistente lea automáticamente sus respuestas. La velocidad y el volumen se pueden ajustar en esa misma pestaña; **Detener respuesta** cancela la locución. El navegador debe permitir `SpeechRecognition`/`webkitSpeechRecognition` y `SpeechSynthesis`; el acceso al micrófono requiere permiso y HTTPS o localhost. Si SpeechRecognition no está disponible o se deniega el permiso, el campo de texto sigue funcionando.
