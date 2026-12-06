import fs from 'node:fs';
import path from 'node:path';

const USERNAME = 'ahmed-Basal';
const EXCLUDED = new Set([
  'ahmed-Basal',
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

function buildStatsSvg({ publicRepos, totalStars, totalForks, followers, updatedDate }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 190" width="480" height="190" role="img" aria-label="GitHub Stats">
  <rect width="480" height="190" rx="12" fill="#0d1117" stroke="#30363d" stroke-width="1.2"/>
  <text x="24" y="34" fill="#38bdf8" font-family="ui-sans-serif, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" font-size="16" font-weight="700">GitHub Overview</text>
  <text x="456" y="34" text-anchor="end" fill="#64748b" font-family="ui-sans-serif, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" font-size="11">Updated ${escapeXml(updatedDate)}</text>

  <g transform="translate(24, 54)">
    <rect width="206" height="54" rx="8" fill="#161b22" stroke="#21262d"/>
    <text x="16" y="23" fill="#8b949e" font-family="ui-sans-serif, sans-serif" font-size="12">Public Repositories</text>
    <text x="16" y="43" fill="#f8fafc" font-family="ui-sans-serif, sans-serif" font-size="18" font-weight="700">${publicRepos}</text>
  </g>
  <g transform="translate(250, 54)">
    <rect width="206" height="54" rx="8" fill="#161b22" stroke="#21262d"/>
    <text x="16" y="23" fill="#8b949e" font-family="ui-sans-serif, sans-serif" font-size="12">Total Stars</text>
    <text x="16" y="43" fill="#f8fafc" font-family="ui-sans-serif, sans-serif" font-size="18" font-weight="700">${totalStars}</text>
  </g>
  <g transform="translate(24, 118)">
    <rect width="206" height="54" rx="8" fill="#161b22" stroke="#21262d"/>
    <text x="16" y="23" fill="#8b949e" font-family="ui-sans-serif, sans-serif" font-size="12">Total Forks</text>
    <text x="16" y="43" fill="#f8fafc" font-family="ui-sans-serif, sans-serif" font-size="18" font-weight="700">${totalForks}</text>
  </g>
  <g transform="translate(250, 118)">
    <rect width="206" height="54" rx="8" fill="#161b22" stroke="#21262d"/>
    <text x="16" y="23" fill="#8b949e" font-family="ui-sans-serif, sans-serif" font-size="12">Followers</text>
    <text x="16" y="43" fill="#f8fafc" font-family="ui-sans-serif, sans-serif" font-size="18" font-weight="700">${followers}</text>
  </g>
</svg>
`;
}

function buildLangsSvg(langEntries) {
  const colors = ['#38bdf8', '#34d399', '#818cf8', '#f59e0b', '#f472b6'];
  const total = langEntries.reduce((sum, [, count]) => sum + count, 0) || 1;
  let offset = 0;

  const barSegments = langEntries
    .map(([lang, count], i) => {
      const pct = (count / total) * 432;
      const seg = `<rect x="${24 + offset}" y="54" width="${pct.toFixed(1)}" height="10" fill="${colors[i % colors.length]}" />`;
      offset += pct;
      return seg;
    })
    .join('\n  ');

  const legend = langEntries
    .map(([lang, count], i) => {
      const pct = ((count / total) * 100).toFixed(1);
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 24 + col * 220;
      const y = 92 + row * 28;
      return `<g transform="translate(${x}, ${y})">
    <circle cx="6" cy="-4" r="5" fill="${colors[i % colors.length]}"/>
    <text x="18" y="0" fill="#c9d1d9" font-family="ui-sans-serif, sans-serif" font-size="13" font-weight="600">${escapeXml(lang)} <tspan fill="#8b949e" font-weight="400">(${pct}%)</tspan></text>
  </g>`;
    })
    .join('\n  ');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 190" width="480" height="190" role="img" aria-label="Top Languages">
  <rect width="480" height="190" rx="12" fill="#0d1117" stroke="#30363d" stroke-width="1.2"/>
  <text x="24" y="34" fill="#38bdf8" font-family="ui-sans-serif, -apple-system, Segoe UI, Helvetica, Arial, sans-serif" font-size="16" font-weight="700">Top Languages (Public Repos)</text>
  <clipPath id="barClip"><rect x="24" y="54" width="432" height="10" rx="5"/></clipPath>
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

  fs.mkdirSync(path.resolve('assets'), { recursive: true });
  fs.writeFileSync(
    path.resolve('assets/stats.svg'),
    buildStatsSvg({
      publicRepos: user.public_repos ?? ownRepos.length,
      totalStars,
      totalForks,
      followers: user.followers ?? 0,
      updatedDate,
    }),
    'utf8'
  );
  fs.writeFileSync(path.resolve('assets/langs.svg'), buildLangsSvg(topLangs), 'utf8');

  const recentRows = ownRepos.slice(0, 5).map((r) => {
    const rawDesc = r.description || FALLBACK_DESCRIPTIONS[r.name] || 'Software repository';
    const trimmed = rawDesc.length > 72 ? `${rawDesc.slice(0, 69)}...` : rawDesc;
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
  console.log('Updated README.md, assets/stats.svg, and assets/langs.svg');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
