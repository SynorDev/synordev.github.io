import fallbackData from './news.json';
import { getAuthToken } from '../utils/authManager.js';

const LOCAL_NEWS_KEY = 'synor_custom_news';

function getNewsApiUrl() {
  const base = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (base) return `${base}/api/news`;
  return (import.meta.env.VITE_NEWS_API_URL || '').trim();
}

function loadLocalOverride() {
  try {
    const raw = localStorage.getItem(LOCAL_NEWS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (e) {}
  return null;
}

let cachedArticles = loadLocalOverride() || (Array.isArray(fallbackData.articles) ? [...fallbackData.articles] : []);

function persistLocalArticles(articles) {
  cachedArticles = articles;
  try {
    localStorage.setItem(LOCAL_NEWS_KEY, JSON.stringify(articles));
  } catch (e) {}
  window.dispatchEvent(new CustomEvent('synor:newschanged', { detail: { articles } }));
}

/**
 * Fetches news from the configured Home Server API (`VITE_API_BASE_URL/api/news`)
 * and falls back gracefully to local overrides or `news.json` if unset or unreachable.
 */
export async function loadNews() {
  const apiUrl = getNewsApiUrl();
  if (!apiUrl) {
    return cachedArticles;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(apiUrl, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    const payload = await response.json();
    const remoteList = Array.isArray(payload) ? payload : payload?.articles;
    if (Array.isArray(remoteList) && remoteList.length > 0) {
      cachedArticles = remoteList;
    }
  } catch (err) {
    console.warn('[SynorCloud] Using local news fallback:', err.message);
  }

  return cachedArticles;
}

export function getNewsList() {
  return cachedArticles;
}

export function getNewsArticle(id, lang = 'es') {
  const item = cachedArticles.find((article) => article.id === id);
  if (!item) return null;

  const localized = item[lang] || item.es || item.en;
  if (!localized) return null;

  return {
    id: item.id,
    product: item.product || 'SynorCloud',
    image: item.image,
    fallback: item.fallback,
    cat: localized.cat,
    date: localized.readTime ? `${localized.date} · ${localized.readTime}` : localized.date,
    title: localized.title,
    paragraphs: localized.paragraphs || [],
  };
}

export async function saveNewsArticle(article) {
  const apiUrl = getNewsApiUrl();
  const token = getAuthToken();

  if (apiUrl && token) {
    try {
      const res = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(article),
      });
      if (res.ok) {
        await loadNews();
        window.dispatchEvent(new CustomEvent('synor:newschanged', { detail: { articles: cachedArticles } }));
        return article;
      }
    } catch (err) {
      console.warn('[SynorCloud] Remote save failed, saving locally:', err.message);
    }
  }

  const list = [...cachedArticles];
  const idx = list.findIndex((item) => item.id === article.id);
  if (idx >= 0) {
    list[idx] = article;
  } else {
    list.unshift(article);
  }
  persistLocalArticles(list);
  return article;
}

export async function deleteNewsArticle(id) {
  const apiUrl = getNewsApiUrl();
  const token = getAuthToken();

  if (apiUrl && token) {
    try {
      const res = await fetch(`${apiUrl}/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        await loadNews();
        window.dispatchEvent(new CustomEvent('synor:newschanged', { detail: { articles: cachedArticles } }));
        return;
      }
    } catch (err) {
      console.warn('[SynorCloud] Remote delete failed, deleting locally:', err.message);
    }
  }

  const filtered = cachedArticles.filter((item) => item.id !== id);
  persistLocalArticles(filtered);
}

export function exportNewsJson() {
  const blob = new Blob([JSON.stringify({ articles: cachedArticles }, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'news.json';
  a.click();
  URL.revokeObjectURL(url);
}
