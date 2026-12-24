import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 8) throw new Error('Set ADMIN_EMAIL and an 8+ character ADMIN_PASSWORD');
await connectDB();
const email = ADMIN_EMAIL.toLowerCase();
if (await User.exists({ email })) console.log('Account already exists; nothing changed.');
else {
  await User.create({ name: ADMIN_NAME, email, phone: ADMIN_PHONE, role: 'admin', password: await bcrypt.hash(ADMIN_PASSWORD, 12) });
  console.log('Admin created.');
}
await mongoose.disconnect();
