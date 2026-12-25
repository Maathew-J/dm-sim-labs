import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { db } from '../db/database.js';
import { sanitizeUser } from '../utils/helpers.js';

export function signToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub);
    if (!userRow) {
      return res.status(401).json({ error: 'Account no longer exists.' });
    }
    if (userRow.status === 'Suspended') {
      return res.status(403).json({ error: 'This account has been suspended.' });
    }
    req.user = sanitizeUser(userRow);
    // Use active token role when demo role switching is enabled
    if (config.allowRoleSwitch && payload.role) {
      req.user.role = payload.role;
    }
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

export function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }
    return next();
  };
}

export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      return res.status(400).json({
        error: firstIssue?.message || 'Invalid request payload.',
        issues: parsed.error.issues,
      });
    }
    req.validated = parsed.data;
    return next();
  };
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  console.error(`[ERROR] ${req.method} ${req.originalUrl}:`, err.message);
  return res.status(status).json({
    error: status >= 500 ? 'Internal server error.' : err.message,
  });
}
