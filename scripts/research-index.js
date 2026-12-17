import { readFileSync } from 'node:fs';

const catalog = new URL('../src/data/research.json', import.meta.url);
const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function link(url) {
  if (!/^(https:\/\/|\/(?!\/))/.test(url)) throw new Error('Expected a local or HTTPS link: ' + url);
  return escape(url);
}

function arrow(url) {
  return '<span aria-hidden="true" class="arrow">' + (url.startsWith('/') ? '→' : '↗') + '</span>';
}

function venue(project) {
  return escape(project.venue) + ' ' + project.date.slice(0, 4);
}

function recent(project) {
  const { url, title } = project;
  return `<li><a href="${link(url)}">
            <span class="project-name">${escape(title)}</span>
            <span class="project-venue">${venue(project)}</span>
            ${arrow(url)}
          </a></li>`;
}

function entry(project) {
  const { url, title, note, image, summary, links } = project;
  const label = venue(project) + (note ? ' · ' + escape(note) : '');
  const resources = Object.entries(links ?? {}).map(([name, href]) =>
    `<a href="${link(href)}">${escape(name)} ${arrow(href)}</a>`).join('\n          ');
  return `<article>
        <a class="project" href="${link(url)}">
          <div class="art"><img src="${link(image)}" alt=""></div>
          <p class="venue">${label}</p>
          <h2>${escape(title)} ${arrow(url)}</h2>
        </a>
        <p class="summary">${escape(summary)}</p>
        <div class="resources">
          ${resources}
        </div>
      </article>`;
}

// Render static links in both Vite dev and production, including for visitors without JS.
export function researchIndex() {
  return {
    name: 'research-index',
    // Vite serves individual public files, while Pages also resolves directory links.
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        req.url = req.url.replace(/^(\/research\/[a-z0-9_-]+\/)(?=\?|$)/, '$1index.html');
        next();
      });
    },
    transformIndexHtml(html) {
      if (!/<!-- (recent-projects|research-index) -->/.test(html)) return html;
      const projects = JSON.parse(readFileSync(catalog, 'utf8'));
      for (const project of projects) {
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(project.date)) {
          throw new Error('Expected YYYY-MM for ' + project.title);
        }
      }
      projects.sort((a, b) => b.date.localeCompare(a.date));
      return html
        .replace('<!-- recent-projects -->', () => projects.slice(0, 3).map(recent).join('\n          '))
        .replace('<!-- research-index -->', () => projects.map(entry).join('\n      '));
    }
  };
}
