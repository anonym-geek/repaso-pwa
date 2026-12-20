# Repaso PWA

Aplicación web estática, instalable vía HTTPS. Publica únicamente los archivos de esta carpeta (index.html, styles.css, app.js, manifest.webmanifest, sw.js e icons/). No contiene ningún banco privado preinstalado.

## Instalación

1. Aloja la carpeta en un sitio HTTPS que sirva archivos estáticos y permita service workers (por ejemplo, GitHub Pages).
2. Abre la URL en Safari del iPhone, usa Compartir → Añadir a pantalla de inicio, activa Abrir como app web si aparece y añade el icono.
3. Abre Repaso desde la pantalla de inicio. Importa tu archivo JSON privado desde Archivos del iPhone.
4. Comprueba que el banco aparece y practica. Después de que el service worker guarde los archivos de la app, comprueba el funcionamiento en modo avión.

Nunca publiques el banco de preguntas privado ni un respaldo de progreso en el sitio web. Importa los datos localmente dentro de la aplicación; el código no los envía a un servidor. El navegador puede eliminar su almacenamiento local; exporta respaldos privados desde Progreso cuando lo necesites.

Los archivos públicos no incluyen servicios de terceros. El alojamiento puede registrar visitas como parte de su funcionamiento normal. El dictado depende del teclado y ajustes de iOS.

La lógica JavaScript fue probada con Node; la instalación y el modo offline en Safari de iPhone están pendientes de verificación en dispositivo real.
