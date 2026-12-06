import fs from 'node:fs';
import path from 'node:path';

const USERNAME = 'ahmed-Basal';
const EXCLUDED = new Set([
  'ahmed-Basal',
  'ahmed-Basal.github.io',
  'sportz-webscoket-',
  'leavemangemetnSystem',
  'schoolmangement',
]);

const FALLBACK_DESCRIPTIONS = {
  CURATED: 'Luxury e-commerce storefront & admin platform (.NET 10, Next.js 15)',
  'Event-Hub': 'Meetup, ticketing & community platform for Egypt (.NET 11, Next.js 15)',
  VidePlus: 'Video streaming, Creator Studio & SSE platform (.NET 10 VSA, Next.js 15)',
  codecollabs: 'Developer collaboration workspace with VSA & CQRS (.NET 9, PostgreSQL)',
  ShopVerse: 'E-commerce storefront & RBAC admin (Angular 17, Node.js, Prisma)',
  'questmind-3d': '3D Neo-Brutalist desktop focus & task OS (TypeScript, Electron, SQLite)',
  'E-comerce-NodeJs': 'Full-stack e-commerce (Angular 17, PrimeNG, Node.js, MongoDB)',
};

const THEMES = {
  light: {
    bg: '#ffffff',
    subBg: '#f8fafc',
    border: '#e2e8f0',
    borderSoft: '#eef2f7',
    ink: '#0f172a',
    muted: '#475569',
    faint: '#64748b',
    bars: ['#2563eb', '#059669', '#d97706', '#e11d48', '#4f46e5'],
    live: '#059669',
    accent: '#2563eb',
  },
  dark: {
    bg: '#111827',
    subBg: '#1e293b',
    border: '#334155',
    borderSoft: '#1f2937',
    ink: '#f8fafc',
    muted: '#cbd5e1',
    faint: '#94a3b8',
    bars: ['#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#818cf8'],
    live: '#34d399',
    accent: '#38bdf8',
  },
};

const headers = {
  'User-Agent': 'profile-readme-updater',
  Accept: 'application/vnd.github+json',
};
if (process.env.GITHUB_TOKEN) {
  headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
}

async function fetchJson(url) {
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}: ${await res.text()}`);
  }
  return res.json();
}

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildStatsSvg({ publicRepos, totalStars, totalForks, followers, updatedDate }, t) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 192" width="420" height="192" role="img" aria-label="GitHub Overview">
  <rect width="420" height="192" rx="10" fill="${t.bg}" stroke="${t.border}" stroke-width="1.2"/>
  <text x="22" y="34" fill="${t.ink}" font-family="ui-sans-serif, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" font-size="15.5" font-weight="800" letter-spacing="-0.3">GitHub Overview</text>
  <text x="398" y="34" text-anchor="end" fill="${t.faint}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11">${escapeXml(updatedDate)}</text>
  <line x1="22" y1="48" x2="398" y2="48" stroke="${t.borderSoft}" stroke-width="1"/>

  <g transform="translate(22, 62)">
    <rect width="182" height="50" rx="8" fill="${t.subBg}" stroke="${t.border}"/>
    <text x="14" y="20" fill="${t.faint}" font-family="ui-sans-serif, -apple-system, Segoe UI, sans-serif" font-size="11.5">Public Repos</text>
    <text x="14" y="40" fill="${t.ink}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="17.5" font-weight="700">${publicRepos}</text>
  </g>
  <g transform="translate(216, 62)">
    <rect width="182" height="50" rx="8" fill="${t.subBg}" stroke="${t.border}"/>
    <text x="14" y="20" fill="${t.faint}" font-family="ui-sans-serif, -apple-system, Segoe UI, sans-serif" font-size="11.5">Total Stars</text>
    <text x="14" y="40" fill="${t.accent}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="17.5" font-weight="700">${totalStars}</text>
  </g>
  <g transform="translate(22, 122)">
    <rect width="182" height="50" rx="8" fill="${t.subBg}" stroke="${t.border}"/>
    <text x="14" y="20" fill="${t.faint}" font-family="ui-sans-serif, -apple-system, Segoe UI, sans-serif" font-size="11.5">Total Forks</text>
    <text x="14" y="40" fill="${t.ink}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="17.5" font-weight="700">${totalForks}</text>
  </g>
  <g transform="translate(216, 122)">
    <rect width="182" height="50" rx="8" fill="${t.subBg}" stroke="${t.border}"/>
    <text x="14" y="20" fill="${t.faint}" font-family="ui-sans-serif, -apple-system, Segoe UI, sans-serif" font-size="11.5">Followers</text>
    <text x="14" y="40" fill="${t.live}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="17.5" font-weight="700">${followers}</text>
  </g>
</svg>
`;
}

