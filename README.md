# mocom11ty

## Getting Started

Install all dependencies using npm:

```
$ nvm use
$ npm install
```

### To Develop

```
$ npm start
```

And in debug mode:

```
$ npm run debugstart
```

You can view the website locally at the given URL:

```
$ [11ty] Server at http://localhost:8081/
```

### To Build

```
npm run build
```

### Run Fallow locally

[Fallow](https://fallow.tools/) reports potentially unused code and dependencies, duplication, and complex functions. It's optional and doesn't change source files or run in CI.

Install the npm dependencies in each package first (`npm ci` and `npm ci --prefix mattobeecom` from the repo root). Run these commands from the repo root with the verified Fallow version:

```sh
npm exec --yes --package=fallow@3.17.0 -- fallow --version
npm exec --yes --package=fallow@3.17.0 -- fallow --no-cache
npm exec --yes --package=fallow@3.17.0 -- fallow --root mattobeecom --no-cache
```

The first report covers the site and also sees the nested Studio package. Use the Studio-rooted report for Studio findings: that's where Fallow detects the Sanity CLI and Studio configs as entry points. Add `--format json` for a machine-readable report, or insert `list --entry-points` after `fallow` to check what's treated as an entry point.

Fallow 3.17.0 doesn't follow Nunjucks references. The site config lists the Eleventy config and the script and stylesheet loaded by the base layout. Check templates, build config and runtime use before acting on findings, especially for CSS selectors or assets loaded by path, such as fonts and icons. A finding isn't a deletion recommendation, and a clean report isn't a conformance check.
