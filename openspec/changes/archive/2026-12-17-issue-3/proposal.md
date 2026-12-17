# Proposal

## Why

Сейчас репозиторий проверяет лендинг в pull request, но не публикует его. Посетителям нужен постоянный адрес на GitHub Pages.

## What Changes

- Публиковать проверенную сборку основной ветки через GitHub Actions.
- Проверять загрузку стилей и скриптов по пути проекта.

## Capabilities

### New Capabilities

- `pages-publication` — публикация лендинга по адресу GitHub Pages этого репозитория.

### Modified Capabilities

## Impact

Изменения затронут сборку Vite, Playwright, GitHub Actions и настройки Pages. Требования landing-actions сохраняются.
