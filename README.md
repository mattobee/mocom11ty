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

[Fallow](https://fallow.tools/) is optional and runs locally only. After `npm ci` in both the root and `mattobeecom`, run these from the root for the site and Studio:

```sh
npm exec --yes --package=fallow@3.17.0 -- fallow --no-cache
npm exec --yes --package=fallow@3.17.0 -- fallow --root mattobeecom --no-cache
```

Fallow misses Nunjucks references, so check its findings before removing anything.
