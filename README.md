# potegni.me frontend

Website of potegni.me: torrent search, a page for every movie and series, explore pages and a watchlist. To learn more about the project, visit [GitHub organization](https://github.com/potegnime)

![Home page of potegni.me](https://raw.githubusercontent.com/potegnime/.github/main/images/home.jpg)

## Overview

- **Framework:** Angular v22 (standalone, signals, zoneless)
- **Styling:** Tailwind CSS v4, design tokens in `src/styles.css`
- **Icons:** Phosphor, as inline SVG (`src/app/shared/components/icon`)
- **Font:** Onest, self-hosted
- **Tests:** Vitest

Search, downloads and explore work without an account. Login and registration are a popup over the current page (`AuthDialogService`). Only the watchlist, profiles, settings and admin pages need a login.

| Folder in `src/app` | Contents                                                                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `core`              | Guards, interceptor, app-wide services                                                                                                                             |
| `features`          | One folder per page or area: `home`, `search`, `recommend` (explore), `title` (movie or series), `watchlist`, `auth`, `user`, `sudo` (settings and admin), `about` |
| `layout`            | Header, navigation, footer                                                                                                                                         |
| `shared`            | Components, directives and helpers used by several features                                                                                                        |
| `models`            | Types of API responses                                                                                                                                             |

## Development

Prerequisites:

- Node.js 22.22.3 or newer (see `.nvmrc`) and npm

Running the app:

```
npm install

# with local APIs
npm run dev

# with production settings (the live APIs reject requests from localhost)
npm start

# tests
npm test
```

App runs on http://localhost:4200

`npm run dev` needs [potegnime-api](https://github.com/potegnime/potegnime-api) on port 5194 and [potegnime-scraper](https://github.com/potegnime/potegnime-scraper) on port 1337.

Both commands write the `production` boolean in `src/environment.ts`, which picks the endpoints from `src/assets/config.json`. **Set it back to `true` before committing**, because the deployed site uses the committed value.

## Development guidelines

- Don't read any claims from JWTs. Use `GET /application` endpoint to get basic app data from API or implement separate API calls.
- Use `npm run format` to format project, or `npm run format:check` to check formatting
- Use @ import syntax defined in `tsconfig.json`
- Blank line between Angular and app imports
- Use the shared design tokens, `uiButton`, `uiField` and `uiSelect` instead of new styles. UI texts are in Slovenian

## Deployment

Every push to `main` is built with `npm run build:prod` and deployed to [Cloudflare Pages](https://pages.cloudflare.com/). Deploy API changes first if the frontend depends on them.

If you want to try out the production build locally:

```
npm run build:prod
cd dist/potegnime-angular
http-server
```

App will open on http://127.0.0.1:8080/

## License

GNU General Public License v3, see [LICENSE](./LICENSE).
