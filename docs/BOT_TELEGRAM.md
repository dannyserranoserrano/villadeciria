# Bot de operaciones por Telegram

Asistente de operaciones de Villa de Ciria que funciona por **Telegram**
([@VillaDeCiriaBot](https://t.me/VillaDeCiriaBot)). Permite consultar el estado
del sistema y ejecutar tareas acotadas desde el móvil.

> Los **avisos de incidencias** no van por este bot: los envía
> **@VillaDeCiriaOpsBot** (`ALERT_TELEGRAM_BOT_TOKEN`); aquí solo se atienden
> comandos (ver [`docs/MONITORIZACION.md`](MONITORIZACION.md)).

> Es un **bot de comandos fijos y seguros** (no un agente libre): no escribe
> código ni ejecuta órdenes arbitrarias. Cada comando hace una cosa concreta y
> conocida. No usa `shell`; solo `/deploy` usa un wrapper root-owned con `sudo`
> sin contraseña (ver más abajo).

## Seguridad

- **Solo responde al propietario**: mensajes cuyo `chat.id` coincida con
  `TELEGRAM_CHAT_ID`. Cualquier otro chat se ignora.
- **Comandos sensibles** (`deploy`, `reindex`, `reiniciar`, `pull`, `backup`)
  requieren desbloquearse antes con `/clave <frase>`. La frase es
  `TELEGRAM_BOT_PASSPHRASE` (en `media-service/.env`); el desbloqueo dura
  **20 minutos**.
- **Sin `sudo` general**: `deploy` usa un wrapper root-owned autorizado con una
  regla `sudoers` acotada; `reiniciar` avisa si falla por permisos. El
  despliegue completo es manual.
- **Sin `shell`**: se ejecutan binarios con argumentos fijos (`execFile`), por lo
  que no hay inyección de comandos.
- **Rate limit**: máx. 15 mensajes por minuto.
- **Nunca envíes credenciales por el chat**: los mensajes de bots en Telegram no
  van cifrados de extremo a extremo. Las claves viven en `media-service/.env`.

## Instalación

El bot corre como servicio systemd (`villadeciria-telegram`). Se instala con el
despliegue normal:

```bash
./deploy/prod.sh
```

O solo el servicio:

```bash
sudo cp deploy/villadeciria-telegram.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now villadeciria-telegram
```

Comprobar que está vivo:

```bash
systemctl status villadeciria-telegram
journalctl -u villadeciria-telegram -n 30 --no-pager
```

### Variables de entorno (`media-service/.env`)

| Variable | Para qué |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | Token del bot (BotFather). |
| `TELEGRAM_CHAT_ID` | Tu chat privado (solo tú puedes usar el bot). |
| `TELEGRAM_BOT_PASSPHRASE` | Frase para `/clave` (comandos sensibles). |

> Los avisos de incidencias usan variables distintas (`ALERT_TELEGRAM_*`,
> `WA_ALERT_REMINDER_HOURS`); ver [`docs/MONITORIZACION.md`](MONITORIZACION.md).

Para obtener tu `TELEGRAM_CHAT_ID`: escribe `/start` al bot y mira
`https://api.telegram.org/bot<token>/getUpdates`.

## Comandos

### Información

| Comando | Qué hace |
| --- | --- |
| `/ayuda` (o `/start`) | Muestra esta ayuda. |
| `/estado` | Estado de servicios (systemd), contenedores Docker, `/health` del media-service, disco, uptime y último commit. |
| `/logs <servicio> [n]` | Últimas `n` líneas (por defecto 20) del `journalctl` de un servicio. |
| `/git` | Estado del repositorio y últimos 8 commits. |
| `/pregunta <texto>` | Pregunta a la IA (solo informa; no toca nada). Un mensaje sin `/` también se trata como pregunta. |

Servicios válidos para `/logs` y `/reiniciar`:
`villadeciria-media`, `villadeciria-notify` (unidad `.service`; el timer es `villadeciria-notify.timer`), `villadeciria-telegram`, `chat-api`,
`gastocontrol-ocr`, `apache2`, `n8n`.

### Acciones

| Comando | 🔒 | Qué hace |
| --- | --- | --- |
| `/tests` | — | Ejecuta `npm run lint` + `npm run test`. |
| `/build` | — | Compila la web (`npm run build`). |
| `/backup` | 🔒 | Copia de seguridad de la BD a R2 (`backup-db.mjs`). |
| `/pull` | 🔒 | Actualiza el repo local (`git pull --ff-only`). |
| `/deploy` | 🔒 | Publica solo la web con el wrapper root-owned `/usr/local/sbin/villadeciria-publish`. |
| `/prod` | — | Muestra las instrucciones del despliegue completo manual (`./deploy/prod.sh`); no ejecuta nada. |
| `/reindex` | 🔒 | Reindexa la base del asistente (`assistant/ingest_knowledge.py --recreate`). |
| `/reiniciar <servicio>` | 🔒 | Reinicia un servicio. Requiere `sudo`; si no hay permiso, avisa. |

🔒 = hay que desbloquear antes con `/clave <frase>`.

### Peticiones

| Comando | Qué hace |
| --- | --- |
| `/solicitar <texto>` | Guarda una petición de cambio en `media-service/.peticiones.log` (con fecha) y la confirma. |

## Ejemplos

```
/estado
/logs villadeciria-media 50
/git
/pregunta ¿por qué no se publicó una programada a las 12?
/solicitar añadir botón de compartir en la página de actividades

/clave <tu-frase>
/backup
/tests
/deploy
/prod
/reindex
/reiniciar villadeciria-media
```

## Desbloquear los comandos sensibles

1. Envía `/clave <frase>` (la de `TELEGRAM_BOT_PASSPHRASE`).
2. Durante 20 minutos podrás usar `/deploy`, `/reindex`, `/reiniciar`,
   `/pull` y `/backup`.
3. Pasado ese tiempo, vuelve a bloquearse.

## Publicar la web desde Telegram

`/deploy` ejecuta el wrapper root-owned `/usr/local/sbin/villadeciria-publish`.
El wrapper compila como `chronosdrift01` y copia `dist/` a `/var/www`; no
ejecuta scripts del repositorio como root. Instalación (una vez):

```bash
sudo install -m 0755 -o root -g root deploy/publish-root.sh /usr/local/sbin/villadeciria-publish
sudo install -m 0440 deploy/sudoers-villadeciria-deploy /etc/sudoers.d/villadeciria-deploy
sudo visudo -c
```

La regla solo autoriza ese binario root-owned. Si cambias la ruta del wrapper,
actualiza también el código del bot y la regla sudoers.

## Despliegue completo (manual)

Los cambios de Apache, systemd o servicios se aplican a mano:

```bash
cd /home/chronosdrift01/Documents/github/VilladeciriaWeb
./deploy/prod.sh
```

`/prod` solo devuelve estas instrucciones; ya no se ejecuta con `sudo` desde el
bot. Así ningún script escribible del repo se ejecuta como root.

## Límites y notas

- El bot **no modifica código ni hace cambios por sí solo**. Para eso existe el
  desarrollo normal (o, en el futuro, un modo «agente» que **proponga** cambios
  en una rama y espere tu aprobación).
- `deploy` usa el wrapper root-owned cubierto por
  `deploy/sudoers-villadeciria-deploy`. `reiniciar` necesita `sudo` y fallará sin
  una regla específica. `/prod` solo muestra las instrucciones manuales.
- `/reindex` no necesita `sudo`: ejecuta la ingesta como el usuario del bot y
  puede tardar varios minutos. Si ya hay una en curso, avisa y no lanza otra
  (lock en `/tmp/villadeciria-reindex.lock`).
- El bot es un **canal de operaciones**: protege bien el token. Si se filtra,
  cualquiera podría intentar usarlo (aunque solo el `chat_id` del propietario es
  atendido, y los comandos sensibles piden `/clave`).

## Solución de problemas

- **No responde**: `systemctl status villadeciria-telegram` y
  `journalctl -u villadeciria-telegram -n 30`.
- **«Ignorado mensaje de chat …»** en el log: estás escribiendo desde otro chat;
  usa el del propietario.
- **`getUpdates` no devuelve nada / el bot no recibe**: asegúrate de que no haya
  un *webhook* configurado (`deleteWebhook`) y de que solo hay **una** instancia
  del bot en marcha.
- **`deploy`/`reiniciar` fallan con «sudo: a password is required»**: normal; se
  lanzan a mano o se autorizan en sudoers.
