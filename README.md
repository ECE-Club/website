# ECE Club website

The site at [ece.skule.ca](https://ece.skule.ca). It is a React app that is built into plain files. There is no server code, database or login of our own.

- **Adding an event, or changing the team, words, links or prices?** See [Changing content](docs/content.md). You can do it on GitHub, without installing anything.
- **New team taking over?** Start with the [yearly handover](docs/handover.md).

## Run it on your computer

This works the same on Windows, Mac and Linux. Everything the project needs is in this repository.

1. Install [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22, the version in [.nvmrc](.nvmrc). GitHub uses the same one.
2. Open a terminal. On Windows, use Git Bash, which comes with Git.
3. Run:

```
git clone https://github.com/ECE-Club/website.git
cd website
git switch dev
npm ci
npm start
```

The site opens at http://localhost:3000 and reloads as you edit. You need no passwords or keys.

| Command | What it does |
|---|---|
| `npm ci` | Installs the exact package versions in `package-lock.json`. Run it again when that file changes |
| `npm start` | Runs the site on your computer |
| `npm test` | Runs the tests again each time you save |
| `npm run check` | Runs the same tests and build as GitHub. Do this before you ask for a review |
| `npm run build` | Writes the finished site to `build/`. Git ignores that folder |

## How a change goes live

```mermaid
flowchart TD
    subgraph github["GitHub"]
        branch["Your branch"] -->|"pull request"| check1["Check: tests and build"]
        check1 -->|"merge when green"| dev["dev branch"]
        dev -->|"pull request"| check2["Check: tests and build"]
        check2 -->|"merged by the ECE-Club account"| main["main branch"]
        main -->|"starts"| publish["Publish workflow: tests and build"]
        publish -->|"saves the finished site"| deploy["deploy branch"]
    end
    publish -->|"calls the webhook"| plesk["Plesk web server"]
    deploy -->|"Plesk copies the files"| plesk
    plesk -->|"ece.skule.ca"| browser["Visitor's browser"]
```

| Branch | What it is | Who changes it |
|---|---|---|
| your branch | One task, made from `dev` | You |
| `dev` | Development: finished tasks collect here | Pull requests |
| `main` | Everything here goes live | Pull requests from `dev`, merged by the ECE-Club account |
| `deploy` | The built site that visitors see | GitHub only. Never edit it by hand |

### Step by step

1. Make a branch from `dev`. When it is done, open a pull request back into `dev` and fill in the [checklist](.github/pull_request_template.md).
2. Wait for the green check. GitHub does not stop you from merging a red one, so look.
3. When `dev` is ready for visitors, open a pull request from `dev` into `main`. The ECE-Club account approves and merges it. Choose **Create a merge commit**: squash or rebase makes the two branches drift apart, and the next release gets false conflicts.
4. Merging starts the **Publish** workflow. It tests and builds again, saves the site to `deploy`, and tells the web server to collect it. If a test fails, nothing is published and the live site stays as it was.

### Did it work?

Allow about 5 to 15 minutes. Then check both:

- In the **Actions** tab, the Publish run is green and its "Tell the web server" step ends with `Live.`
- [version.txt](https://ece.skule.ca/version.txt) shows the newest commit on `main`.

A green run without `Live.` means the repository secret `PLESK_WEBHOOK_URL` is missing. That is the only secret the site needs. The [handover](docs/handover.md#how-publishing-is-set-up) has the server setup and more fixes.

### Undo a bad release

1. On GitHub, open the pull request that went into `main` and press **Revert**.
2. Merge the new pull request into `main` with the ECE-Club account. The previous version is live after one Publish run.
3. Open a pull request from `main` into `dev`, so `dev` drops the release too. To bring the work back, revert the revert on a new branch and fix the mistake there.

## What a visitor's browser uses

```mermaid
flowchart LR
    plesk["Plesk web server"] -->|"pages, content, pictures"| site
    subgraph browser["Visitor's browser"]
        site["The site"] -->|"JavaScript puzzle code"| worker["Runs in the browser"]
        site <-->|"puzzle progress"| storage["localStorage"]
    end
    site -->|"team list"| sheet["Team Google Sheet"]
    site -->|"fonts"| fonts["Google Fonts"]
    site -->|"Python, C++, Java"| explorer["Compiler Explorer"]
    site -.->|"only if that fails"| wandbox["Wandbox"]
```

## Outside services

| Service | What it is for | If it is down | Where it is set |
|---|---|---|---|
| GitHub | Code, checks and publishing | You cannot publish. The live site keeps working | [.github/workflows](.github/workflows) |
| Plesk web server | Serves the site | The whole site is down | On the server, see [handover](docs/handover.md#how-publishing-is-set-up) |
| Google Sheets | The members on Meet the Team | That page shows an error. Other pages work | `TEAM_SHEET_URL` in [src/config.js](src/config.js) |
| Google Fonts | The site's fonts | Text shows in a standard font | [public/index.html](public/index.html), names in [src/theme.js](src/theme.js) |
| Compiler Explorer | Runs Python, C++ and Java for the coding puzzle | Wandbox is used instead | [src/lib/codeServices.js](src/lib/codeServices.js) |
| Wandbox | Backup for Compiler Explorer | Nothing, unless both are down. Then only JavaScript works | [src/lib/codeServices.js](src/lib/codeServices.js) |

The site also has plain links to other places, such as Google Forms, Instagram, Discord and Google Calendar. If one is down, only that link fails.

Puzzle answers, streaks and the chosen language are kept in localStorage, the browser's own storage. The club never receives them. Clearing browser data resets them.

## Google Drive

**What the site needs**

- **The team sheet.** Its website tab is published to the web as CSV, and the link is in `src/config.js`. The site reads these columns: First Name, Last Name, Current Role, Year, UofT Email, LinkedIn, Discord. The headings must match exactly. Everything on that tab is public.
- **Files that the site links to.** The constitution, an article and the locker and merch forms are links in `src/data/saved.js`. They work only while the files stay shared.

**What the site does not need**

- **Page content.** It is in `src/data/saved.js`. The code can also read it from Drive sheets, but that is switched off because `ALL_YEARS_SHEET_ID` is empty.
- **Photos.** The site uses the copies in `public/imgs`. The originals are in the club's shared drive: event photos in `Event Photos`, old team photos in `2T6-2T7/Archived Photos`.

## Packages

| Package | What it is for |
|---|---|
| `react`, `react-dom` | Build the pages |
| `react-router-dom` | Page addresses, such as `/events` |
| `@mui/material`, `@mui/icons-material` | Buttons, cards, layout and icons |
| `@emotion/react`, `@emotion/styled` | Styling. MUI needs both |
| `papaparse` | Reads the team sheet |
| `react-scripts` | Create React App: runs, tests and builds the site |
| `@testing-library/*` | Tests |

## What changes by itself

- **Puzzles:** new ones appear at 4 am Toronto time. The circuit is made from the date. The coding problem is the next one in `src/data/codingProblems.js`.
- **Events:** they move from upcoming to past when they end, or after their last day if they have no end time.
- **Dinner Dance:** after the date, the page thanks people for coming.
- **Team page:** edits to the published sheet appear without a release. Google can take a few minutes.

Everything else needs a pull request.

## Where things are

| Place | What is inside |
|---|---|
| [src/pages](src/pages) | One file per page. [src/Main.js](src/Main.js) lists their addresses |
| [src/components](src/components) | Pieces shared between pages |
| [src/data/saved.js](src/data/saved.js) | The site's words, events and links |
| [src/data/codingProblems.js](src/data/codingProblems.js) | The coding puzzles |
| [src/config.js](src/config.js) | The team sheet link and photo folder, changed each year |
| [src/hooks](src/hooks), [src/lib](src/lib) | Reading and sorting content, and the puzzles' logic |
| [src/theme.js](src/theme.js) | Colours, fonts and buttons |
| [public](public) | Images, icons, and `sitemap.xml`, the list of pages for search engines |
| [.github/workflows](.github/workflows) | The automatic checks and publishing |

Files ending in `.test.js` are tests. [.editorconfig](.editorconfig) and [.gitattributes](.gitattributes) keep spacing and line endings the same on every computer.

## Before you ask for a review

- Run `npm run check`.
- Look at your page at phone width (360 px) and laptop width (1280 px).
- This repository is public. Never commit passwords, private links or people's personal details.
