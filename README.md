# MOLODIST — новий сайт molodist.life

Статичний сайт інвестиційної групи MOLODIST: 437 сторінок (головна, 11 ЖК, каталог із 196 квартир, 132 комерційних приміщення, умови купівлі, про компанію, новини та інше). Він збирається генератором на Node.js без залежностей.

## Збірка

```bash
node src/build.mjs          # → docs/ (готовий сайт)
python3 -m http.server -d docs 8000   # локальний перегляд
```

Змінні середовища для збірки:

| Змінна | Призначення |
|---|---|
| `FORM_ENDPOINT` | URL, куди форми надсилають заявки (POST `multipart/form-data`: `name`, `phone`, `context`, `page_title`, `url` та інші поля форми). **Поки його не задано, форми працюють у демо-режимі й заявки нікуди не відправляються.** |
| `GTM_ID` | ID Google Tag Manager (`GTM-XXXX`). Після успішної заявки в `dataLayer` пушиться подія `lead_submit`. |
| `SITE_BASE` | Базовий шлях, якщо сайт розміщено не в корені домену (використовується лише на сторінці 404). |

Усі внутрішні посилання відносні, тож сайт працює з будь-якої адреси. Canonical- та OG-посилання ведуть на `https://molodist.life`.

## Деплой

Workflow `.github/workflows/static.yml` збирає сайт і публікує його на GitHub Pages після кожного пушу в гілку за замовчуванням. У налаштуваннях репозиторію: **Settings → Pages → Source: GitHub Actions**. Змінні `FORM_ENDPOINT` і `GTM_ID` задаються в **Settings → Secrets and variables → Actions → Variables**.

На будь-який інший хостинг достатньо завантажити вміст `docs/` після збірки.

## Структура

- `src/build.mjs`: генерація всіх сторінок, `sitemap.xml` і `robots.txt`
- `src/components.mjs`: шапка, меню, футер, форми, картки
- `src/content.mjs`: тексти й факти про компанію (контакти, графік, програми)
- `src/data/site.json`: дані проєктів, квартир, комерції та новин (генерується)
- `src/assets/`: CSS, JS, шрифт Onest, логотип і оптимізовані WebP-зображення
- `tools/`: скрипти, якими дані зібрано з оригінального сайту (`tools/raw/*.json`), і `prepare.py`, що чистить дані та готує зображення

Щоб оновити дані з оригінального сайту, перезапустіть скрапери в `tools/`, потім:

```bash
python3 tools/prepare.py    # потрібні Pillow і curl; кеш оригіналів лежить у tools/.cache
node src/build.mjs
```

## Схеми планувань 2D/3D

Картки квартир на головній показують перемальовану в єдиному стилі 2D-схему. Наведення курсора (або кнопка «3D» на телефоні) відкриває 3D-візуалізацію з меблями. Площі приміщень беруться з `site.json`. Меблі мають ілюстративний характер, про що повідомляє підпис на зображенні.

- `tools/plans/models/*.mjs`: моделі планувань (стіни, отвори, кімнати, меблі), обведені за оригінальними планами в пікселях
- `tools/plans/lib.mjs`: нормалізація моделі та генерація SVG
- `tools/plans/scene.js`: сцена three.js з процедурними меблями і м'яким освітленням (накопичення кадрів)
- `tools/plans/render.mjs`: рендер у headless Chromium; пише `src/data/plans/*.svg`, `index.json` і WebP у `src/assets/img/plans/`

Щоб додати квартиру, створіть модель із `slug` квартири й запустіть:

```bash
cd tools/plans && npm install && cd ../..
node tools/plans/render.mjs <id моделі> --samples=128 --size=1600   # потрібні Playwright (Chromium) і Pillow
node tools/plans/render.mjs <id моделі> --svg-only                  # лише 2D-схема
```
