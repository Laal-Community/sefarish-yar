# WhatsApp Cloud API adapter — roadmap note

Status: **planned, not implemented** (v0.1.0 ships Telegram only).

Many shop customers in Afghanistan use WhatsApp more than Telegram, so the code is split so a
second channel can be added without touching business logic:

- `src/core/` — catalog, cart, checkout state machine, orders, status flow, pricing, formatting,
  i18n, reports. No Telegram imports.
- `src/core/channel.ts` — the `ChannelAdapter` port and `NotificationHub`, which routes a customer
  notification (e.g. "order accepted") to the channel that customer uses (`Customer.channel`).
- `src/channels/telegram/` — the grammY adapter.
- `src/channels/whatsapp/index.ts` — a stub `WhatsAppChannel` with the settings it will need.

## What the adapter needs to do

1. **Webhook**: `GET` verification (`hub.verify_token`) and `POST` updates, checking the
   `X-Hub-Signature-256` header with the app secret.
2. **Identity**: customers become `whatsapp:<wa_id>` via `ShopService.ensureCustomer('whatsapp', waId, lang)`.
3. **Menus**: map the Telegram keyboards to WhatsApp interactive messages — reply buttons (max 3)
   for language / delivery-or-pickup / confirm, list messages (max 10 rows per section) for
   categories and products. Larger catalogs need paging.
4. **Checkout**: reuse `applyCheckoutInput` from `src/core/checkout.ts` unchanged; WhatsApp already
   knows the phone number, so the phone step can be pre-filled.
5. **Formatting**: core messages use `<b>…</b>`; convert to WhatsApp `*…*` and unescape `&lt;` etc.
6. **24-hour window**: status notifications outside the customer-service window require
   pre-approved message templates (one per status, in Dari and Pashto).
7. **Admin side**: keep shop-owner tools on Telegram at first; notifications for WhatsApp orders
   still go to `ADMIN_IDS` on Telegram.

## Config (proposed)

```
WHATSAPP_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_VERIFY_TOKEN=
WHATSAPP_APP_SECRET=
```
