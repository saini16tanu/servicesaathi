// Owner login with JWT (JSON Web Token).
//
// How it works:
// 1. Owner sends email + password to POST /api/login.
// 2. If they match OWNER_EMAIL and OWNER_PASSWORD in .env, the server creates a JWT:
//    a signed text that says "this person is the owner", valid for 8 hours.
//    It is signed with JWT_SECRET, so nobody can make a fake one without knowing the secret.
// 3. The browser saves the token and sends it with every dashboard request in the header:
//    Authorization: Bearer <token>
// 4. requireOwner() checks the token before any dashboard API runs.

import jwt from 'jsonwebtoken';

const TOKEN_VALID_FOR = '8h';

export function login(req, res) {
  const { email, password } = req.body || {};
  const ownerEmail = process.env.OWNER_EMAIL;
  const ownerPassword = process.env.OWNER_PASSWORD;

  if (!ownerEmail || !ownerPassword) {
    return res.status(500).json({ error: 'Owner account is not set up. Fill OWNER_EMAIL and OWNER_PASSWORD in server/.env' });
  }

  // Email is not case-sensitive, password is.
  const emailOk = String(email || '').trim().toLowerCase() === ownerEmail.trim().toLowerCase();
  const passwordOk = password === ownerPassword;
  if (!emailOk || !passwordOk) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }

  const token = jwt.sign({ role: 'owner', email: ownerEmail }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_VALID_FOR,
  });
  res.json({ token });
}

// Middleware: runs before every dashboard API. Stops the request if the token is missing or wrong.
export function requireOwner(req, res, next) {
  const header = req.headers.authorization || ''; // "Bearer <token>"
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please login first' });

  try {
    // verify() checks the signature and the expiry time.
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (payload.role !== 'owner') throw new Error('Not owner');
    req.owner = payload;
    next(); // token is fine, go to the real API
  } catch {
    res.status(401).json({ error: 'Session expired, please login again' });
  }
}
