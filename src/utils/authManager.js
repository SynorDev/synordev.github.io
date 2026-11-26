const SESSION_KEY = 'synor_auth_session';
const TOKEN_KEY = 'synor_auth_token';
const USERS_KEY = 'synor_demo_users';

const DEFAULT_DEMO_USERS = [
  {
    id: 'usr-admin-1',
    name: 'Administrador SynorCloud',
    email: 'admin@synorcloud.co',
    password: 'SynorAdmin2026!',
    company: 'SynorCloud',
    role: 'admin',
  },
  {
    id: 'usr-client-1',
    name: 'Cliente Demo',
    email: 'cliente@empresa.co',
    password: 'Cliente2026!',
    company: 'Empresa Demo S.A.S.',
    role: 'client',
  },
];

function getApiBase() {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    localStorage.setItem(USERS_KEY, JSON.stringify(DEFAULT_DEMO_USERS));
  } catch (e) {}
  return [...DEFAULT_DEMO_USERS];
}

function saveUsers(users) {
  try {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch (e) {}
}

function persistSession(user, token = null) {
  try {
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
      if (token) localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch (e) {}
  window.dispatchEvent(new CustomEvent('synor:authchange', { detail: { user } }));
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || null;
  } catch (e) {
    return null;
  }
}

export function isAdmin() {
  return getCurrentUser()?.role === 'admin';
}

export async function login({ email, password }) {
  const apiBase = getApiBase();
  if (apiBase) {
    try {
      const res = await fetch(`${apiBase}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'invalid_credentials' };
      }
      persistSession(data.user, data.token);
      return { ok: true, user: data.user, remote: true };
    } catch (err) {
      console.warn('[SynorCloud Auth] Home Server unreachable, using local fallback:', err.message);
    }
  }

  // Fallback local
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const users = loadUsers();
  const match = users.find(
    (u) => u.email.toLowerCase() === normalizedEmail && u.password === password
  );

  if (!match) {
    return { ok: false, error: 'invalid_credentials' };
  }

  const sessionUser = {
    id: match.id,
    name: match.name,
    email: match.email,
    company: match.company || '',
    role: match.role,
  };
  persistSession(sessionUser);
  return { ok: true, user: sessionUser, remote: false };
}

export async function register({ name, email, password, company = '', phone = '' }) {
  const apiBase = getApiBase();
  if (apiBase) {
    try {
      const res = await fetch(`${apiBase}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, company, phone }),
      });
      const data = await res.json();
      if (!res.ok) {
        return { ok: false, error: data.error || 'register_failed' };
      }
      persistSession(data.user, data.token);
      return { ok: true, user: data.user, remote: true };
    } catch (err) {
      console.warn('[SynorCloud Auth] Home Server unreachable, using local fallback:', err.message);
    }
  }

  // Fallback local
  const normalizedEmail = String(email || '').trim().toLowerCase();
  const users = loadUsers();

  if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return { ok: false, error: 'email_exists' };
  }

  const newUser = {
    id: `usr-${Date.now()}`,
    name: String(name || '').trim(),
    email: normalizedEmail,
    password,
    company: String(company || '').trim(),
    phone: String(phone || '').trim(),
    role: 'client',
  };

  users.push(newUser);
  saveUsers(users);

  const sessionUser = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    company: newUser.company,
    phone: newUser.phone,
    role: newUser.role,
  };
  persistSession(sessionUser);
  return { ok: true, user: sessionUser, remote: false };
}

export function logout() {
  persistSession(null, null);
}
