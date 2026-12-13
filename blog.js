/**
 * Ethan Wu — Blog & Reader Loader
 * Pure client-side Markdown rendering using marked.js with embedded fallback.
 */

const FALLBACK_POSTS = [
  {
    slug: 'catch-22-style-and-substance',
    file: 'posts/catch-22-style-and-substance.md',
    title: 'The Architecture of Absurdity in Catch-22',
    readTime: '4 min read',
    excerpt: 'A potential temptation when analyzing writing is to treat style and substance separately. But Catch-22’s technical execution is not a series of arbitrary cyclical story lines—it is precisely engineered to describe a terrifying philosophy: that modern bureaucracy is a self-preserving, fake reality that distorts logic to ensure its immortality.'
  },
  {
    slug: 'traffic-data-to-traits-mojo',
    file: 'posts/traffic-data-to-traits-mojo.md',
    title: 'From Traffic Data to Traits: How a Slow Clustering Job Led Me to Mojo',
    readTime: '7 min read',
    crossPostNotice: 'Cross-posted from MIT',
    crossPostUrl: 'https://jclinic.mit.edu/from-traffic-data-to-traits-how-a-slow-clustering-job-led-me-to-mojo/',
    excerpt: 'There’s a lot of beauty in software optimizations. It’s like building a mechanical Swiss watch; you strip away the abstractions until you can watch the logic work on the physical machine. Often, the most unassuming changes can squeeze unbelievable amounts of performance.'
  }
];

let postsData = FALLBACK_POSTS;
let hasNavigated = false;

function scrollBehavior() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ? 'auto'
    : 'smooth';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function parseFrontmatter(rawText) {
  const meta = {};
  let content = rawText;
  if (rawText.startsWith('---')) {
    const end = rawText.indexOf('\n---', 3);
    if (end !== -1) {
      const rawMeta = rawText.slice(3, end).trim();
      content = rawText.slice(end + 4).trim();
      rawMeta.split('\n').forEach(line => {
        const colonIdx = line.indexOf(':');
        if (colonIdx !== -1) {
          const key = line.slice(0, colonIdx).trim();
          let val = line.slice(colonIdx + 1).trim();
          if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
            val = val.slice(1, -1);
          }
          meta[key] = val;
        }
      });
    }
  }
  return { meta, content };
}

async function fetchMarkdown(post) {
  let rawMarkdown = '';
  try {
    const res = await fetch(post.file);
    if (res.ok) {
      rawMarkdown = await res.text();
    }
  } catch (e) {
    console.warn(`Could not fetch ${post.file}, using embedded fallback`, e);
  }

  if (!rawMarkdown) {
    const tpl = document.getElementById(`fallback-${post.slug}`);
    if (tpl) {
      rawMarkdown = tpl.textContent.trim();
    }
  }
  return rawMarkdown;
}

function wrapTables(container) {
  const tables = container.querySelectorAll('table');
  tables.forEach(table => {
    const wrapper = document.createElement('div');
    wrapper.className = 'table-scroll';
    wrapper.setAttribute('tabindex', '0');
    wrapper.setAttribute('role', 'region');
    wrapper.setAttribute('aria-label', 'Scrollable data table');
    table.parentNode.insertBefore(wrapper, table);
    wrapper.appendChild(table);
  });
}

function navigateToFeed() {
  hasNavigated = true;
  if (window.location.hash) {
    history.pushState(null, '', window.location.pathname + window.location.search);
  }
  render();
  window.scrollTo({ top: 0, behavior: scrollBehavior() });
}

function renderFeed(app) {
  const tabHome = document.getElementById('tab-home');
  if (tabHome) {
    tabHome.classList.add('active');
    tabHome.setAttribute('aria-current', 'page');
  }
  document.title = 'Writing | Ethan Wu';

  let feedHtml = '<h1 class="blog-section-heading">Writing</h1><div class="story-feed">';

  postsData.forEach(post => {
    const crossPostHeader = post.crossPostUrl
      ? `<div class="story-meta-top"><em>Cross-posted from <a href="${escapeHtml(post.crossPostUrl)}" target="_blank" rel="noopener">MIT</a></em></div>`
      : '';

    feedHtml += `
      <article class="story-card">
        ${crossPostHeader}
        <h2 class="story-title">
          <a href="#${escapeHtml(post.slug)}">${escapeHtml(post.title)}</a>
        </h2>
        <p class="story-excerpt">${escapeHtml(post.excerpt)}</p>
        <div class="story-footer">
          <span class="story-read-time">${escapeHtml(post.readTime || '')}</span>
          <a href="#${escapeHtml(post.slug)}" class="story-read-link">Read essay</a>
        </div>
      </article>
    `;
  });

  feedHtml += '</div>';
  app.innerHTML = feedHtml;

  if (hasNavigated) {
    app.focus({ preventScroll: true });
  }
}

