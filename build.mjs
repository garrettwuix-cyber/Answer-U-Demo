// Tiny zero-dependency static site builder.
//   node build.mjs
// Reads src/pages/*.html, expands {{> partial}} includes and data blocks,
// and writes finished pages next to this file (index.html, faq.html, ...).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const read = (p) => readFileSync(join(root, p), 'utf8');
const partial = (n) => read(`src/partials/${n}.html`);
const json = (p) => JSON.parse(read(p));

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const icon = (name, cls = '') =>
  `<svg class="icon ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const resources = json('src/data/resources.json');
const faq = json('src/data/faq.json');
const team = json('src/data/team.json');

/* ---------- generated blocks ---------- */

function renderFaq() {
  return faq
    .map(
      (q, i) => `
      <div class="acc-item" id="${esc(q.id)}" data-acc-item data-search="${esc((q.q + ' ' + q.a).toLowerCase())}">
        <h3 class="acc-item__h">
          <button class="acc-item__btn" type="button" aria-expanded="false" aria-controls="faq-panel-${i}" id="faq-btn-${i}">
            <span class="acc-item__title">${esc(q.q)}</span>
            <span class="acc-item__glyph" aria-hidden="true"></span>
          </button>
        </h3>
        <div class="acc-item__panel" id="faq-panel-${i}" role="region" aria-labelledby="faq-btn-${i}">
          <div class="acc-item__panel-inner"><p>${esc(q.a)}</p></div>
        </div>
      </div>`
    )
    .join('\n');
}

function renderResources() {
  return resources
    .map((c, ci) => {
      const n = c.offices.length;
      const tiles = c.offices
        .map(
          (o) => `
          <article class="office" id="office-${slug(o.name)}" data-office data-search="${esc((o.name + ' ' + o.desc + ' ' + c.title).toLowerCase())}">
            <h4>${esc(o.name)}</h4>
            <p>${esc(o.desc)}</p>
            <a href="${esc(o.url)}" target="_blank" rel="noopener">Visit website ↗<span class="sr-only"> (opens in a new tab)</span></a>
          </article>`
        )
        .join('');
      return `
      <section class="cat" data-acc-item data-cat="${esc(c.id)}" id="cat-${esc(c.id)}">
        <h3 class="cat__h">
          <button class="cat__btn" type="button" aria-expanded="false" aria-controls="cat-panel-${ci}" id="cat-btn-${ci}">
            <span class="cat__icon">${icon(c.icon)}</span>
            <span class="cat__text"><span class="cat__title">${esc(c.title)}</span><span class="cat__count">${n} ${n === 1 ? 'office' : 'offices'}</span></span>
            <span class="cat__glyph" aria-hidden="true"></span>
          </button>
        </h3>
        <div class="cat__panel acc-item__panel" id="cat-panel-${ci}" role="region" aria-labelledby="cat-btn-${ci}">
          <div class="acc-item__panel-inner"><div class="cat__grid">${tiles}</div></div>
        </div>
      </section>`;
    })
    .join('\n');
}

function renderChips() {
  const chips = ['Financial Aid and Scholarships', 'Academic Advising', 'Registrar', 'University Counseling Center', 'Basic Needs Collective'];
  const find = (label) => {
    const key = label.toLowerCase().replace('the office of ', '');
    for (const c of resources) for (const o of c.offices) {
      const nm = o.name.toLowerCase();
      if (nm === key || nm.endsWith(key)) return `office-${slug(o.name)}`;
    }
    return '';
  };
  return chips
    .map((l) => `<button type="button" class="chip" data-chip="${find(l)}">${esc(l)} <span class="chip__arrow" aria-hidden="true">→</span></button>`)
    .join('\n');
}

function renderTeam() {
  return team
    .map(
      (m, i) => `
    <article class="member${i % 2 ? ' member--alt' : ''}">
      <div class="container member__inner">
        <div class="member__avatar" aria-hidden="true"><span>${esc(m.name.split(' ').map((p) => p[0]).join(''))}</span></div>
        <div class="member__text">
          <p class="member__role">${esc(m.role)}</p>
          <h3 class="member__name">${esc(m.name)}</h3>
          <p class="member__bio" id="bio-${i}"><span>${esc(m.bio)}</span><span class="member__more" hidden> ${esc(m.more)}</span></p>
          <button type="button" class="member__toggle" aria-expanded="false" aria-controls="bio-${i}">Read More</button>
        </div>
      </div>
    </article>`
    )
    .join('\n');
}

/* ---------- page assembly ---------- */

function render(html, ctx) {
  // includes (nested)
  for (let guard = 0; guard < 8 && /\{\{>\s*[\w-]+\s*\}\}/.test(html); guard++) {
    html = html.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (_, n) => partial(n));
  }
  html = html
    .replace(/\{\{@faq\}\}/g, renderFaq)
    .replace(/\{\{@resources\}\}/g, renderResources)
    .replace(/\{\{@chips\}\}/g, renderChips)
    .replace(/\{\{@team\}\}/g, renderTeam)
    .replace(/\{\{@data\}\}/g, () =>
      JSON.stringify(resources.map((c) => ({ title: c.title, offices: c.offices.map((o) => ({ name: o.name, url: o.url })) }))).replace(/</g, '\\u003c')
    )
    .replace(/\{\{icon:([\w-]+)(?::([\w-]+))?\}\}/g, (_, n, c) => icon(n, c || ''))
    .replace(/\{\{title\}\}/g, esc(ctx.title))
    .replace(/\{\{description\}\}/g, esc(ctx.description))
    .replace(/\{\{active\}\}/g, ctx.active);
  if (ctx.active) {
    html = html.replace(new RegExp(`data-nav="${ctx.active}"`, 'g'), `data-nav="${ctx.active}" aria-current="page"`);
  }
  return html;
}

for (const file of readdirSync(join(root, 'src/pages')).filter((f) => f.endsWith('.html'))) {
  let src = read(`src/pages/${file}`);
  const ctx = { title: 'Answer U', description: '', active: 'none' };
  src = src.replace(/<!--@(\w+)\s+([\s\S]*?)-->\s*/g, (_, k, v) => ((ctx[k] = v.trim()), ''));
  writeFileSync(join(root, file), render(src, ctx));
  console.log('built', file);
}
