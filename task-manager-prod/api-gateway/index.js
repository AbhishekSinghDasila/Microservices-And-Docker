const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const morgan = require('morgan');
const jwt = require('jsonwebtoken');

const app = express();
const PORT = process.env.PORT || 8080;
const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret';

const USER_URL         = process.env.USER_SERVICE_URL         || 'http://localhost:3001';
const TASK_URL         = process.env.TASK_SERVICE_URL         || 'http://localhost:3002';
const NOTIFICATION_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3003';

// ─── CORS ────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.ALLOWED_ORIGIN || '*',
  credentials: true,
}));

// ─── Logging ─────────────────────────────────────────────────────
app.use(morgan('combined'));

// ─── Rate Limiting ───────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many auth attempts, please try again later.' },
});

app.use(globalLimiter);

// ─── Health Check ────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'api-gateway', uptime: process.uptime() });
});

// ─── Auth Middleware (attaches user to downstream headers) ────────
function attachUser(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (token) {
    try {
      const user = jwt.verify(token, JWT_SECRET);
      // Forward user info as headers to downstream services
      req.headers['x-user-id'] = user.id;
      req.headers['x-user-email'] = user.email;
    } catch {
      // Token invalid — don't fail here; let the service decide
    }
  }
  next();
}

// ─── Proxy Helper ────────────────────────────────────────────────
function proxy(target, pathRewrite = {}) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    pathRewrite,
    on: {
      error: (err, req, res) => {
        console.error('[gateway] Proxy error:', err.message);
        if (!res.headersSent) {
          res.status(502).json({ error: 'Service temporarily unavailable' });
        }
      },
    },
  });
}

// ─── Routes ──────────────────────────────────────────────────────

// Auth routes (rate-limited)
app.use('/api/users/register', authLimiter, proxy(USER_URL, { '^/api': '' }));
app.use('/api/users/login',    authLimiter, proxy(USER_URL, { '^/api': '' }));
// Protected routes
app.use('/api/users',         attachUser, proxy(USER_URL,         { '^/api': '' }));
app.use('/api/tasks',         attachUser, proxy(TASK_URL,         { '^/api': '' }));
app.use('/api/notifications', attachUser, proxy(NOTIFICATION_URL, { '^/api': '' }));

// Catch-all
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ─── Start ───────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[api-gateway] Listening on port ${PORT}`);
  console.log(`  → User Service:         ${USER_URL}`);
  console.log(`  → Task Service:         ${TASK_URL}`);
  console.log(`  → Notification Service: ${NOTIFICATION_URL}`);
});
