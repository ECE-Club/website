# Yearly handover

Do this every May, when the new team takes over. Allow an hour.

## 1. Pass on access

The outgoing team gives the new Communications Director and webmasters:

- [ ] Write access to this GitHub repository, and remove people who have left
- [ ] The login of the ECE-Club GitHub account, with its recovery email and two-step codes, through a password manager. It is the only admin, and the only account that can merge into `main`
- [ ] Edit access to the club's Google shared drive
- [ ] The team's Google Sheet. It must sit in the shared drive, not in one person's own Drive
- [ ] The club Google account (`ece@skule.ca`). It owns the order Sheet, its script, the e-transfer inbox and the emails
- [ ] The Cloudflare login, for the security check on orders
- [ ] Administrator access to Google Analytics. Then make the [weekly emails](visitors.md#the-weekly-email) again: they stop after 12 months, or when the person who made them leaves
- [ ] The Plesk login for the web server, through a password manager. Never by chat, email or a document, and change the password each year
- [ ] A copy of the server's `httpdocs/.htaccess`, kept in the shared drive. It is not in this repository

Only an admin can manage access and branch rules. No access should depend on one person: at least two people should be able to reach everything on this list.

## 2. Update the team page

- [ ] In the shared drive, make this year's member sheet with the same headings as last year's: First Name, Last Name, Current Role, Year, UofT Email, LinkedIn, Discord
- [ ] In that sheet: File, Share, Publish to web, choose only the website tab, choose CSV. Everything on that tab becomes public
- [ ] Put the photos in a new folder such as `public/imgs/2t7_2t8_pics`, named `FirstnameLastname.webp`. `public/imgs/compress_headshots.py` crops and shrinks them: first set the two folders at the bottom of that file, then run it from `public/imgs`. It needs Python with Pillow
- [ ] In `src/config.js`, set `TEAM_FOLDER` and `TEAM_SHEET_URL`. The page's title follows the folder name

## 3. Start the year's content

- [ ] Read [Running the website](operate.md) together, and add one event as `draft`, then `announced`, then back to `draft`
- [ ] In the order Sheet, add rows for the new Dinner Dance and Iron Ring with the new year in the Slug, as `draft`
- [ ] Set last year's merch to `draft`
- [ ] Change the door code: `DOOR_CODE` in the script's properties. Do this after every event too
- [ ] Before September, cut the locks left on lockers and check the Lockers tab
- [ ] Update the links in `src/data/saved.js`. Leave past events where they are. See [Changing content](content.md)
- [ ] Open every link on the Contact and Resources pages, and check the locker notice is still true

## 4. Publish once

- [ ] Follow "How a change goes live" in the [README](../README.md) with a small change, so the new team has done it once while someone can still help

## How publishing is set up

You should not need this unless publishing breaks.

- `.github/workflows/check.yml` tests and builds every pull request.
- `.github/workflows/publish.yml` runs when `main` changes. It writes the finished site to the `deploy` branch, calls the web server, then waits until the live site shows the new commit.
- Before that it updates the order script with `.github/deploy-script.sh`. It signs in to Google as the club with secrets of the GitHub **environment** `script`, which only `main` can read:
  - `CLASP_LOGIN`: on your computer run `npx @google/clasp login` as `ece@skule.ca`, and paste all of the file `.clasprc.json` from your home folder. Then delete the file. Do not run `clasp logout`, which can cancel the sign-in. It can change the script that reads the club's mail, so treat it like the club's password.
  - `TEST_SCRIPT_ID`, `LIVE_SCRIPT_ID`: each script's Project Settings. `TEST_DEPLOYMENT_ID`: the test script's Deploy, Manage deployments. The live one is read from `src/config.js`.
  - **To switch it off,** delete `CLASP_LOGIN` and remove clasp at myaccount.google.com/connections.
- On the server, Plesk's Git page follows the `deploy` branch, set to Automatic, and copies it into `/httpdocs/build`.
- GitHub calls the server through the repository secret `PLESK_WEBHOOK_URL`. It is the Webhook URL from the same Plesk page, without `:8443`, because that port is closed to the outside. Treat it like a password.
- The rule that lets addresses such as `/events` open directly is in `httpdocs/.htaccess` on the server, not in this repository. Do not delete it. The security and caching rules are in a second file, `public/.htaccess` in this repository. It must never contain Rewrite lines.
- Earlier years' sites are kept on the server in one folder per year, outside the public folder.

| Problem | Try |
|---|---|
| The check is red | Open it in the Actions tab. The first red line usually says which test or file |
| Publish is green but the site is old | Look for the warning that `PLESK_WEBHOOK_URL` is not set. In Plesk, open Git, then pull and deploy by hand |
| Publish fails at "Update the order script" | Google may have ended the sign-in: make `CLASP_LOGIN` again. The site is not published until this works, or the secret is deleted |
| Publish fails at "Tell the web server" | The address in the secret may have changed: copy it from Plesk again |
| The Publish run warns about security headers | The server is not using `public/.htaccess`. In Plesk, check that Apache's `headers` module is on |
| Something outside the site stopped loading | Its address may be missing from `public/.htaccess`: see "A new outside service" in the [README](../README.md) |
| Pages other than the homepage give an error | `httpdocs/.htaccess` is missing. Restore it from a Plesk backup |
