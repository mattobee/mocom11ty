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

Set `layout: layouts/article.njk` in the page’s front matter. The title keeps its casing, and `summary` is optional.

```yaml
---
layout: layouts/article.njk
title: An article with a date
created: '2025-03-08'
updated: '2025-03-09'
---
```

Add `created` for the creation date and `updated` after an edit. Quote dates as `YYYY-MM-DD`. The header shows **Updated** if that’s the only valid date or if it’s later than `created`. Otherwise it shows **Created** with “never edited”, which means no later edit date is recorded. If neither date is valid, it shows no timestamp. Omit both fields if you don’t know the dates. Nothing is inferred from the file or build.

Readers see the date relative to their local day. The header uses days for the first week, then completed weeks, calendar months or calendar years. If a month is too short for the original day, its last day counts as the anniversary. Future dates and dates with JavaScript off stay absolute.

### Run Fallow locally

[Fallow](https://fallow.tools/) is optional and runs locally only. After `npm ci`, run this from the root:

```sh
npm exec --yes --package=fallow@3.17.0 -- fallow --no-cache
```

Fallow misses Nunjucks references, so check its findings before removing anything.
