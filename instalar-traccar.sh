#!/usr/bin/env bash
# Instala NUESTRA version de Traccar en Linux (Raspberry Pi 4 64-bit o Contabo).
# Uso (desde la carpeta del repo clonado):  ./instalar-traccar.sh
# Opcional: ./instalar-traccar.sh server-patch.patch traccar-web.zip  (si prefieres un zip de la web)
# Servidor público detrás de nginx + HTTPS:  DOMINIO=gps.roadsafe.cl ./instalar-traccar.sh
#   Traccar escucha solo en 127.0.0.1:8082 y se deja lista la plantilla de nginx con el dominio.
#   Sin DOMINIO (Raspberry de pruebas) la web queda en http://IP:8082 como siempre.
set -euo pipefail
REPO="$(cd "$(dirname "$0")" && pwd)"
PATCH="$(readlink -f "${1:-$REPO/server-patch.patch}")"
WEBZIP="${2:+$(readlink -f "$2")}"
DOMINIO="${DOMINIO:-}"
BASE=v6.18.0   # versión de Traccar sobre la que se hizo el parche (commit 9d36818)
sudo apt update
sudo apt install -y openjdk-21-jdk git unzip ffmpeg nodejs npm
WORK=$HOME/traccar-build; mkdir -p "$WORK"; cd "$WORK"
[ -d traccar ] || git clone --recursive https://github.com/traccar/traccar.git
cd traccar && git fetch -q --tags origin && git checkout -q $BASE && git submodule update --init --recursive
git apply "$PATCH"
./gradlew assemble
# --- web ---
if [ -n "$WEBZIP" ]; then
  cd "$WORK" && rm -rf web && mkdir web && unzip -q "$WEBZIP" -d web && cd web/*/
else
  cd "$REPO/web"
fi
npm ci && npm run build
WEBBUILD=$(pwd)/build
# --- instalar ---
sudo systemctl stop traccar 2>/dev/null || true
sudo mkdir -p /opt/traccar/{conf,data,logs,web,media}
# usuario propio sin login: Traccar no corre como root
id traccar >/dev/null 2>&1 || sudo useradd --system --home-dir /opt/traccar --shell /usr/sbin/nologin traccar
sudo cp -r "$WORK/traccar/target/tracker-server.jar" "$WORK/traccar/target/lib" /opt/traccar/
sudo cp -r "$WORK/traccar/schema" "$WORK/traccar/templates" /opt/traccar/   # esquema de base de datos y plantillas
[ -f /opt/traccar/conf/traccar.xml ] || sudo cp "$WORK/traccar/setup/traccar.xml" /opt/traccar/conf/
# nombre de calle (OpenStreetMap / Nominatim), solo cuando se pide en la web
if ! grep -q "geocoder.type" /opt/traccar/conf/traccar.xml; then
  sudo sed -i "s#</properties>#    <entry key='geocoder.type'>nominatim</entry>\n    <entry key='geocoder.url'>https://nominatim.openstreetmap.org/reverse</entry>\n    <entry key='geocoder.language'>es</entry>\n    <entry key='geocoder.cacheSize'>2000</entry>\n</properties>#" /opt/traccar/conf/traccar.xml
fi
# privacidad: no enviar estadisticas de uso a traccar.org (por defecto Traccar las envia cada dia)
if ! grep -q "server.statistics" /opt/traccar/conf/traccar.xml; then
  sudo sed -i "s#</properties>#    <entry key='server.statistics'></entry>\n</properties>#" /opt/traccar/conf/traccar.xml
fi
# solo local cuando hay nginx delante (si no, se podría entrar sin HTTPS por el 8082)
setkey() {  # setkey clave valor: agrega o reemplaza una entrada de traccar.xml
  if grep -q "key='$1'" /opt/traccar/conf/traccar.xml; then
    sudo sed -i "s#<entry key='$1'>[^<]*</entry>#<entry key='$1'>$2</entry>#" /opt/traccar/conf/traccar.xml
  else
    sudo sed -i "s#</properties>#    <entry key='$1'>$2</entry>\n</properties>#" /opt/traccar/conf/traccar.xml
  fi
}
if [ -n "$DOMINIO" ]; then
  setkey web.address 127.0.0.1
  setkey web.url "https://$DOMINIO"
  sed "s/DOMINIO/$DOMINIO/g" "$REPO/setup/nginx-traccar.conf" | sudo tee /opt/traccar/nginx-traccar.conf >/dev/null
fi
sudo rm -rf /opt/traccar/web/* && sudo cp -r "$WEBBUILD"/* /opt/traccar/web/
# permisos: el programa y la web son de root; Traccar solo escribe en data, logs, media
# y templates/custom (textos de notificación propios de cada usuario).
# traccar.xml lleva la clave de la base de datos: lo lee solo el usuario traccar.
sudo mkdir -p /opt/traccar/templates/custom
sudo chown -R root:root /opt/traccar
sudo chown -R traccar:traccar /opt/traccar/data /opt/traccar/logs /opt/traccar/media /opt/traccar/templates/custom
sudo chown root:traccar /opt/traccar/conf/traccar.xml && sudo chmod 640 /opt/traccar/conf/traccar.xml
sudo tee /etc/systemd/system/traccar.service >/dev/null <<'UNIT'
[Unit]
Description=Traccar
After=network.target postgresql.service mysql.service mariadb.service
[Service]
User=traccar
Group=traccar
WorkingDirectory=/opt/traccar
ExecStart=/usr/bin/java -Xmx2g -jar tracker-server.jar conf/traccar.xml
Restart=always
# endurecimiento: sin privilegios nuevos, sistema de solo lectura salvo lo que Traccar escribe
NoNewPrivileges=true
ProtectSystem=strict
ReadWritePaths=/opt/traccar/data /opt/traccar/logs /opt/traccar/media /opt/traccar/templates/custom
ProtectHome=true
PrivateTmp=true
PrivateDevices=true
ProtectKernelTunables=true
ProtectKernelModules=true
ProtectControlGroups=true
RestrictSUIDSGID=true
LimitNOFILE=65536
[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload && sudo systemctl enable traccar && sudo systemctl restart traccar
echo
if [ -n "$DOMINIO" ]; then
  echo "Listo. Traccar escucha solo en 127.0.0.1:8082. Falta nginx con HTTPS:"
  echo "  sudo apt install -y nginx certbot python3-certbot-nginx"
  echo "  sudo certbot certonly --nginx -d $DOMINIO"
  echo "  sudo cp /opt/traccar/nginx-traccar.conf /etc/nginx/sites-available/traccar"
  echo "  sudo ln -sf /etc/nginx/sites-available/traccar /etc/nginx/sites-enabled/traccar"
  echo "  sudo nginx -t && sudo systemctl reload nginx"
  echo "Firewall recomendado (revisa antes que SSH use el puerto 22):"
  echo "  sudo ufw allow 22,80,443/tcp && sudo ufw allow 5000:5300/tcp && sudo ufw allow 5000:5300/udp && sudo ufw enable"
  echo "Después entra a https://$DOMINIO"
else
  echo "Listo: http://IP:8082"
fi
echo "IMPORTANTE: el primer usuario que se registra queda como administrador. Créalo ahora y luego"
echo "en Configuración > Servidor desmarca \"Registro\" para que nadie más pueda crearse una cuenta."
echo "(logs: journalctl -u traccar -f)"
