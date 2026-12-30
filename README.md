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

### Article headers

For article pages, set `layout: layouts/article.njk` in front matter. To show a timestamp, add `created`, `updated`, or both as quoted `YYYY-MM-DD` dates. Omit both to hide it.

### Run Fallow locally

[Fallow](https://fallow.tools/) is optional and runs locally only. After `npm ci`, run this from the root:

```sh
npm exec --yes --package=fallow@3.17.0 -- fallow --no-cache
```

Fallow misses Nunjucks references, so check its findings before removing anything.
