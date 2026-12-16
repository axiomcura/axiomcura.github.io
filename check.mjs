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
console.log('data/site.json is valid');
