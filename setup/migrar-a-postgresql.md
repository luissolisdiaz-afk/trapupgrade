# Pasar Traccar de MySQL a PostgreSQL

Traccar funciona igual con PostgreSQL (crea sus tablas solo, con Liquibase). Control Flota ya
usa PostgreSQL en su propio contenedor; así los dos sistemas quedan con el mismo motor.

**Hazlo primero en la Raspberry.** En producción, solo después de probar y con respaldo.
MySQL no se toca ni se borra: si algo falla, se vuelve a él cambiando 4 líneas.

Cada bloque se pega completo en la terminal del servidor.

## 1. Respaldo de MySQL

```bash
mysqldump -u root -p --single-transaction traccar > ~/respaldo-traccar-$(date +%F).sql
ls -lh ~/respaldo-traccar-*.sql
```

## 2. Instalar PostgreSQL y crear la base

```bash
sudo apt update && sudo apt install -y postgresql pgloader
read -s -p "Clave nueva para el usuario traccar de PostgreSQL: " PGCLAVE; echo
sudo -u postgres psql -c "CREATE USER traccar WITH PASSWORD '$PGCLAVE';"
sudo -u postgres psql -c "CREATE DATABASE traccar OWNER traccar;"
```

## 3. Que Traccar cree sus tablas en PostgreSQL

```bash
sudo systemctl stop traccar
sudo cp /opt/traccar/conf/traccar.xml /opt/traccar/conf/traccar.xml.mysql
sudo sed -i \
  -e "s#<entry key='database.driver'>[^<]*</entry>#<entry key='database.driver'>org.postgresql.Driver</entry>#" \
  -e "s#<entry key='database.url'>[^<]*</entry>#<entry key='database.url'>jdbc:postgresql://localhost/traccar</entry>#" \
  -e "s#<entry key='database.user'>[^<]*</entry>#<entry key='database.user'>traccar</entry>#" \
  -e "s#<entry key='database.password'>[^<]*</entry>#<entry key='database.password'>$PGCLAVE</entry>#" \
  /opt/traccar/conf/traccar.xml
grep "database\." /opt/traccar/conf/traccar.xml
sudo systemctl start traccar && sleep 60 && sudo systemctl stop traccar
sudo -u postgres psql -d traccar -c "\dt" | head
```

Debe listar tablas `tc_...`. Si no aparecen, mira `tail -50 /opt/traccar/logs/tracker-server.log`.

## 4. Copiar los datos de MySQL a PostgreSQL

```bash
read -s -p "Clave de root de MySQL: " MYCLAVE; echo
cat > /tmp/traccar.load <<EOF2
LOAD DATABASE
  FROM mysql://root:$MYCLAVE@localhost/traccar
  INTO postgresql:///traccar
WITH data only, truncate, reset sequences, disable triggers
EXCLUDING TABLE NAMES MATCHING ~/databasechangelog/
ALTER SCHEMA 'traccar' RENAME TO 'public';
EOF2
chmod 644 /tmp/traccar.load
sudo -u postgres pgloader /tmp/traccar.load; rm /tmp/traccar.load
```

Corre como el usuario `postgres` (sin clave, por el socket local) porque desactivar las
revisiones de claves foráneas durante la copia lo pide. Si la clave de MySQL tiene `@`, `:` o
`/`, cámbiala por una sin esos signos antes de este paso.

Al final pgloader muestra una tabla con filas leídas y copiadas por tabla; la columna de errores
debe quedar en 0.

## 5. Arrancar con PostgreSQL y revisar

```bash
sudo sed -i "s#After=network.target mysql.service mariadb.service#After=network.target postgresql.service mysql.service mariadb.service#" /etc/systemd/system/traccar.service
sudo systemctl daemon-reload && sudo systemctl start traccar
sleep 30 && tail -20 /opt/traccar/logs/tracker-server.log
```

Entra a la web y revisa: usuarios, equipos, geocercas, el recorrido de ayer y que los GPS
sigan reportando.

## Si algo sale mal: volver a MySQL

```bash
sudo systemctl stop traccar
sudo cp /opt/traccar/conf/traccar.xml.mysql /opt/traccar/conf/traccar.xml
sudo systemctl start traccar
```

## Respaldo con PostgreSQL (de aquí en adelante)

```bash
sudo -u postgres pg_dump -Fc traccar > ~/respaldo-traccar-$(date +%F).dump
```
