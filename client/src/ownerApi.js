// Helpers for the owner side: save the login token and call protected APIs.

const TOKEN_KEY = 'ownerToken';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY);
}

// Send email + password. On success the server gives a JWT, we save it in the browser.
export async function login(email, password) {
  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Login failed');
  localStorage.setItem(TOKEN_KEY, data.token);
}

// Call a dashboard API with the token in the "Authorization" header.
// If the token is wrong or expired (401), we log out so the page can go back to /login.
export async function ownerFetch(path, options = {}) {
  const res = await fetch('/api/owner' + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${getToken()}`,
    },
  });

  if (res.status === 401) {
    logout();
    throw new Error('LOGGED_OUT');
  }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}