async function renderReader(app, slug) {
  const tabHome = document.getElementById('tab-home');
  if (tabHome) {
    tabHome.classList.remove('active');
    tabHome.removeAttribute('aria-current');
  }

  const post = postsData.find(p => p.slug === slug);
  if (!post) {
    document.title = 'Post not found | Ethan Wu';
    app.innerHTML = `
      <div class="reader-not-found">
        <h1>Post not found</h1>
        <p>No essay matches “${escapeHtml(slug)}”.</p>
        <button type="button" class="reader-back-btn" id="reader-back-btn">All writing</button>
      </div>
    `;
    const backBtn = document.getElementById('reader-back-btn');
    if (backBtn) backBtn.addEventListener('click', navigateToFeed);
    if (hasNavigated) {
      app.focus({ preventScroll: true });
    }
    return;
  }

  const raw = await fetchMarkdown(post);
  const { meta, content } = parseFrontmatter(raw);

  const title = meta.title || post.title;
  const readTime = meta.readTime || post.readTime || '';
  const crossPostUrl = meta.crossPostUrl || post.crossPostUrl;

  document.title = `${title} | Ethan Wu`;

  const htmlBody = typeof marked !== 'undefined' ? marked.parse(content) : escapeHtml(content);

  const currentIndex = postsData.findIndex(p => p.slug === post.slug);
  const nextPost = postsData[(currentIndex + 1) % postsData.length];

  app.innerHTML = `
    <article class="reader-article">
      <div class="reader-back-bar">
        <button type="button" class="reader-back-btn" id="reader-back-btn">All writing</button>
      </div>

      <header class="reader-article-header">
        <h1 class="reader-title">${escapeHtml(title)}</h1>
        ${crossPostUrl
      ? `<div class="reader-crosspost-notice"><em>Cross-posted from <a href="${escapeHtml(crossPostUrl)}" target="_blank" rel="noopener">MIT</a></em></div>`
      : ''
    }
        <div class="reader-meta-row">
          <span>${escapeHtml(readTime)}</span>
        </div>
      </header>

      <div class="blog-prose">
        ${htmlBody}
      </div>

      <footer class="reader-footer">
        <button type="button" class="reader-back-btn" id="reader-footer-back-btn">All writing</button>
        ${nextPost && nextPost.slug !== post.slug
      ? `<a href="#${escapeHtml(nextPost.slug)}" class="story-read-link">Next: ${escapeHtml(nextPost.title)}</a>`
      : ''
    }
      </footer>
    </article>
  `;

  const prose = app.querySelector('.blog-prose');
  if (prose) wrapTables(prose);

  const backBtn = document.getElementById('reader-back-btn');
  const footerBackBtn = document.getElementById('reader-footer-back-btn');
  if (backBtn) backBtn.addEventListener('click', navigateToFeed);
  if (footerBackBtn) footerBackBtn.addEventListener('click', navigateToFeed);

  if (hasNavigated) {
    app.focus({ preventScroll: true });
  }
  window.scrollTo({ top: 0, behavior: scrollBehavior() });
}

async function render() {
  const app = document.getElementById('blog-app');
  if (!app) return;

  const hash = window.location.hash.replace('#', '').trim();
  if (hash && hash !== 'feed' && hash !== 'home') {
    await renderReader(app, hash);
  } else {
    renderFeed(app);
  }
}

async function initBlog() {
  try {
    const res = await fetch('posts/posts.json');
    if (res.ok) {
      postsData = await res.json();
    }
  } catch (e) {
    console.warn('Could not fetch posts.json, using fallback manifest', e);
  }

  const tabHome = document.getElementById('tab-home');
  if (tabHome) {
    tabHome.addEventListener('click', (e) => {
      e.preventDefault();
      navigateToFeed();
    });
  }

  window.addEventListener('hashchange', () => {
    hasNavigated = true;
    render();
  });
  window.addEventListener('popstate', () => {
    hasNavigated = true;
    render();
  });
  render();
}

document.addEventListener('DOMContentLoaded', initBlog);
