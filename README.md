# ECE Club website

The site at [ece.skule.ca](https://ece.skule.ca), built with React.

- **Changing words, events, links or prices?** See [Changing content](docs/content.md).
- **New team taking over?** Start with the [yearly handover](docs/handover.md).

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.

```
npm ci
npm start
```

The site opens at http://localhost:3000 and reloads as you edit.

## How a change goes live

```
your branch ──pull request──> revamp ──pull request──> main ──automatic──> deploy ──> ece.skule.ca
                                │                       │                    │
                           development            last check before      the finished site
                                                    going live
```

| Branch | What it is | Who changes it |
|---|---|---|
| your branch | One task, made from `revamp` | You |
| `revamp` | Development: finished tasks collect here | Pull requests |
| `main` | Everything here is about to go live | Pull requests from `revamp`, merged by the ECE-Club account |
| `deploy` | The built site that visitors see | GitHub only. Never edit it by hand |

1. Make a branch from `revamp` and open a pull request back into `revamp`.
2. GitHub tests and builds every pull request. Do not merge until the check is green.
3. When `revamp` is ready for visitors, open a pull request from `revamp` into `main`.
4. Merging into `main` runs the tests again, builds the site, puts it on `deploy` and tells the web server to collect it. If a test fails, nothing is published and the live site stays as it was.

It takes about five minutes. The **Actions** tab shows progress, and [version.txt](https://ece.skule.ca/version.txt) shows which commit is live.

### Undo a bad release

Open the pull request on GitHub, press **Revert**, and merge the new pull request into `main`. The previous version is back after one build.

## Before you ask for a review

```
npm test -- --watchAll=false
npm run build
```

Look at your page at phone width (360 px) and laptop width (1280 px).

This repository is public. Never commit passwords, private links or people's personal details.

## Where things are

| Folder | What is inside |
|---|---|
| `src/pages` | One file per page |
| `src/components` | Pieces shared between pages |
| `src/data/saved.js` | The site's words, events and links |
| `src/hooks`, `src/lib` | Reading and sorting content |
| `src/theme.js` | Colours, fonts and buttons |
| `public` | Images, icons, and `sitemap.xml`, the list of pages for search engines |
| `.github/workflows` | The automatic checks and publishing |
