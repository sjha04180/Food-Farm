const express = require('express');
const router = express.Router();
const passport = require('passport');

function ensureGoogleOAuthConfigured(req, res, next) {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(503).send('Google OAuth is not configured.');
  }
  return next();
}

// Trigger Google login
router.get(
  '/google',
  ensureGoogleOAuthConfigured,
  passport.authenticate('google', { scope: ['profile', 'email'] })
);

// Google callback URL
router.get(
  '/google/callback',
  ensureGoogleOAuthConfigured,
  passport.authenticate('google', { failureRedirect: '/login' }),
  (req, res) => {
    res.redirect('/auth/dashboard');
  }
);

// Logout
router.get('/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    if (req.session) {
      return req.session.destroy(() => {
        res.redirect('/');
      });
    }
    return res.redirect('/');
  });
});

function isLoggedIn(req, res, next) {
  if (req.isAuthenticated && req.isAuthenticated()) return next();
  return res.redirect('/login');
}

router.get('/dashboard', isLoggedIn, (req, res) => {
  res.render('dashboard', {
    user: req.user
  });
});

module.exports = router;