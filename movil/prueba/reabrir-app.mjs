// Prueba de la app Android en un emulador (la corre GitHub Actions, workflow "App Android").
// Inicia sesión, cierra la app por completo, la vuelve a abrir y revisa que no quede en blanco.
// Escribe en el registro el estado de la página y una captura pequeña en base64 (para revisarla sin descargar nada).
import { _android as android } from 'playwright';
import { writeFileSync } from 'node:fs';

const PKG = 'cl.roadsafe.app';
const EMAIL = process.env.PRUEBA_EMAIL;
const PASSWORD = process.env.PRUEBA_PASSWORD;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const [device] = await android.devices();
if (!device) throw new Error('No hay emulador');

const open = async (label, retry = true) => {
  await device.shell(`am start -W -n ${PKG}/.MainActivity`);
  let webview;
  try {
    webview = await device.webView({ pkg: PKG }, { timeout: 60000 });
  } catch (error) {
    // A veces el emulador no avisa la primera vez: se reintenta una vez.
    if (!retry) throw error;
    console.log(`[${label}] sin webview, reintento`);
    await device.shell(`am force-stop ${PKG}`);
    return open(label, false);
  }
  const page = await webview.page();
  page.on('console', (msg) => console.log(`[${label} consola ${msg.type()}] ${msg.text()}`));
  page.on('pageerror', (error) => console.log(`[${label} error] ${error.message}`));
  page.on('close', () => console.log(`[${label}] la página se cerró`));
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) console.log(`[${label}] navegó a ${frame.url()}`);
  });
  return page;
};

const report = async (page, label) => {
  const state = await page.evaluate(async () => ({
    url: window.location.href,
    capacitor: Boolean(window.Capacitor?.isNativePlatform?.()),
    appInterface: Boolean(window.appInterface),
    loginToken: Boolean(window.localStorage.getItem('loginToken')),
    serviceWorker: Boolean(navigator.serviceWorker?.controller),
    root: document.getElementById('root')?.children.length ?? -1,
    text: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 300),
  })).catch((error) => ({ error: error.message }));
  console.log(`=== ${label}: ${JSON.stringify(state)}`);
  const png = await device.screenshot();
  writeFileSync(`captura-${label}.png`, png);
  return state;
};

await device.shell(`pm clear ${PKG}`);
let page = await open('1-inicio');
await page.waitForSelector('input[name=email]', { timeout: 60000 });
await report(page, '1-login');
await page.fill('input[name=email]', EMAIL);
await page.fill('input[name=password]', PASSWORD);
await page.press('input[name=password]', 'Enter');
await page.waitForFunction(() => !window.location.pathname.endsWith('/login'), null, { timeout: 30000 });
await sleep(8000);
const first = await report(page, '2-dentro');

let failures = 0;
for (const round of [3, 4]) {
  await device.shell(`am force-stop ${PKG}`);
  await sleep(2000);
  page = await open(`${round}-reabrir`);
  await sleep(15000);
  let state = await report(page, `${round}-reabierta`);
  if (state.error) {
    // Si el emulador cambió la webview (por ejemplo tras pedir permisos), se vuelve a tomar.
    const webview = await device.webView({ pkg: PKG }, { timeout: 30000 });
    page = await webview.page();
    await sleep(5000);
    state = await report(page, `${round}-reabierta-otra-vez`);
  }
  const ok = !state.error && state.root > 0 && state.text.length > 20 && !state.url.endsWith('/login');
  console.log(`=== Vuelta ${round}: ${ok ? 'BIEN' : 'MAL'}`);
  if (!ok) failures += 1;
}

console.log(`=== Resultado: primera entrada ${first.root > 0 ? 'bien' : 'mal'}, reaperturas con falla: ${failures}`);
await device.close();
process.exit(failures ? 1 : 0);
