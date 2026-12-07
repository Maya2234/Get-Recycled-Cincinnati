# Get Recycled · Cincinnati

A pixel-art recycling game and guide for Cincinnati residents and visitors. Players sort 10 random items into **Rumpke curbside**, **the Cincinnati Recycling & Reuse Hub**, or **trash**, then get a letter grade, from *Sustainable Expert Recycler* down to *Landfill Lurker*.

**Live site:** _add your GitHub Pages link here (e.g. `https://<username>.github.io/Get-Recycled-Cincinnati/`)_
**Demo video:** _add link here_

![Hero](docs/screenshots/01-hero.jpg)

---

## 1. The problem and why it matters

**UN SDG 11 (Sustainable Cities & Communities)** and **SDG 12 (Responsible Consumption & Production)**

Most people *want* to recycle, but few know the local rules, and recycling rules are **local**. What's accepted in one city gets a cart rejected in another. This leads to two expensive failures:

- **Wishcycling.** People toss in items they *hope* are recyclable, such as plastic bags, hoses, clamshells and foam. These contaminate loads, wrap around sorting machines, and can ruin whole bales of otherwise good material. In Cincinnati, contaminated carts are tagged and **left uncollected**, and repeat offenders can lose their cart.
- **Dangerous disposal.** Batteries and vapes thrown in the trash or recycling start fires. Rumpke cites a **900% increase in battery fires since 2016**. Cincinnati bans batteries from *both* recycling and trash.

At the same time, many items that *can't* go curbside, like electronics, bulbs, soft plastics, foam and eyeglasses, **don't have to go to a landfill**. Cincinnati has the **Recycling & Reuse Hub** (911 Evans St, Lower Price Hill) to catch them, but many residents don't know it exists.

Cincinnati diverted **19,724 tons** of waste in 2024, a **21% diversion rate**. That means most of what the city throws away still goes to landfill. Better sorting is one of the cheapest, most direct ways an individual can raise that number.

## 2. How the UI addresses it

| Barrier | How Get Recycled responds |
|---|---|
| Rules feel boring and hard to remember | Turns sorting into a short **10-round game** with sound, streaks, animation and a grade to beat |
| People don't know the Hub exists | The Hub is one of the **three answers**, so every round teaches that it exists; a side card shows its address and hours |
| Generic "recycling tips" don't fit Cincinnati | Every item and explanation is based on **Rumpke, City of Cincinnati and Hub** sources |
| Getting it wrong teaches nothing | Every answer shows **why** and a **practical tip**, and the results screen reviews each missed item |
| Learners want more depth | Five **expandable guides** with infographics sit around and below the game |

The game is the hook and the guides are the reference. The design keeps both on one page, so players can move from playing to learning and back again.

## 3. How it works

### The game
1. Pick a level and press **Start**. A balanced deck of 10 items is drawn (3 curbside, 3 Hub, 3 trash, plus 1 wildcard) from **58 hand-drawn pixel items**. Items from your previous game are avoided so replays feel fresh.
   - **Easy:** everyday items, plus a hint button.
   - **Medium:** items that take local know-how.
   - **Hard:** tricky edge cases with a 12-second timer per item.
   - Each level draws only from its own items, so easy items never show up in Hard.
2. Each item drops onto a pedestal. **Drag it into a bin.** The bins bounce while you drag, open with a "Drop!" label when you hover, and the item flies in when you let go. A missed drop springs back. Tapping a bin or pressing 1 / 2 / 3 also works, for keyboard and accessibility.
3. Instant feedback: the correct bin is marked with a check, a wrong pick shakes, and a panel explains *why* with a Cincinnati-specific tip.
4. The progress pips at the top fill green or red. Three right answers in a row starts a 🔥 streak.
5. After round 10 you get a **letter grade** and a title, plus a review of every item you missed. A score of 9+ triggers pixel-leaf confetti, and 8+ suggests trying the next level. Your best score per level is saved in your browser.
6. **Challenge a friend:** an editable text template with your grade, level and a 🟩🟥 result row. Text it, copy it, or use your phone's share sheet.

| Question | Feedback | Results |
|---|---|---|
| ![](docs/screenshots/02-question.jpg) | ![](docs/screenshots/03-feedback.jpg) | ![](docs/screenshots/04-results.jpg) |

| Grade | Score | Title |
|---|---|---|
| A+ / A | 10 / 9 | Sustainable Expert Recycler |
| B | 8 | Eco Ace |
| C | 7 | Recycling Rookie |
| D | 6 | Well-Meaning Wishcycler |
| F | 0–5 | Landfill Lurker |

