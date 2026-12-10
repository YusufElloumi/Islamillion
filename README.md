# Nādir

A daily trivia game with Islamic-themed prompts. Every valid answer counts, and you score more for rarer ones. *Nādir* (نادر) means "rare" in Arabic.

- 7 prompts a day, the same for every player (chosen by UTC date)
- 25 seconds per prompt
- 5 rarity tiers: **Shallows 10 · Lagoon 25 · Reef 50 · Deep 75 · Pearl 100**, and each answer shows "1 in X players"
- Results screen with a share grid you can copy, a practice mode, and a test mode
- Streaks and stats are saved in `localStorage`

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app: HTML, CSS, SVG art and JS. No build step. |
| `prompts.json` | Prompts, accepted answers, aliases and rarity estimates. |
| `embed.py` | Copies `prompts.json` into `index.html` so the page also works when opened from disk. |
| `test.mjs` | Checks the logic: alias collisions, that every alias matches, the tiers, and the daily seed. |

## Run locally

```bash
cd nadir
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` by double-clicking also works. The browser can't fetch `prompts.json` over `file://`, so the page falls back to the copy embedded in `index.html`.

**Hosting:** upload `index.html` and `prompts.json` to the same folder on any static host. The hosted page always loads the live `prompts.json`.

Useful URLs:
- `?test`: starts the **test round**. Each prompt accepts only `1`–`5`: **1** is a shallow, common answer (10 pts, about "1 in 2") and **5** is a Pearl (100 pts, "1 in 400" up to "1 in 10,000").
- `?date=2027-01-15`: previews that day's prompt set. Nothing is saved to stats in this mode.

## Adding prompts

Add an object to `prompts` in `prompts.json`:

```json
{
  "id": "rivers",                         // unique, never change it once live
  "text": "Name a river in the Muslim world",
  "short": "Rivers",                      // label shown on the results screen
  "defaultPct": 0.3,                      // rarity for answers without their own pct
  "ignore": ["river"],                    // optional: words dropped when matching ("Nile River" = "Nile")
  "sacred": false,                        // optional: true = don't show example answers when the player misses
  "numbered": false,                      // optional: true = "1", "2"… also match answers by position (used for surahs)
  "answers": [
    { "a": "Nile", "alt": ["Nil", "An-Nil"], "pct": 30 },
    { "a": "Euphrates", "alt": ["Furat", "Al-Furat"], "pct": 15 },
    { "a": "Oxus", "alt": ["Amu Darya", "Jayhun"] }
  ]
}
```

Then run:

```bash
node test.mjs      # flags aliases that clash, or answers that don't match
python3 embed.py   # optional: refreshes the copy embedded in index.html
```

`pct` is your estimate of the share of players who would give that answer. It sets the tier:

| pct | Tier | Points |
|---|---|---|
| ≥ 15 | Shallows | 10 |
| 5 – 15 | Lagoon | 25 |
| 1.5 – 5 | Reef | 50 |
| 0.4 – 1.5 | Deep | 75 |
| < 0.4 | Pearl | 100 |

You can change these thresholds and points in `CONFIG.TIERS` in `index.html`.

### How answer matching works
Answers are matched loosely, so you only need aliases for genuinely different names (Musa / Moses). Spelling variants are handled automatically:
- Case, accents, apostrophes (`Sha'ban` = `Shaban`) and hyphens are ignored.
- Leading articles are dropped (`Al-Fatihah` = `Fatiha`), as are words like *surah* and *prophet*. Doubled letters are collapsed, and `ee/oo/ou/o/y/dh` are treated as equivalent sounds.
- A trailing `-h` is dropped and simple plurals are accepted.
- One typo is forgiven for answers of 5+ letters, and two for 9+, as long as the typo doesn't fit two different answers.

## Editing the on-screen text
All visible copy is in the `COPY` object at the top of the script in `index.html`. That covers the game name, rules, buttons, timer label, tier hints, results, share text and error messages. Tier names and emoji are in `CONFIG.TIERS`.

## Switching to real rarity data
Scoring goes through `Rarity.pct(prompt, answer)`. Set `CONFIG.RARITY_ENDPOINT` to your API and implement two routes:

```
GET  {endpoint}/counts?day=YYYY-MM-DD
     -> { "prophets": { "Musa": 1520, "Ibrahim": 1310, "_total": 9800 }, ... }
POST {endpoint}/answer   { "day": "...", "promptId": "...", "answer": "Musa" }   (daily mode only)
```

Answers are reported by their canonical `a` name, so aliases are already merged. A prompt keeps its seeded estimates until it has `CONFIG.MIN_SAMPLE` answers (200 by default).

## Design notes
- Palette: midnight blue, emerald, sand and muted gold. The girih (8-point star) background and the pointed-arch prompt card are drawn in inline SVG.
- Fonts: Reem Kufi for headings and Inter for body text, both from Google Fonts. System fonts are used if those can't load.
- The timer is a crescent that dims inside a gold ring as time drains, and turns red in the last 5 seconds.
- Layout uses logical CSS properties (`inset-inline-end`, `padding-inline-start`, …). An Arabic version mostly needs `<html dir="rtl" lang="ar">` and translated `COPY`.
- Respect rules: there are no figurative images and no Quranic verses. The name of Allah appears only in the text of the 99 Names prompt. That prompt is marked `sacred`, so it never shows names on a miss, and the results screen uses its short label "The Beautiful Names".
