# Guild War Tracker

Tracks deaths, XP gains and losses, and online activity for Tibia guilds.
A GitHub job collects data about every 15 minutes; the website displays it. Your computer can be off.

## Setup (about 10 minutes, free)

1. Create a GitHub account, then a new **public** repository.
2. **Add file > Upload files**: drag in `index.html`, `style.css`, `app.js`, `collector.mjs`, `config.json`, `README.md`. Commit.
3. **Add file > Create new file**: type the name `.github/workflows/track.yml`, paste in that file's contents, commit.
   (The `.github` folder is hidden on many computers, so dragging it in often misses it.)
4. **Settings > Pages > Source**: choose **GitHub Actions**.
5. **Actions > Track guild > Run workflow**. When it turns green, the run shows your website address.

## Tracking more guilds (for example your war enemies)

Edit `config.json`:

    { "world": "Westera", "guilds": ["Gobierno", "Enemy Guild Name"] }

All guilds must be on the same world.

## Limits

- Data starts from the first run. XP history cannot be backfilled.
- Exact XP is only public for the top 1000 characters on the world.
- XP gain/loss is the net change between hourly checks.
- Online time is estimated from 15-minute samples; short logins can be missed.
- GitHub may delay scheduled runs, sometimes well beyond 15 minutes. Gaps over 45 minutes are not counted as online time.
- Up to 150 characters are checked for deaths per run; larger rosters are covered over several runs.
- The site and its data are public to anyone with the link. Watchlist notes stay in your browser.