### Around the game
- **Did you know?** A rotating card of Cincinnati recycling facts.
- **The Hub.** Address, hours, and what the Hub takes.
- **By the numbers.** An infographic strip: 21% diversion meter, the can's 60-day loop, 1M+ tons diverted, and the 900% rise in battery fires.

### How-to-recycle flowchart
A step-by-step decision path: clean it → battery or electronic? → bottle, jug, tub, cup, can, carton, jar or paper? → soft plastic, foam, foil or oral care? → can someone reuse it? → trash. Each "yes" branch ends at the right destination, with prep tips.

### Expandable guides
1. **Why recycling matters.** A "journey of a can" infographic (cart, truck, sorting plant, new can).
2. **Cincinnati curbside (Rumpke).** Side-by-side Yes/No lists and the four prep rules.
3. **The Recycling & Reuse Hub.** Its four programs, fees, and prep rules.
4. **Recycling 101.** Myths vs. facts (chasing arrows, wishcycling, bagging, lids, batteries).
5. **Beyond the bin.** The waste-hierarchy pyramid (Refuse, Reduce, Reuse & repair, Recycle, Landfill).

![Hub guide](docs/screenshots/05-hub-guide.jpg)

### Design decisions
- **Visual language.** Cozy top-down pixel world: a sage-grass and dirt-path map, a pixel Cincinnati skyline with a suspension bridge over the river, and a recycling truck. It takes loose inspiration from Donna Szeto's site and adds original art and a local setting.
- **Title.** "GET RECYCLED" is built from **textile-patterned pixel letters** (Breton stripe, gingham, denim, plaid, polka dot…), a nod to alphabet art made from old clothes. It's a fitting image for reuse. Letters drop in and wiggle on hover.
- **Readability.** Pixel fonts (*Press Start 2P*, *Pixelify Sans*) are used only for short labels and headings. Body text uses **Atkinson Hyperlegible**, a font designed for low-vision readers.
- **Accessibility.** Keyboard play (1/2/3, Enter), visible focus outlines, `aria-live` feedback, a skip link, alt labels on infographics, a sound toggle, and support for `prefers-reduced-motion`.
- **Responsive.** Three-column layout on desktop (fact card, game, Hub card). It stacks with the game first on tablets and phones.

### Tech
Plain **HTML, CSS and vanilla JavaScript** with no build step, served as a static site.
All art is generated in code: sprites are 16×16 character grids drawn to `<canvas>`, and the title, background map and skyline are drawn procedurally. Sound effects are synthesized with the Web Audio API.

```
index.html        page structure and guide content
css/style.css     all styling (pixel frames, layout, animation)
js/sprites.js     palette + 48 hand-authored 16x16 sprites + renderer
js/items.js       58 game items with difficulty levels with answers, explanations, tips; grade table
js/art.js         textile title letters, tiled world background, skyline
js/game.js        game loop, input (click/keys/drag), sound, facts, results
```

**Run locally:** open `index.html`, or run `npx http-server` in the folder.
**Publish:** push to GitHub → *Settings → Pages → Deploy from branch → main / root*.

## 4. Sources
- Rumpke, acceptable recycling items: https://www.rumpke.com/residential/recycling-services/acceptable-items
- City of Cincinnati, curbside recycling and FAQ: https://www.cincinnati-oh.gov/recycling/
- Cincinnati Recycling & Reuse Hub, accepted items, what we don't take, price guide, drop-off: https://www.cincinnatirecyclingandreusehub.org/
- UN Sustainable Development Goals: https://sdgs.un.org/goals

Rules and fees change, so always check the source. This project is not affiliated with Rumpke, the City of Cincinnati, or the Hub.

## 5. AI use
_Edit this section to match your class's AI-use format._

- **Tool:** Claude (Anthropic) via Claude Code.
- **What I did:** chose the problem, scope and concept (Cincinnati-specific sorting game with three destinations, 10-round letter grading, expandable guides). I also provided the visual direction (pixel-art style, clothing-letter title, mood references) and reviewed and tested the result.
- **What AI did:** researched the Rumpke, City of Cincinnati and Hub websites to compile the item rules; wrote the HTML/CSS/JS; hand-authored the pixel sprites as code; and drafted this documentation.
- **Verification:** item answers were cross-checked against the source pages listed above. _(Note any items you corrected.)_
