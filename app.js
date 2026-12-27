require('dotenv').config();

const path = require('path');
const express = require('express');
const app = express();
const expressLayout = require('express-ejs-layouts');
const session = require('express-session');
const { MongoStore } = require('connect-mongo');
const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const connectDB = require('./server/config/db');

const PORT = process.env.PORT || 3000;
const isProduction = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

// Required behind Vercel's HTTPS proxy for secure cookies & OAuth callback URLs
app.set('trust proxy', 1);

// Parse body
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Static files (Vercel CDN also serves public/ directly in production)
app.use(express.static(path.join(__dirname, 'public')));

// Templating Engine
app.use(expressLayout);
app.set('views', path.join(__dirname, 'views'));
app.set('layout', './layouts/main');
app.set('view engine', 'ejs');

// Session handling (MongoStore persists sessions across serverless instances)
const sessionOptions = {
  secret: process.env.SESSION_SECRET || 'dev-session-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProduction,
    maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
  }
};

if (process.env.MONGODB_URI) {
  sessionOptions.store = MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    collectionName: 'sessions'
  });
}

app.use(session(sessionOptions));
app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user, done) => {
  done(null, user);
});
passport.deserializeUser((user, done) => {
  done(null, user);
});

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(new GoogleStrategy({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL || '/auth/google/callback',
      proxy: true
    },
    (accessToken, refreshToken, profile, done) => {
      return done(null, profile);
    }
  ));
}

// Ensure MongoDB connection is ready on serverless cold starts
async function ensureDB(req, res, next) {
  try {
    await connectDB();
    return next();
  } catch (err) {
    console.error('Database connection failed:', err.message);
    return res.status(500).send('Database connection error');
  }
}

// Routes
app.use('/', (req, res, next) => (req.path === '/payment-success' ? next() : ensureDB(req, res, next)), require('./server/routes/main'));
app.use('/items', ensureDB, require('./server/routes/items'));
app.use('/all', ensureDB, require('./server/routes/allProducts'));
app.use('/cart', require('./server/routes/cart'));
app.use('/create-order', require('./server/routes/payment'));
app.use('/login', require('./server/routes/login'));
app.use('/auth', require('./server/routes/auth'));
app.use('/dashboard', require('./server/routes/dashboard'));

// Only bind a port when run directly (local dev / self-hosting)
if (require.main === module) {
  connectDB().catch((err) => {
    console.error('Initial database connection failed:', err.message);
  });
  app.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

module.exports = app;
