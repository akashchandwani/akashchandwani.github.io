# akashchandwani.com

A personal blogging website created to share my thoughts and experiences on software technologies and open source tools.

## Technologies Used

1. Static website builder: [Hugo](https://gohugo.io/) 0.172 or later. CI and the dev container pin 0.172.3 (`.github/workflows/hugo.yaml`, `.devcontainer/devcontainer.json`)
2. Theme: Notebook, this site's own theme in `themes/notebook`
3. Comments: [giscus](https://giscus.app/), backed by GitHub Discussions
4. Diagrams: [Mermaid](https://gohugo.io/content-management/diagrams/#mermaid-diagrams)
5. Dev Containers: [Dev Containers](https://containers.dev)

## The Notebook theme

- **Layouts:** `themes/notebook/layouts`, using Hugo's template layout from v0.146 onwards (`home.html`, `page.html`, `_partials/`, `_markup/`).
- **Styles:** `themes/notebook/assets/css/main.css`. Light and dark modes follow the reader's system setting until they pick one with the `theme:` switch in the header; the choice is saved in their browser. Code colours are a hand-written green palette in `chroma.css`, the same in both modes.
- **Code blocks:** `themes/notebook/layouts/_markup/render-codeblock.html` renders shell commands (`bash`, `sh`, `shell`, `zsh`) as a terminal with a `$` prompt, and everything else as a vim window with line numbers and a status line. Write one command per line in shell blocks. Optional fence attributes:

  ````text
  ```java {title="ParentEntity.java",hl_lines=["4-5"]}
  @MappedSuperclass
  public abstract class ParentEntity {
  ```
  ````

  `title` names the window and `hl_lines` highlights lines, counted from the first line of the block. Each window has a copy button, and the copy leaves out the `$` and the line numbers.
- **Keyboard:** vi keys. On lists `j`/`k` move between posts and Enter or `o` opens one; on posts `j`/`k` scroll. `gg`/`G` go to the top and bottom, and `/` jumps to search. Readers can turn them off with the switch in the footer.
- **Search:** `/search/` searches `/index.json` in the browser. Every word must match, and text in quotes matches as a phrase.
- **Feed:** `/blog/index.xml`. The `.rss.xml` render hooks keep the feed's HTML plain, without the `#` heading markers or code windows.
- **Fonts:** IBM Plex Sans and IBM Plex Mono, self-hosted in `themes/notebook/static/fonts` under the SIL Open Font License.
- **Series:** add `series: ["Developer environment"]` to a post's front matter. Posts in a series are ordered by date and link to each other.
- **Comments:** stay hidden until `params.giscus.category` and `params.giscus.categoryId` are set in `hugo.yaml`.
- **Disclaimer:** the footer text comes from `params.disclaimer` in `hugo.yaml`.

## Setting up the application:

There are two ways to spin up this application

1. The hard way: Install everything in local and hope everything works in CI/CD as well :)
2. The easy way: Using dev containers. Just spin up the application in a docker container.

### Setting up the application: The Hard Way

Make sure you have the following tools installed as pre-requisite. The steps are for mac, but you can use alternatives for your OS.

#### Pre-requisites

1. Install Hugo 0.172 or later: `brew install hugo`, or `brew upgrade hugo` if you have an older one (check with `hugo version`)
2. install pre-commit tool: `pip install pre-commit`

#### Steps

1. Clone the repository
2. Run `pre-commit install -f` to install the `pre-commit` hooks in the repository
3. Run `hugo server` and open http://localhost:1313/
4. Optional: install an EditorConfig plugin in your text editor, so files already follow `.editorconfig` when the pre-commit check runs

### Setting up the application: The Easy Way

You can use the devcontainers to run a pre-configured development environment in your machine. This repository already has a pre-configured template in `.devcontainer/devcontainer.json`. All you have to do is to run this application on `github codespaces`, `vs code dev containers` or any devcontainer of your choice.

## Create a new content page

To create a new content page run the command
```sh
hugo new content content/blog/<your-page-name>.md
```

## Publish content

To publish the content you will have to

1. Set the `draft` key to false in the content page
2. Push the changes to `main`. GitHub Actions builds the site and deploys it to GitHub Pages

## Frequently used commands

1. Run `pre-commit autoupdate` to fetch and install the latest version of the `pre-commit` hooks
2. To generate a blog page, run `hugo new content content/blog/<page-name>.md`
3. To run the server with draft views enabled, run `hugo server -D`
4. To run the server `hugo server`

