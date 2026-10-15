# Bot de operaciones por Telegram

Asistente de operaciones de Villa de Ciria que funciona por **Telegram**
([@VillaDeCiriaBot](https://t.me/VillaDeCiriaBot)). Permite consultar el estado
del sistema y ejecutar tareas acotadas desde el móvil.

> Es un **bot de comandos fijos y seguros** (no un agente libre): no escribe
> código ni ejecuta órdenes arbitrarias. Cada comando hace una cosa concreta y
> conocida. No usa `shell` y **no usa `sudo`**.

## Seguridad

- **Solo responde al propietario**: mensajes cuyo `chat.id` coincida con
  `TELEGRAM_CHAT_ID`. Cualquier otro chat se ignora.
- **Comandos sensibles** (`deploy`, `reiniciar`, `pull`, `backup`) requieren
  desbloquearse antes con `/clave <frase>`. La frase es
  `TELEGRAM_BOT_PASSPHRASE` (en `media-service/.env`); el desbloqueo dura
  **20 minutos**.
- **Sin `sudo`**: los comandos que lo necesiten (`deploy`, `reiniciar`) avisan
  si fallan por permisos; esos los lanza el usuario a mano.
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
/reiniciar villadeciria-media
```

## Desbloquear los comandos sensibles

1. Envía `/clave <frase>` (la de `TELEGRAM_BOT_PASSPHRASE`).
2. Durante 20 minutos podrás usar `/deploy`, `/reiniciar`, `/pull` y `/backup`.
3. Pasado ese tiempo, vuelve a bloquearse.

## Límites y notas

- El bot **no modifica código ni hace cambios por sí solo**. Para eso existe el
  desarrollo normal (o, en el futuro, un modo «agente» que **proponga** cambios
  en una rama y espere tu aprobación).
- `deploy` y `reiniciar` necesitan `sudo`. Si quieres que el bot pueda hacerlos,
  se puede autorizar **sin contraseña** solo esos comandos concretos en
  `/etc/sudoers.d/` (opcional y bajo tu criterio).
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
