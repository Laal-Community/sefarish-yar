# Changelog

All notable changes to Sefarish-Yar (سفارش‌یار) are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [0.1.0] - 2026-12-18

First MVP: one shop per bot instance, Telegram only.

### Added

- Customer flow: `/start` with Dari / Pashto choice (saved per user), main menu
  (products, cart, my orders, contact the shop), category → product browsing with photos,
  inline quantity buttons, cart with totals, guided checkout (name, phone via "share contact" or
  typed, delivery or pickup, address, optional note, confirm), short order numbers (#۱۰۰۱…),
  order history with status.
- Shop-owner tools for `ADMIN_IDS`: new-order notifications with accept / reject, status flow
  new → accepted → sending → delivered (or cancelled) with customer notifications in their own
  language, `/admin` menu (add product wizard, edit price, toggle in/out of stock, delete,
  today's orders, daily report), `/report`, `/today`, catalog import from a JSON/CSV file sent to
  the bot or from `DATA_DIR` (`/import`, and automatically on first run).
- Formatting: Persian digits, `٬` thousands separator, prices in AFN, Afghan solar month names
  (حمل … حوت), Asia/Kabul timezone.
- i18n file with Dari and Pashto for every key; Pashto lines needing native review are marked
  `TODO(ps-review)`.
- Channel-agnostic core (`src/core`) with Telegram adapter (`src/channels/telegram`), WhatsApp
  adapter stub and roadmap note (`docs/whatsapp.md`).
- SQLite storage (Node's built-in `node:sqlite`, no native build step) behind a repository interface.
- Long polling by default, optional webhook mode; per-user flood guard; admin commands ignored
  for non-admins.
- Sample grocery catalog with made-up prices (`seed/`), `npm run seed`.
- Dockerfile, docker-compose, ESLint + Prettier, Vitest tests (core + mocked-API bot flow),
  GitHub Actions CI.
- Dari and Pashto READMEs.

[0.1.0]: https://github.com/Laal-Community/sefarish-yar/commits/main
