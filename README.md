# OpenSRO guide

A web page that explains how [OpenSRO](https://github.com/opensro-dev/opensro) works to someone who has never seen the project. It has two parts:

- **A map** at the top, where you step through a click, a login and a game file.
- **The text** of OpenSRO's own [`docs/architecture/ARCHITECTURE.md`](https://github.com/opensro-dev/opensro/blob/main/docs/architecture/ARCHITECTURE.md), which this repository copies once a day.

![The top of the page: a caravan nearing an oasis](public/preview.jpg)

The result is a folder of static files. It needs no server code, works on any web host and in any folder of a site, and loads nothing from other sites.

## Try it

You need [Node.js](https://nodejs.org/), in the version named in [.nvmrc](.nvmrc).

```sh
npm ci           # Install the exact dependencies
npm run dev      # Start the page, at the address it prints
```

| Command                | What it does                                                              |
| ---------------------- | ------------------------------------------------------------------------- |
| `npm run build`        | Builds the site into `dist/`                                              |
| `npm run preview`      | Serves `dist/` on this computer                                           |
| `npm run check`        | Checks formatting, lint, types and unit tests                             |
| `npm run test:e2e`     | Runs the browser tests against `dist/`, so build first after a change     |
| `npm run format`       | Formats every file                                                        |
| `npm run guide:fetch`  | Copies the latest text from OpenSRO                                       |
| `npm run guide:links`  | Checks that OpenSRO still has every file the page links to, after a build |
| `npm run guide:status` | Says whether the guide should be reviewed against OpenSRO's code          |

The browser tests need Chromium. The first run downloads it to Playwright's own folder, outside this repository. To use a Chromium-based browser you already have instead, set `CHROMIUM_PATH` to its program file. If Chromium does not start on Linux because system libraries are missing, `npx playwright install-deps chromium` installs them on Debian and Ubuntu.

On Windows, the `npm` commands are the same, but two things differ in PowerShell:

- **Variables**, such as `SITE_URL` and `CHROMIUM_PATH`, are set on a line of their own, and stay set until you close the window:

  ```powershell
  $env:SITE_URL = 'https://example.org/guide/'
  npm run build
  ```

- **`&&`** between two commands does not work in Windows PowerShell 5.1, which comes with Windows. Run the commands one after the other instead.

## How it stays up to date

```mermaid
flowchart LR
    Repo["OpenSRO on GitHub"] -->|"once a day"| Fetch["scripts/fetch.ts"]
    Fetch --> Copy["content/<br>saved copy"]
    Copy -->|"npm run build"| Page["dist/"]
    Page -->|"your choice"| Host["your web host"]
```

[`update.yml`](.github/workflows/update.yml) runs every day on GitHub. If the text changed, it builds the page, runs all the checks and pushes the new copy to `main`. If something fails, nothing is pushed, and GitHub emails whoever last changed the schedule.

- **The text** is never edited here. Change `ARCHITECTURE.md` in OpenSRO.
- **The map** is written by hand in [`index.html`](index.html). The last step of the daily job fails if the page links to a file that OpenSRO has moved or deleted.
- **Renamed sections:** the page needs the sections listed in [`build/render.ts`](build/render.ts). If one is renamed, the job fails and the last good text stays until the list is changed.

The job cannot tell whether the words are still true. When OpenSRO's architecture changes, the text and the map need a review: [docs/guide-review.md](docs/guide-review.md) says when and how. [AGENTS.md](AGENTS.md) makes AI agents check this and offer it.

Three things on GitHub can stop the job:

- The repository or its organization may not let workflows write. The setting is under **Settings → Actions → General → Workflow permissions**.
- A rule that protects `main` also blocks the job's push, unless GitHub Actions is allowed to bypass it.
- In a public repository, GitHub turns off scheduled workflows after 60 days without activity. It can be turned on again on the **Actions** tab.

## Publishing

[`pages.yml`](.github/workflows/pages.yml) publishes the page to GitHub Pages, at <https://cornelllo.github.io/opensro-guide/>. It runs after every push to `main` and after every daily update. In a copy of this repository, first set **Settings → Pages → Source** to **GitHub Actions**.

To host the page somewhere else, the build command is `npm run build` and the folder to publish is `dist/`.

Set `SITE_URL` to the page's full address when you build. `pages.yml` does this itself, with the address GitHub gives it. It adds the tags that search engines and link previews need. Without it, the page works but leaves them out.

```sh
SITE_URL=https://example.org/guide/ npm run build
```

To publish the daily updates too, pick the row that fits:

| Where it is hosted                                                  | What to do                                                                                                                                                                                                                                |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A service that builds from the repository, as Netlify and Vercel do | Connect the repository. The daily push to `main` should start a build like any other push                                                                                                                                                 |
| Anywhere a GitHub workflow can upload to, as `pages.yml` does       | Add a workflow that builds and uploads `dist/`. **Start it on `push` and also on `workflow_run` of "Update the guide"**, because GitHub starts no `push` workflow for a push that another workflow made with its own token                |
| Your own server, without GitHub Actions                             | Run `npm run guide:fetch && npm run build` from a daily timer such as cron, then copy `dist/` to the web server's folder. The text is then updated on that server only, so `update.yml` can be deleted. Run `npm run guide:links` as well |

The page carries its own Content Security Policy, so no headers are required. If your server can set headers, these are worth adding: `X-Content-Type-Options: nosniff`, `Content-Security-Policy: frame-ancestors 'none'`, and a long `Cache-Control` for `assets/` only, whose file names change with their content.

## Where things are

| Path                       | What it is                                                                             |
| -------------------------- | -------------------------------------------------------------------------------------- |
| [`index.html`](index.html) | The page, with the map's steps. The `guide:` comments are filled in during the build   |
| [`content/`](content)      | The copy of the text, and which commit it came from                                    |
| [`build/`](build)          | Turns the text into HTML and its diagrams into pictures, during the build              |
| [`scripts/`](scripts)      | The commands that fetch the text, check the links and prepare the browser tests        |
| [`src/`](src)              | What runs in the browser: the map, the theme button, the styles and the desert picture |
| [`public/`](public)        | Files copied to `dist/` unchanged                                                      |
| [`tests/`](tests)          | Unit tests, and browser tests that serve the page from a folder                        |

The text comes from another repository, so [`build/render.ts`](build/render.ts) must keep raw HTML, scripts, inline styles and outside pictures in it out of the page. Unit tests check this.

## License

[AGPL-3.0](LICENSE), like OpenSRO, whose text it contains. The fonts are [Outfit](https://github.com/Outfitio/Outfit-Fonts) and [El Messiri](https://fonts.google.com/specimen/El+Messiri), under the SIL Open Font License. The desert and the tiles were drawn for this page and contain nothing from the game.
