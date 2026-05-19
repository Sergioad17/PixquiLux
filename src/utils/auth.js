export const AUTH_KEY = 'pixquilux_session';
export const SESSION_EMAIL_KEY = 'pixquilux_session_email';

export function isAuthenticated() {
  return localStorage.getItem(AUTH_KEY) === 'active';
}

export function login(email) {
  localStorage.setItem(AUTH_KEY, 'active');
  if (email) localStorage.setItem(SESSION_EMAIL_KEY, String(email).trim().toLowerCase());
}

export function logout() {
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(SESSION_EMAIL_KEY);
}

export function getSessionEmail() {
  return localStorage.getItem(SESSION_EMAIL_KEY) || '';
}
