# Project detail

Each project in `PROJECTS` has a client-rendered page at `/projects/<slug>` with case-study copy.

## Sub-features

- `detail-render` shows name, tagline, and body sections for a known slug.
- `detail-back` returns to `/?at=<roomId>` as `Back to the workshop` when the room is built, otherwise to `/?view=plain#<section>` as `Back to all work`.

## How to get to it (user POV)

- Open `/projects/portfolio` or `/projects/salary-stream` directly (under the site base path). The exhibit and the plain version link here.

## Driving it with cursor-ide-browser

Preconditions:

- Doctor is green.
- `VERIFY_URL/projects/portfolio` returns 200.

- **Open.** `browser_navigate` to `VERIFY_URL/projects/portfolio`. The heading `Portfolio` and tagline `First-person walkable workshop` are present. There is no `Ask Daniel about this project` control.
- **Back.** Choose `Back to all work`. The plain version shows its Personal work section.
- **Work slug.** Open `VERIFY_URL/projects/document-ai`. `Back to the workshop` goes to `/?at=infrrd`.
- **Proof.** Snapshot the detail page showing the heading and back link.

## Gotchas

- A missing slug is an in-app not-found view, not a Next `notFound()`.
- Stay on slugs from `PROJECTS`.
