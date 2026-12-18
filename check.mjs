// Checks that everything data/site.json points at exists, so a typo fails the build and not the live page.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const site = JSON.parse(readFileSync('data/site.json', 'utf8'));
const works = new Map(site.works.map((work) => [work.id, work]));

for (const path of [site.profile.image.src, site.profile.cv, ...site.works.map((w) => w.image), ...site.gallery.map((g) => g.src), ...site.toolkit.map((t) => t.logo)]) {
    assert(existsSync(path), `Missing file: ${path}`);
}
for (const { work } of site.toolkit) {
    assert(works.get(work)?.install && works.get(work)?.github, `Toolkit entry "${work}" needs a work with install and github`);
}
for (const work of site.works) {
    assert(/^10\.\d+\//.test(work.doi), `Bad DOI in "${work.id}"`);
    assert(work.authors.every((a) => a.includes(', ')), `Authors in "${work.id}" must be "Family, Given"`);
}
for (const post of JSON.parse(readFileSync('blogs/posts.json', 'utf8'))) {
    assert(existsSync(`blogs/${post.file}`), `Missing post: blogs/${post.file}`);
    assert(!post.image || (existsSync(post.image) && post.imageAlt), `Post "${post.file}" image is missing, or has no imageAlt`);
    assert(post.title && post.summary && /^\d{4}-\d{2}-\d{2}$/.test(post.date), `Post "${post.file}" needs a title, a summary and a date as YYYY-MM-DD`);
}
console.log('data/site.json and blogs/posts.json are valid');
