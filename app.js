/* ============================================================
   GitHub Timeline — app.js
   ============================================================ */

// ============================================================
// Language color map (GitHub canonical colors)
// ============================================================
const LANGUAGE_COLORS = {
  JavaScript:  '#f1e05a',
  TypeScript:  '#3178c6',
  Python:      '#3572A5',
  Java:        '#b07219',
  'C++':       '#f34b7d',
  C:           '#555555',
  'C#':        '#178600',
  Ruby:        '#701516',
  Go:          '#00ADD8',
  Rust:        '#dea584',
  PHP:         '#4F5D95',
  Swift:       '#F05138',
  Kotlin:      '#A97BFF',
  HTML:        '#e34c26',
  CSS:         '#563d7c',
  SCSS:        '#c6538c',
  Shell:       '#89e051',
  Vue:         '#41b883',
  Dart:        '#00B4AB',
  Scala:       '#c22d40',
  Elixir:      '#6e4a7e',
  R:           '#198CE7',
  Haskell:     '#5e5086',
  Lua:         '#000080',
  Dockerfile:  '#384d54',
};

// ============================================================
// DOM refs
// ============================================================
const input         = document.getElementById('username-input');
const generateBtn   = document.getElementById('generate-btn');
const inputError    = document.getElementById('input-error');
const loadingEl     = document.getElementById('loading');
const resultsEl     = document.getElementById('results');
const userProfileEl = document.getElementById('user-profile');
const yearSummaryEl = document.getElementById('year-summary');
const timelineEl    = document.getElementById('timeline');
const themeToggle   = document.getElementById('theme-toggle');


// ============================================================
// Theme
// ============================================================
function getSystemTheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('gh-timeline-theme', theme);
}

function initTheme() {
  const saved = localStorage.getItem('gh-timeline-theme');
  applyTheme(saved || getSystemTheme());
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});


// ============================================================
// Input validation
// ============================================================

// GitHub username rules: alphanumeric + hyphens, no leading/trailing hyphens, 1–39 chars
const GITHUB_USERNAME_RE = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$|^[a-zA-Z0-9]$/;

function validateUsername(raw) {
  const username = raw.trim();
  if (!username) return 'Please enter a GitHub username.';
  if (username.length > 39) return 'GitHub usernames are at most 39 characters.';
  if (!GITHUB_USERNAME_RE.test(username)) {
    return 'Invalid username — use only letters, numbers, and hyphens (no leading/trailing hyphens).';
  }
  return null;
}


// ============================================================
// GitHub API
// ============================================================
async function fetchJSON(url) {
  const res = await fetch(url);
  if (res.status === 404) throw Object.assign(new Error('NOT_FOUND'), { status: 404 });
  if (res.status === 403) throw Object.assign(new Error('RATE_LIMIT'), { status: 403 });
  if (!res.ok) throw new Error(`GitHub API error ${res.status}`);
  return res.json();
}

function fetchUser(username) {
  return fetchJSON(`https://api.github.com/users/${encodeURIComponent(username)}`);
}

