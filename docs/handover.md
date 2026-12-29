# Yearly handover

Do this every May, when the new team takes over. Allow an hour.

## 1. Pass on access

The outgoing team gives the new Communications Director and webmasters:

- [ ] Write access to this GitHub repository, and remove people who have left
- [ ] Edit access to the club's Google shared drive
- [ ] The Plesk login for the web server, through a password manager. Never by chat, email or a document, and change the password each year

Someone in the new team should be an admin of the repository. Only an admin can manage access and branch rules.

## 2. Update the team page

- [ ] Make this year's member sheet with the same headings as last year's: First Name, Last Name, Current Role, Year, UofT Email, LinkedIn, Discord
- [ ] In that sheet: File, Share, Publish to web, choose only the website tab, choose CSV. Everything on that tab becomes public
- [ ] Put the photos in a new folder such as `public/imgs/2t7_2t8_pics`, named `FirstnameLastname.webp`. `public/imgs/compress_headshots.py` crops and shrinks them
- [ ] In `src/config.js`, set `TEAM_FOLDER` and `TEAM_SHEET_URL`. The page's title follows the folder name

## 3. Start the year's content

If the Google Drive sheets are connected:

- [ ] Copy last year's `Website` folder into the new year's folder, rename the sheet and clear the old rows
- [ ] Set the new `Website` folder to "Anyone with the link: Viewer"
- [ ] In "Website - All Years", add a row to the Years tab and move `yes` in the Current column to it

Past events stay on the site, because older years stay in the Years tab.

If they are not connected yet, update `src/data/saved.js`. See [Changing content](content.md).

- [ ] Open every link on the Contact and Resources pages, and check the locker notice is still true

## 4. Publish once

- [ ] Follow "How a change goes live" in the [README](../README.md) with a small change, so the new team has done it once while someone can still help

## How publishing is set up

You should not need this unless publishing breaks.

- `.github/workflows/check.yml` tests and builds every pull request.
- `.github/workflows/publish.yml` runs when `main` changes. It writes the finished site to the `deploy` branch, calls the web server, then waits until the live site shows the new commit.
- On the server, Plesk's Git page follows the `deploy` branch, set to Automatic, and copies it into `/httpdocs/build`.
- GitHub calls the server through the repository secret `PLESK_WEBHOOK_URL`. It is the Webhook URL from the same Plesk page, without `:8443`, because that port is closed to the outside. Treat it like a password.
- The rule that lets addresses such as `/events` open directly is in `httpdocs/.htaccess` on the server, not in this repository. Do not delete it.
- Earlier years' sites are kept on the server in one folder per year, outside the public folder.

| Problem | Try |
|---|---|
| The check is red | Open it in the Actions tab. The first red line usually says which test or file |
| Publish is green but the site is old | Look for the warning that `PLESK_WEBHOOK_URL` is not set. In Plesk, open Git, then pull and deploy by hand |
| Publish fails at "Tell the web server" | The address in the secret may have changed: copy it from Plesk again |
| Pages other than the homepage give an error | `httpdocs/.htaccess` is missing. Restore it from a Plesk backup |
