// Local Docusaurus plugin: reads the blog posts at build time and exposes
// the latest posts and the latest TipTop version to the home page
// (usePluginData('latest-posts')). No need to edit the home page at each release.
const fs = require('fs');
const path = require('path');

function frontMatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const fm = {};
  if (!m) return fm;
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^(\w+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return fm;
}

function excerpt(src) {
  const body = src.replace(/^---[\s\S]*?---/, '').split('<!-- truncate -->')[0];
  let text = body
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`#>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  // Skip a first sentence that only repeats the title ("... are now available! 🎉")
  const sentences = text.split(/(?<=[.!?])\s+/);
  if (sentences.length > 1 && /(available|are here|released)/i.test(sentences[0])) {
    sentences.shift();
  }
  text = sentences.join(' ').replace(/^[^A-Za-z0-9]+/, '');
  return text.length > 180 ? text.slice(0, 177).replace(/\s+\S*$/, '') + '…' : text;
}

module.exports = function latestPostsPlugin(context) {
  return {
    name: 'latest-posts',
    getPathsToWatch() {
      return [path.join(context.siteDir, 'blog', '*.md')];
    },
    async loadContent() {
      const dir = path.join(context.siteDir, 'blog');
      const posts = fs.readdirSync(dir)
        .filter((f) => /^\d{4}-\d{2}-\d{2}.*\.mdx?$/.test(f))
        .map((f) => {
          const src = fs.readFileSync(path.join(dir, f), 'utf8');
          const fm = frontMatter(src);
          return {
            date: f.slice(0, 10),
            title: (fm.title || f).replace(/^[^A-Za-z0-9]+/, '').trim(),
            permalink: `/blog/${fm.slug}`,
            excerpt: excerpt(src),
            isRelease: /NewRelease/.test(fm.tags || ''),
          };
        })
        .filter((p) => p.permalink !== '/blog/undefined')
        .sort((a, b) => b.date.localeCompare(a.date));
      const release = posts.find((p) => p.isRelease && /TipTop v\d/i.test(p.title));
      const version = release ? release.title.match(/TipTop v(\d+(?:\.\d+)+)/i)[1] : null;
      return {
        latest: posts.slice(0, 3),
        release: release ? {version, permalink: release.permalink, date: release.date} : null,
      };
    },
    async contentLoaded({content, actions}) {
      actions.setGlobalData(content);
    },
  };
};
