import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const str = v => (typeof v === 'string' ? v.trim() : '');
const sha = v => crypto.createHash('sha256').update(v).digest('hex');
const fail = (res, message, code = 400) => res.status(code).json({ message });
const validPassword = p => typeof p === 'string' && p.length >= 8 && Buffer.byteLength(p) <= 72;
const publicUser = u => ({ id: u._id, name: u.name, email: u.email, phone: u.phone, role: u.role });
const sign = u => jwt.sign({ sub: u.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });

export async function register(req, res) {
  const b = req.body || {};
  const name = str(b.name), email = str(b.email).toLowerCase(), phone = str(b.phone);
  if (name.length < 2) return fail(res, 'Enter your full name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail(res, 'Enter a valid email.');
  if (!/^[6-9]\d{9}$/.test(phone)) return fail(res, 'Enter a 10-digit mobile number.');
  if (!validPassword(b.password)) return fail(res, 'Password must be 8 to 72 characters.');
  if (b.password !== b.confirmPassword) return fail(res, 'Passwords do not match.');
  if (await User.exists({ email })) return fail(res, 'Email already registered.', 409);
  // role is never read from the request
  const user = await User.create({ name, email, phone, password: await bcrypt.hash(b.password, 12) });
  res.status(201).json({ token: sign(user), user: publicUser(user) });
}

export async function login(req, res) {
  const email = str(req.body?.email).toLowerCase(), password = req.body?.password;
  if (!email || typeof password !== 'string') return fail(res, 'Email and password are required.');
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) return fail(res, 'Invalid email or password.', 401);
  if (user.accountStatus !== 'active') return fail(res, 'Account suspended.', 403);
  res.json({ token: sign(user), user: publicUser(user) });
}

export const me = (req, res) => res.json({ user: publicUser(req.user) });

export async function forgotPassword(req, res) {
  const user = await User.findOne({ email: str(req.body?.email).toLowerCase() });
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    user.resetTokenHash = sha(token);
    user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();
    // No email service yet: the link is printed in development only
    if (process.env.NODE_ENV === 'development')
      console.log(`Reset link: ${process.env.CLIENT_URL}/reset-password?token=${token}`);
  }
  res.json({ message: 'If that account exists, a reset link has been generated.' });
}

export async function resetPassword(req, res) {
  const token = str(req.body?.token), password = req.body?.password;
  if (!token || !validPassword(password)) return fail(res, 'Valid token and 8 to 72 character password required.');
  const user = await User.findOne({ resetTokenHash: sha(token), resetTokenExpires: { $gt: new Date() } });
  if (!user) return fail(res, 'Reset link is invalid or expired.');
  user.password = await bcrypt.hash(password, 12);
  user.passwordChangedAt = new Date();
  user.resetTokenHash = user.resetTokenExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. Please log in.' });
}
