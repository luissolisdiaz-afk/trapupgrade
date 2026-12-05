# App Android, web instalable en iPhone y avisos push propios

Todo usa un proyecto de **Firebase propio de Roadsafe** (gratis). Reemplaza el servicio de avisos
gratuito de traccar.org (`notificator.traccar.key`) y la app Traccar Manager.

| Qué | Dónde está |
|---|---|
| App Android (Capacitor, abre `https://gps.roadsafe.cl`) | `movil/` |
| APK armada por GitHub | Actions → "App Android" → Artifacts → `roadsafe-apk` |
| APK para descargar desde la web | `web/public/descargas/roadsafe.apk` → `https://gps.roadsafe.cl/descargas/roadsafe.apk` |
| Web instalable (iPhone "Agregar a inicio") + avisos web | `web/vite.config.js`, `web/public/push-sw.js`, `web/src/PushController.jsx` |
| Cargar la llave de Firebase en el servidor | `configurar-firebase.sh` |

## 1. Crear el proyecto Firebase (una vez, con tu cuenta Google)

1. Entra a https://console.firebase.google.com → **Crear un proyecto** → nombre `Roadsafe`
   (Google Analytics: puedes desactivarlo) → **Crear**.
2. **App Android**: en la portada del proyecto, icono de Android.
   - Nombre del paquete: `cl.roadsafe.app` (exacto) · Sobrenombre: `Roadsafe Android` → **Registrar app**.
   - **Descargar google-services.json**. Lo demás (SDK) sáltalo con *Siguiente* hasta terminar.
3. **App web**: en la portada, **Agregar app** → icono `</>`.
   - Sobrenombre `Roadsafe Web` (sin Hosting) → **Registrar app**.
   - Aparece un bloque `firebaseConfig`. Anota: `apiKey`, `projectId`, `messagingSenderId`, `appId`.
4. **Clave Web Push**: rueda ⚙ → **Configuración del proyecto** → pestaña **Cloud Messaging** →
   abajo "Certificados push web" → **Generar par de claves**. Copia la clave larga que aparece.
5. **Cuenta de servicio (para el servidor)**: ⚙ → **Configuración del proyecto** → **Cuentas de servicio** →
   **Generar nueva clave privada** → se descarga un `.json`. **Es secreta**: no la mandes por chat ni correo.

## 2. Dónde va cada cosa

| Dato | Dónde se pone | ¿Secreto? |
|---|---|---|
| `google-services.json` | GitHub → Settings → Secrets and variables → Actions → secreto `GOOGLE_SERVICES_JSON` (pegar todo el contenido) | Mejor sí |
| Llave de firma de la app | Secretos `ANDROID_KEYSTORE_BASE64` y `ANDROID_KEYSTORE_PASSWORD` (archivos en tu PC, carpeta "Llave app Android Roadsafe") | Sí |
| apiKey, projectId, messagingSenderId, appId, clave Web Push | Web → Configuración → Servidor → Atributos → "Firebase: …" | No (son públicos) |
| Cuenta de servicio `.json` | Servidor: `sudo bash ~/trapupgrade/configurar-firebase.sh ~/firebase.json` y luego borrar el archivo | **Sí** |

Después de cargar los secretos: GitHub → Actions → **App Android** → **Run workflow** → al terminar,
descargar `roadsafe-apk`.

## 3. Activar los avisos en Traccar

1. Servidor: copiar el `.json` de la cuenta de servicio al servidor (por ejemplo con WinSCP a `~/firebase.json`) y correr
   `sudo bash ~/trapupgrade/configurar-firebase.sh ~/firebase.json` (deja copia de `traccar.xml`, agrega `firebase`
   a `notificator.types`, reinicia y, si Traccar no arranca, vuelve atrás solo). Luego `rm ~/firebase.json`.
2. Web → Configuración → Notificaciones: en cada aviso, en "Canales", marcar **Firebase** (además de Web / WhatsApp).

## 4. Cómo lo usa el cliente

- **Android**: en el celular abre `gps.roadsafe.cl` → aparece "Descargar app Android" (en el login y como aviso).
  Instalar (Android pide permitir "orígenes desconocidos" la primera vez). Al iniciar sesión la app pide
  permiso de notificaciones y queda registrada. La sesión se mantiene 6 meses.
- **iPhone (iOS 16.4 o más nuevo)**: abrir `gps.roadsafe.cl` en **Safari** → Compartir → **Agregar a inicio**.
  Abrir desde el icono Roadsafe (pantalla completa) → aparece "¿Quieres recibir los avisos…?" → Activar.
  También en Configuración → Preferencias → "Avisos en este equipo".
- **PC / Android en navegador**: igual, desde Preferencias → "Avisos en este equipo".

## 5. Publicar la APK en la web

La app abre la web del servidor, así que **casi nunca** hay que actualizar la APK (los cambios de la web llegan solos).
Cuando haya una APK nueva: copiarla a `web/public/descargas/roadsafe.apk` en el repositorio y desplegar la web
(el `rsync` normal la sube a `/opt/traccar/web/descargas/`).

## Notas técnicas

- `movil/capacitor.config.json` → `server.url`: dominio que abre la app. Para probar con la Raspberry, cambiarlo y
  volver a armar (si es `http://`, agregar `"cleartext": true` en `server`).
- La app imita la interfaz de Traccar Manager (`window.appInterface` en `NativeInterface.js`): guarda un token de
  sesión de 6 meses en el teléfono, así no hay que entrar cada vez.
- El token de Firebase de cada equipo se guarda en el atributo `notificationTokens` del usuario (máx. 3 equipos),
  igual que Traccar Manager; al cerrar sesión se borra el del equipo.
- Play Store: el mismo proyecto genera el `.aab` con `./gradlew bundleRelease` (pendiente).