function fetchRepos(username) {
  return fetchJSON(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=created&direction=asc&per_page=100`
  );
}


// ============================================================
// Utility helpers
// ============================================================
function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

function formatCount(n) {
  if (n >= 1000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

function groupByYear(repos) {
  return repos.reduce((acc, repo) => {
    const year = String(new Date(repo.created_at).getFullYear());
    if (!acc[year]) acc[year] = [];
    acc[year].push(repo);
    return acc;
  }, {});
}


// ============================================================
// Render: User profile card
// ============================================================
function renderUserProfile(user) {
  const name   = escapeHtml(user.name || user.login);
  const login  = escapeHtml(user.login);
  const avatar = escapeHtml(user.avatar_url || '');
  const loc    = user.location ? `<span class="profile-stat">📍 ${escapeHtml(user.location)}</span>` : '';
  const fol    = user.followers != null
    ? `<span class="profile-stat"><strong>${formatCount(user.followers)}</strong> followers</span>` : '';
  const foling = user.following != null
    ? `<span class="profile-stat"><strong>${formatCount(user.following)}</strong> following</span>` : '';
  const repos  = user.public_repos != null
    ? `<span class="profile-stat"><strong>${formatCount(user.public_repos)}</strong> public repos</span>` : '';

  userProfileEl.innerHTML = `
    <img class="profile-avatar"
         src="${avatar}"
         alt="Avatar of ${login}"
         width="72" height="72"
         onerror="this.style.display='none'" />
    <div class="profile-info">
      <div class="profile-name">
        <a class="profile-link" href="https://github.com/${login}" target="_blank" rel="noopener noreferrer">${name}</a>
      </div>
      <div class="profile-login">@${login}</div>
      <div class="profile-stats">${repos}${fol}${foling}${loc}</div>
    </div>
  `;
}


// ============================================================
// Render: Year summary bar (bonus feature)
// ============================================================
function renderYearSummary(byYear) {
  const years = Object.keys(byYear).sort((a, b) => Number(a) - Number(b));
  if (years.length === 0) { yearSummaryEl.innerHTML = ''; return; }

  const tags = years.map(year => {
    const count = byYear[year].length;
    return `
      <button
        class="year-tag"
        type="button"
        onclick="document.getElementById('year-${year}').scrollIntoView({behavior:'smooth',block:'start'})"
        aria-label="Jump to ${year} (${count} repo${count !== 1 ? 's' : ''})">
        ${escapeHtml(year)} <span class="year-count">${count}</span>
      </button>`;
  }).join('');

  yearSummaryEl.innerHTML = `
    <p class="year-summary-title">Repositories by year</p>
    <div class="year-tags">${tags}</div>
  `;
}


// ============================================================
// Render: Timeline
// ============================================================
function renderTimeline(byYear) {
  const years = Object.keys(byYear).sort((a, b) => Number(a) - Number(b));

  if (years.length === 0) {
    timelineEl.innerHTML =
      '<p style="color:var(--text-muted);text-align:center;padding:40px 0;">No public repositories found.</p>';
    return;
  }

  timelineEl.innerHTML = years.map(year => {
    const repos = byYear[year];
    const cards = repos.map((repo, i) => renderRepoCard(repo, i)).join('');
    const count = repos.length;

    return `
      <div class="year-section" id="year-${year}">
        <div class="year-header">
          <div class="year-dot" aria-hidden="true"></div>
          <h2 class="year-label">${escapeHtml(year)}</h2>
          <span class="year-repo-count">${count} repo${count !== 1 ? 's' : ''}</span>
        </div>
        <div class="year-cards">${cards}</div>
      </div>`;
  }).join('');
}

function renderRepoCard(repo, index) {
  const delay     = (index * 0.05).toFixed(2);
  const name      = escapeHtml(repo.name);
  const url       = escapeHtml(repo.html_url);
  const desc      = repo.description ? escapeHtml(repo.description) : 'No description provided.';
  const noDesc    = repo.description ? '' : ' no-desc';
  const date      = escapeHtml(formatDate(repo.created_at));
  const langColor = repo.language ? (LANGUAGE_COLORS[repo.language] || '#8b949e') : null;

  const langPill  = langColor
    ? `<span class="language-pill">
         <span class="lang-dot" style="background:${escapeHtml(langColor)}" aria-hidden="true"></span>
         ${escapeHtml(repo.language)}
       </span>`
    : '';

  const forkBadge = repo.fork ? '<span class="fork-badge">Fork</span>' : '';

  const stars = repo.stargazers_count > 0
    ? `<span class="stars" title="${repo.stargazers_count} stars">
         <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
           <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
         </svg>
         ${formatCount(repo.stargazers_count)}
       </span>`
    : '';

  return `
    <article class="repo-card" style="animation-delay:${delay}s">
      <div class="card-top">
        <a class="repo-name"
           href="${url}"
           target="_blank"
           rel="noopener noreferrer">${name}</a>
        <div class="card-badges">
          ${forkBadge}
          ${langPill}
          <span class="date-badge">${date}</span>
        </div>
      </div>
      <p class="repo-description${noDesc}">${desc}</p>
      <div class="card-footer">${stars}</div>
    </article>`;
}


// ============================================================
// Loading state
// ============================================================
function setLoading(on) {
  loadingEl.classList.toggle('hidden', !on);
  generateBtn.disabled = on;
  if (on) {
    resultsEl.classList.add('hidden');
    inputError.textContent = '';
  }
}


// ============================================================
// Main: generate timeline
// ============================================================
async function generateTimeline() {
  const username = input.value.trim();
  inputError.textContent = '';

  const validationErr = validateUsername(username);
  if (validationErr) {
    inputError.textContent = validationErr;
    input.focus();
    return;
  }

  setLoading(true);

  try {
    const [user, repos] = await Promise.all([
      fetchUser(username),
      fetchRepos(username),
    ]);

    const byYear = groupByYear(repos);

    renderUserProfile(user);
    renderYearSummary(byYear);
    renderTimeline(byYear);

    resultsEl.classList.remove('hidden');
    resultsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });

  } catch (err) {
    if (err.status === 404 || err.message === 'NOT_FOUND') {
      inputError.textContent = `No GitHub user found for "${escapeHtml(username)}".`;
    } else if (err.status === 403 || err.message === 'RATE_LIMIT') {
      inputError.textContent = 'GitHub API rate limit reached. Wait a moment and try again.';
    } else {
      inputError.textContent = 'Something went wrong. Check your connection and try again.';
      console.error('[GitHub Timeline]', err);
    }
  } finally {
    setLoading(false);
  }
}


// ============================================================
// Event listeners
// ============================================================
generateBtn.addEventListener('click', generateTimeline);

input.addEventListener('keydown', e => {
  if (e.key === 'Enter') generateTimeline();
});

input.addEventListener('input', () => {
  if (inputError.textContent) inputError.textContent = '';
});


// ============================================================
// Init
// ============================================================
initTheme();
input.focus();
