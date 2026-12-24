import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

if (process.env.NODE_ENV === 'production') throw new Error('Demo data is for local testing only.');

const accounts = [
  ['admin', 'Priya Sharma', 'admin@demo.com', '9812045731', '482913'],
  ['coordinator', 'Rahul Patil', 'rahul@demo.com', '9823561408', '735164'],
  ['coordinator', 'Sneha Joshi', 'sneha@demo.com', '9834710265', '264859'],
  ['citizen', 'Amit Verma', 'amit@demo.com', '9845128096', '918372'],
  ['citizen', 'Neha Shaikh', 'neha@demo.com', '9856904317', '563047'],
  ['citizen', 'Karan Mehta', 'karan@demo.com', '9867235540', '871526']
];

await connectDB();
for (const [role, name, email, phone, password] of accounts) {
  await User.updateOne(
    { email },
    { role, name, phone, accountStatus: 'active', password: await bcrypt.hash(password, 12) },
    { upsert: true }
  );
  console.log(`${role.padEnd(12)} ${email}  ${password}`);
}
await mongoose.disconnect();