function buildLangsSvg(langEntries, t) {
  const total = langEntries.reduce((sum, [, count]) => sum + count, 0) || 1;
  const barWidth = 376;
  let offset = 0;

  const barSegments = langEntries
    .map(([lang, count], i) => {
      const pct = (count / total) * barWidth;
      const seg = `<rect x="${(22 + offset).toFixed(1)}" y="66" width="${pct.toFixed(1)}" height="9" fill="${t.bars[i % t.bars.length]}" />`;
      offset += pct;
      return seg;
    })
    .join('\n  ');

  const legend = langEntries
    .map(([lang, count], i) => {
      const pct = ((count / total) * 100).toFixed(1);
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 22 + col * 192;
      const y = 108 + row * 29;
      return `<g transform="translate(${x}, ${y})">
    <circle cx="5" cy="-4" r="4.5" fill="${t.bars[i % t.bars.length]}"/>
    <text x="16" y="0" fill="${t.ink}" font-family="ui-sans-serif, -apple-system, Segoe UI, sans-serif" font-size="12.5" font-weight="600">${escapeXml(lang)} <tspan fill="${t.faint}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11.5" font-weight="400">${pct}%</tspan></text>
  </g>`;
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 192" width="420" height="192" role="img" aria-label="Top Languages">
  <rect width="420" height="192" rx="10" fill="${t.bg}" stroke="${t.border}" stroke-width="1.2"/>
  <text x="22" y="34" fill="${t.ink}" font-family="ui-sans-serif, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" font-size="15.5" font-weight="800" letter-spacing="-0.3">Top Languages</text>
  <text x="398" y="34" text-anchor="end" fill="${t.faint}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="11">public repos</text>
  <line x1="22" y1="48" x2="398" y2="48" stroke="${t.borderSoft}" stroke-width="1"/>
  <clipPath id="barClip"><rect x="22" y="66" width="${barWidth}" height="9" rx="4.5"/></clipPath>
  <g clip-path="url(#barClip)">
  ${barSegments}
  </g>
  ${legend}
</svg>
`;
}

async function main() {
  const user = await fetchJson(`https://api.github.com/users/${USERNAME}`);
  const repos = await fetchJson(
    `https://api.github.com/users/${USERNAME}/repos?per_page=100&type=owner&sort=pushed`
  );

  const ownRepos = repos.filter((r) => !r.fork && !EXCLUDED.has(r.name));
  const totalStars = ownRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  const totalForks = ownRepos.reduce((sum, r) => sum + (r.forks_count || 0), 0);

  const langCounts = new Map();
  for (const r of ownRepos) {
    if (r.language) {
      langCounts.set(r.language, (langCounts.get(r.language) || 0) + 1);
    }
  }
  const topLangs = [...langCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const updatedDate = new Date().toISOString().slice(0, 10);
  const statsPayload = {
    publicRepos: user.public_repos ?? ownRepos.length,
    totalStars,
    totalForks,
    followers: user.followers ?? 0,
    updatedDate,
  };

  fs.mkdirSync(path.resolve('assets'), { recursive: true });
  for (const [mode, theme] of Object.entries(THEMES)) {
    fs.writeFileSync(path.resolve(`assets/stats-${mode}.svg`), buildStatsSvg(statsPayload, theme), 'utf8');
    fs.writeFileSync(path.resolve(`assets/langs-${mode}.svg`), buildLangsSvg(topLangs, theme), 'utf8');
  }

  const recentRows = ownRepos.slice(0, 5).map((r) => {
    const rawDesc = r.description || FALLBACK_DESCRIPTIONS[r.name] || 'Software repository';
    const trimmed = rawDesc.length > 68 ? `${rawDesc.slice(0, 65)}...` : rawDesc;
    const desc = trimmed.replace(/\|/g, '\\|');
    const lang = r.language || '—';
    const pushed = r.pushed_at ? r.pushed_at.slice(0, 10) : '—';
    return `| [**${r.name}**](${r.html_url}) | ${desc} | \`${lang}\` | ${pushed} |`;
  });

  const recentTable = [
    '| Repository | Summary | Language | Updated |',
    '|---|---|---|---|',
    ...recentRows,
  ].join('\n');

  const template = fs.readFileSync(path.resolve('README.template.md'), 'utf8');
  const output = template.replace('<!--RECENT-->', recentTable);
  fs.writeFileSync(path.resolve('README.md'), output, 'utf8');
  console.log('Updated README.md and light/dark Studio Editorial SVGs');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
