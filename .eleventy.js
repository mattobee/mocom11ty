import markdownFilter from './src/_includes/markdownFilter.js';
import randomPhrase from './src/_includes/randomPhrase.js';
import icons from './src/_includes/icon.js';
import lightningCSS from '@11tyrocks/eleventy-plugin-lightningcss';

const articleDateFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

function parseArticleDate(value) {
  if (
    typeof value !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith('0000')
  )
    return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return date.toISOString().slice(0, 10) === value ? date : null;
}

export default function (eleventyConfig) {
  // Passthrough copy for static assets
  eleventyConfig.addPassthroughCopy('src/images');
  eleventyConfig.addPassthroughCopy('src/scripts');
  eleventyConfig.addPassthroughCopy({
    'node_modules/@fontsource/atkinson-hyperlegible/latin-400.css':
      'fonts/atkinson-hyperlegible/latin-400.css',
    'node_modules/@fontsource/atkinson-hyperlegible/latin-400-italic.css':
      'fonts/atkinson-hyperlegible/latin-400-italic.css',
    'node_modules/@fontsource/atkinson-hyperlegible/latin-700.css':
      'fonts/atkinson-hyperlegible/latin-700.css',
    'node_modules/@fontsource/atkinson-hyperlegible/latin-700-italic.css':
      'fonts/atkinson-hyperlegible/latin-700-italic.css',
    'node_modules/@fontsource/atkinson-hyperlegible/files':
      'fonts/atkinson-hyperlegible/files',
    'node_modules/@fontsource-variable/space-grotesk/wght.css':
      'fonts/space-grotesk/wght.css',
    'node_modules/@fontsource-variable/space-grotesk/files':
      'fonts/space-grotesk/files',
  });

  // Add plugins
  eleventyConfig.addPlugin(lightningCSS, {
    sourceMap: true,
  });

  // Add shortcodes
  eleventyConfig.addShortcode('year', () => `${new Date().getFullYear()}`);

  // Add filters
  markdownFilter(eleventyConfig);
  eleventyConfig.addFilter('articleTimestamp', (created, updated) => {
    const createdDate = parseArticleDate(created);
    const updatedDate = parseArticleDate(updated);
    const showUpdated =
      updatedDate && (!createdDate || updatedDate >= createdDate);
    const date = showUpdated ? updatedDate : createdDate;
    if (!date) return null;
    return {
      label: showUpdated ? 'Updated' : 'Created',
      iso: showUpdated ? updated : created,
      text: articleDateFormat.format(date),
    };
  });
  eleventyConfig.addFilter('prioritiseProjects', (projects, first, last) => {
    const ranks = new Map(
      [...first, null, ...last].map((slug, index) => [slug, index])
    );
    const rank = ({ fileSlug }) => ranks.get(fileSlug) ?? first.length;
    return [...projects].sort((a, b) => rank(a) - rank(b));
  });

  // Add shortcodes
  randomPhrase(eleventyConfig);
  icons(eleventyConfig);

  return {
    dir: { input: 'src', output: 'dist', data: '_data' },
    passthroughFileCopy: true,
    templateFormats: ['njk', 'md', 'css', 'html', 'yml', 'png'],
    htmlTemplateEngine: 'njk',
  };
}
