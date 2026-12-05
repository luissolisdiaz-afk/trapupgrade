#!/usr/bin/env bash
# Activa los avisos push propios (Firebase) en Traccar.
# Uso:  sudo bash configurar-firebase.sh /ruta/al/archivo-de-cuenta-de-servicio.json
#
# - Guarda una copia de traccar.xml antes de tocarlo.
# - Pone el archivo JSON en notificator.firebase.serviceAccount (la llave queda solo en el servidor).
# - Agrega "firebase" a notificator.types y reinicia Traccar.
set -euo pipefail

JSON="${1:-}"
CONF="${TRACCAR_CONF:-/opt/traccar/conf/traccar.xml}"

if [ -z "$JSON" ] || [ ! -f "$JSON" ]; then
  echo "Uso: sudo bash $0 /ruta/al/archivo.json" >&2
  exit 1
fi
if [ "$(id -u)" -ne 0 ]; then
  echo "Ejecuta con sudo." >&2
  exit 1
fi

COPIA="$CONF.antes-firebase-$(date +%Y%m%d-%H%M%S)"
cp -p "$CONF" "$COPIA"
echo "Copia de respaldo: $COPIA"

python3 - "$CONF" "$JSON" <<'PY'
import json, re, sys
conf_path, json_path = sys.argv[1], sys.argv[2]
with open(json_path, encoding='utf-8') as f:
    account = json.load(f)
if account.get('type') != 'service_account' or 'private_key' not in account:
    sys.exit('El archivo no es una "cuenta de servicio" de Firebase (Configuración del proyecto -> Cuentas de servicio).')
value = json.dumps(account, separators=(',', ':'))
if ']]>' in value:
    sys.exit('El archivo trae caracteres no válidos.')

with open(conf_path, encoding='utf-8') as f:
    xml = f.read()

def remove(key, text):
    return re.sub(r"\s*<entry key=['\"]" + re.escape(key) + r"['\"]>.*?</entry>", '', text, flags=re.S)

match = re.search(r"<entry key=['\"]notificator\.types['\"]>(.*?)</entry>", xml, flags=re.S)
types = [t.strip() for t in (match.group(1) if match else 'web,mail,command').split(',') if t.strip()]
if 'firebase' not in types:
    types.append('firebase')

xml = remove('notificator.firebase.serviceAccount', xml)
xml = remove('notificator.types', xml)
entries = (
    "    <entry key='notificator.types'>" + ','.join(types) + "</entry>\n"
    "    <entry key='notificator.firebase.serviceAccount'><![CDATA[" + value + "]]></entry>\n"
)
if '</properties>' not in xml:
    sys.exit('No encontré </properties> en ' + conf_path)
xml = xml.replace('</properties>', entries + '</properties>', 1)

with open(conf_path, 'w', encoding='utf-8') as f:
    f.write(xml)
print('Tipos de aviso activos: ' + ','.join(types))
print('Proyecto Firebase: ' + account.get('project_id', '?'))
PY

systemctl restart traccar
sleep 5
if systemctl is-active --quiet traccar; then
  echo "Listo: Traccar reiniciado con Firebase."
  echo "Ahora borra el archivo JSON del servidor:  rm \"$JSON\""
else
  echo "Traccar no arrancó. Vuelvo a la copia anterior." >&2
  cp -p "$COPIA" "$CONF"
  systemctl restart traccar
  exit 1
fi
