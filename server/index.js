const path = require('path');
const express = require('express');
const cookieSession = require('cookie-session');
const authRouter = require('./routes/auth');
const scoresRouter = require('./routes/scores');

const app = express();

app.use(express.json());
app.use(
  cookieSession({
    name: 'session',
    keys: [process.env.SESSION_SECRET || 'dev-only-secret-change-me'],
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    sameSite: 'lax',
  })
);

app.use('/api/auth', authRouter);
app.use('/api/scores', scoresRouter);

const buildDir = path.join(__dirname, '..', 'build');
app.use(express.static(buildDir));
app.get('/{*splat}', (req, res, next) => {
  if (req.path.startsWith('/api')) return next();
  res.sendFile(path.join(buildDir, 'index.html'), (err) => {
    if (err) next(err);
  });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
