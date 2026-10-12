# WhatsApp del pueblo (gateway OpenWA)

Gateway de WhatsApp **autoalojado** ([OpenWA](https://www.open-wa.org), MIT) para
enviar avisos a un grupo de WhatsApp y registrar sus mensajes. No es la API
oficial de Meta: usa un cliente reverso (`whatsapp-web.js`). Riesgo de baneo
asumido (uso informativo, opt-in, bajo volumen).

## Puesta en marcha

```bash
cd deploy/openwa
cp .env.example .env          # y pon una OPENWA_API_KEY larga (openssl rand -hex 32)
docker compose up -d          # arranca en 127.0.0.1:2785
```

Comprobar salud:

```bash
curl -s http://127.0.0.1:2785/api/health/ready
```

## Vincular el número (una sola vez)

1. Crea la sesión (sustituye `API_KEY`):

   ```bash
   curl -s -X POST -H "X-API-Key: API_KEY" -H "Content-Type: application/json" \
     -d '{"name":"villa"}' http://127.0.0.1:2785/api/sessions
   ```

   Copia el `id` que devuelve → será `OPENWA_SESSION_ID`.

2. Pide un **código de emparejamiento** (más cómodo que el QR en un servidor
   sin pantalla). Pon el número del móvil que hará de bot, en formato
   internacional sin `+`:

   ```bash
   curl -s -X POST -H "X-API-Key: API_KEY" -H "Content-Type: application/json" \
     -d '{"phoneNumber":"34600111222"}' \
     http://127.0.0.1:2785/api/sessions/SESSION_ID/pairing-code
   ```

3. En el móvil: **WhatsApp → Ajustes → Dispositivos vinculados → Vincular un
   dispositivo → Vincular con el número de teléfono**, e introduce el código.

> Recomendado: un **número dedicado** (no el personal), "calentarlo" unos días
> y usarlo solo para avisos del pueblo.

## Configurar el servicio de medios

En `media-service/.env`:

```
OPENWA_URL=http://127.0.0.1:2785
OPENWA_API_KEY=...            # la misma API_MASTER_KEY
OPENWA_SESSION_ID=...         # id de la sesión creada arriba
WHATSAPP_GROUP_ID=...         # id del grupo del pueblo (termina en @g.us)
WHATSAPP_WEBHOOK_SECRET=...   # cadena larga; firma HMAC de los webhooks
WHATSAPP_NOTIFY_GROUP=true    # publicar también los avisos automáticos
```

El id del grupo se localiza en **Panel → WhatsApp → Ver grupos de la cuenta**.
Después, `sudo systemctl restart villadeciria-media`.

## Recepción de mensajes

En **Panel → WhatsApp → Activar recepción (webhook)** se registra el webhook de
OpenWA apuntando a `https://villadeciria.com/api/media/wa-webhook`. Los mensajes
del grupo se guardan en `whatsapp_messages` y se ven en el panel.

## Actualizar

```bash
cd deploy/openwa
docker compose pull
docker compose up -d
```

## Desinstalar

```bash
docker compose down            # conserva el volumen openwa-data (sesión)
docker compose down -v         # borra también la sesión vinculada
```
