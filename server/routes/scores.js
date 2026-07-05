const express = require('express');
const requireAuth = require('../middleware/requireAuth');
const { updateHighScoreIfHigher } = require('../db');

const router = express.Router();

function serializeUser(user) {
  return {
    id: user.id,
    username: user.username,
    highScore: user.high_score,
  };
}

// Generous sanity bound, not exact game-rule validation: catches obviously bogus/garbage
// submissions without hardcoding the game's specific point values into the server.
const MIN_SCORE = -1000;
const MAX_SCORE = 1000;

router.post('/', requireAuth, (req, res) => {
  const { score } = req.body || {};

  if (!Number.isInteger(score) || score < MIN_SCORE || score > MAX_SCORE) {
    return res.status(400).json({ error: 'score must be an integer between -1000 and 1000' });
  }

  const user = updateHighScoreIfHigher(req.session.userId, score);
  res.json({ user: serializeUser(user) });
});

module.exports = router;
