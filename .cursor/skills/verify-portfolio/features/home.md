# Home page

Home is a full-viewport 3D world. There is no scroll of projects, skills, about, or contact.

## Sub-features

- `home-world` is the career road. The canvas lives in `[data-career-world]`. Click to start, then walk with W and S. A and D shift within the path. Reduced motion renders `[data-career-fallback]` and no canvas. `/?at=<stopId>` starts the world at that stop.
- Corner links go to GitHub, LinkedIn, and email. The navbar is absent on `/`.

## How to get to it (user POV)

- Open `/` under the site base path.
- Click the start prompt, then walk the road.

## Driving it with cursor-ide-browser

Preconditions:

- Doctor is green.
- Start at `VERIFY_URL`.

- **Land.** `browser_navigate` to `VERIFY_URL`. The prompt `Click to start` is present. There is no navbar, no `Open terminal` control, and no `Ask Daniel` control.
- **World.** `[data-career-world]` contains a canvas unless `[data-career-fallback]` is showing.
- **Walk.** After the start click, `W` moves the figure along the road and a nearby stop writes its name on screen. The hint reads `W S to walk`.
- **Proof.** Snapshot `/` showing the world and no section headings from the old page.

## Gotchas

- Project routes still exist at `/projects/:slug`. The world does not link into them.
- The navbar returns on those project routes.
