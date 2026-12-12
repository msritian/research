# Research page

https://msritian.github.io/research/

A static page with no build step. GitHub Pages serves it from the `gh-pages` branch.

| File | What it holds |
|---|---|
| `data/research.json` | The intro, research areas and every project |
| `data/reading.json` | Papers being read |
| `data/profile.json` | Avatar and footer links |
| `assets/media/` | Clips and figures |

## Add a project

Add an entry to `projects` under a theme in `data/research.json`. With `"compact": true` it only needs `id`, `title`,
`when` and `finding`. A full entry also takes `stats`, `links`, `media` (a `video` or a `chart`) and
`details`. Each project can be linked directly, for example `/research/#gaussbridge`.

## Preview

Run `python3 -m http.server` here and open http://localhost:8000.
