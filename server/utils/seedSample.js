import 'dotenv/config';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Incident from '../models/Incident.js';

if (process.env.NODE_ENV === 'production') throw new Error('Demo data is for development only.');
await connectDB();

async function account(role, name, email, phone, password) {
  const data = { role, name, phone, accountStatus: 'active', password: await bcrypt.hash(password, 12) };
  return User.findOneAndUpdate({ email }, data, { upsert: true, new: true });
}

await account('admin', 'Demo Admin', 'admin@demo.com', '9000000001', 'Admin@123');
const citizen = await account('citizen', 'Demo Citizen', 'citizen@demo.com', '9000000002', 'Citizen@123');
const coordinator = await account('coordinator', 'Demo Coordinator', 'coordinator@demo.com', '9000000003', 'Coord@123');

const samples = [
  ['FG-SAMPLE01', 'Water on road near station', 'Road Waterlogging', 'Kurla', 72.8794, 19.0653, 'High', 'Submitted'],
  ['FG-SAMPLE02', 'Drain overflowing', 'Overflowing Drain', 'Sion', 72.8619, 19.0390, 'Medium', 'Verified'],
  ['FG-SAMPLE03', 'Water entering homes', 'Residential Area Flooding', 'Chembur', 72.9005, 19.0522, 'Critical', 'In Progress'],
  ['FG-SAMPLE04', 'Blocked drain cleared', 'Blocked Drainage', 'Dadar', 72.8434, 19.0178, 'Low', 'Resolved']
];

for (const [incidentId, title, category, location, lng, lat, severity, status] of samples) {
  await Incident.findOneAndUpdate({ incidentId }, {
    title: `[SAMPLE] ${title}`, category, location, severity, status,
    description: 'Demo data for testing. Not a real citizen report.',
    coordinates: { type: 'Point', coordinates: [lng, lat] },
    occurredAt: new Date(), reportedBy: citizen._id,
    ...(['In Progress', 'Resolved'].includes(status) && { assignedTo: coordinator._id })
  }, { upsert: true, runValidators: true });
}

console.log('Sample accounts and 4 sample incidents are ready.');
await mongoose.disconnect();
