import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { type: String, enum: ['citizen', 'admin', 'coordinator'], default: 'citizen', index: true },
  profileImage: String,
  accountStatus: { type: String, enum: ['active', 'suspended'], default: 'active' },
  passwordChangedAt: Date,
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: { type: Date, select: false }
}, { timestamps: true });
export default mongoose.model('User', schema);
