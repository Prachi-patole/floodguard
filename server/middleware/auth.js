import jwt from 'jsonwebtoken';
import User from '../models/User.js';

export async function protect(req, res, next) {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'Please log in.' });
  let payload;
  try { payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] }); }
  catch { return res.status(401).json({ message: 'Session invalid or expired.' }); }
  const user = await User.findById(payload.sub);
  const stale = user?.passwordChangedAt && payload.iat < Math.floor(user.passwordChangedAt / 1000);
  if (!user || stale) return res.status(401).json({ message: 'Please log in again.' });
  if (user.accountStatus !== 'active') return res.status(403).json({ message: 'Account suspended.' });
  req.user = user;
  next();
}

export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Access denied.' });
