# Bot de operaciones por Telegram

Asistente de operaciones de Villa de Ciria que funciona por **Telegram**
([@VillaDeCiriaBot](https://t.me/VillaDeCiriaBot)). Permite consultar el estado
del sistema y ejecutar tareas acotadas desde el móvil.

> Es un **bot de comandos fijos y seguros** (no un agente libre): no escribe
> código ni ejecuta órdenes arbitrarias. Cada comando hace una cosa concreta y
> conocida. No usa `shell`; solo `/prod` usa un wrapper acotado con `sudo` sin
> contraseña (ver más abajo).

## Seguridad

- **Solo responde al propietario**: mensajes cuyo `chat.id` coincida con
  `TELEGRAM_CHAT_ID`. Cualquier otro chat se ignora.
- **Comandos sensibles** (`deploy`, `prod`, `reindex`, `reiniciar`, `pull`,
  `backup`) requieren desbloquearse antes con `/clave <frase>`. La frase es
  `TELEGRAM_BOT_PASSPHRASE` (en `media-service/.env`); el desbloqueo dura
  **20 minutos**.
- **Sin `sudo` general**: `deploy` y `reiniciar` avisan si fallan por permisos.
  `/prod` usa un wrapper autorizado con una regla `sudoers` acotada (ver
  «Despliegue completo desde Telegram»).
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
`villadeciria-media`, `villadeciria-notify`, `villadeciria-telegram`, `chat-api`,
`gastocontrol-ocr`, `apache2`, `n8n`.

### Acciones

| Comando | 🔒 | Qué hace |
| --- | --- | --- |
| `/tests` | — | Ejecuta `npm run lint` + `npm run test`. |
| `/build` | — | Compila la web (`npm run build`). |
| `/backup` | 🔒 | Copia de seguridad de la BD a R2 (`backup-db.mjs`). |
| `/pull` | 🔒 | Actualiza el repo local (`git pull --ff-only`). |
| `/deploy` | 🔒 | Publica la web (`./deploy/publish.sh`). Requiere `sudo`; si no hay permiso, avisa. |
| `/prod` | 🔒 | Despliegue completo (`./deploy/prod.sh`): web, servicios, Apache y test. Requiere la regla sudoers indicada abajo. |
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

/clave BSBZEAR4-Qhy
/backup
/tests
/deploy
/prod
/reindex
/reiniciar villadeciria-media
```

## Desbloquear los comandos sensibles

1. Envía `/clave <frase>` (la de `TELEGRAM_BOT_PASSPHRASE`).
2. Durante 20 minutos podrás usar `/deploy`, `/prod`, `/reindex`, `/reiniciar`,
   `/pull` y `/backup`.
3. Pasado ese tiempo, vuelve a bloquearse.

## Despliegue completo desde Telegram

`/prod` ejecuta `deploy/prod-root.sh`, un wrapper que llama a `deploy/prod.sh`
con `ALLOW_ROOT=1`. Para que funcione sin contraseña hay que instalar **una vez**
la regla incluida en el repo:

```bash
sudo install -m 0440 deploy/sudoers-villadeciria-deploy /etc/sudoers.d/villadeciria-deploy
sudo visudo -c
```

La regla solo autoriza `/usr/bin/bash <ruta-del-repo>/deploy/prod-root.sh`; no
abre `sudo` para nada más. Si mueves el repositorio de ruta, actualiza la regla.
Sin ella, `/prod` responde con estas mismas instrucciones.

## Límites y notas

- El bot **no modifica código ni hace cambios por sí solo**. Para eso existe el
  desarrollo normal (o, en el futuro, un modo «agente» que **proponga** cambios
  en una rama y espere tu aprobación).
- `deploy` y `reiniciar` necesitan `sudo` y fallarán sin una regla específica.
  `/prod` sí está cubierto por `deploy/sudoers-villadeciria-deploy`.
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
