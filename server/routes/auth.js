const express = require('express');
const bcrypt = require('bcryptjs');
const { getUserByUsername, getUserById, createUser } = require('../db');

const router = express.Router();

const USERNAME_RE = /^[a-zA-Z0-9_]{3,30}$/;
const MIN_PASSWORD_LENGTH = 6;
// Hashed once at startup so a login attempt for a nonexistent username still pays the
// bcrypt cost, keeping response time similar to a real user with a wrong password.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('not-a-real-password', 10);

function serializeUser(user) {
  return {
    id: user.id,
    username: user.username,
    highScore: user.high_score,
  };
}

router.post('/signup', (req, res) => {
  const { username, password } = req.body || {};

  if (typeof username !== 'string' || !USERNAME_RE.test(username)) {
    return res.status(400).json({
      error: 'Username must be 3-30 characters, letters/numbers/underscores only',
    });
  }
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({
      error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    });
  }

  if (getUserByUsername(username)) {
    return res.status(409).json({ error: 'Username already taken' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);
  let user;
  try {
    user = createUser(username, passwordHash);
  } catch (err) {
    // Two concurrent signups for the same username can both pass the check above;
    // the UNIQUE constraint is the real guard, so handle it as the same 409 case.
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Username already taken' });
    }
    throw err;
  }

  req.session.userId = user.id;
  req.session.username = user.username;

  res.status(201).json({ user: serializeUser(user) });
});

router.post('/login', (req, res) => {
  const { username, password } = req.body || {};
  const genericError = { error: 'Invalid username or password' };

  if (typeof username !== 'string' || typeof password !== 'string') {
    return res.status(401).json(genericError);
  }

  const user = getUserByUsername(username);
  const passwordMatches = bcrypt.compareSync(password, user ? user.password_hash : DUMMY_PASSWORD_HASH);
  if (!user || !passwordMatches) {
    return res.status(401).json(genericError);
  }

  req.session.userId = user.id;
  req.session.username = user.username;

  res.json({ user: serializeUser(user) });
});

router.post('/logout', (req, res) => {
  req.session = null;
  res.status(204).end();
});

router.get('/me', (req, res) => {
  if (!req.session || !req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  const user = getUserById(req.session.userId);
  if (!user) {
    req.session = null;
    return res.status(401).json({ error: 'Not authenticated' });
  }
  res.json({ user: serializeUser(user) });
});

module.exports = router;
