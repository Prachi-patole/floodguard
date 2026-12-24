import mongoose from 'mongoose';
import { CATEGORIES, SEVERITIES, STATUSES } from './constants.js';
const { ObjectId } = mongoose.Schema.Types;
const image = new mongoose.Schema({ fileId: mongoose.Schema.Types.ObjectId, url: String, filename: String, contentType: String }, { _id: false });
const schema = new mongoose.Schema({
  incidentId: { type: String, required: true, unique: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, enum: CATEGORIES },
  description: { type: String, required: true, maxlength: 2000 },
  additionalInfo: { type: String, maxlength: 1000 },
  location: { type: String, required: true, trim: true },
  coordinates: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: {
      type: [Number], required: true, // [longitude, latitude]
      validate: v => v.length === 2 && Math.abs(v[0]) <= 180 && Math.abs(v[1]) <= 90
    }
  },
  occurredAt: { type: Date, required: true },
  severity: { type: String, required: true, enum: SEVERITIES },
  priority: { type: String, enum: SEVERITIES },
  images: [image],
  resolutionImages: [image],
  reportedBy: { type: ObjectId, ref: 'User', required: true, index: true },
  assignedTo: { type: ObjectId, ref: 'User', index: true },
  status: { type: String, enum: STATUSES, default: 'Submitted', index: true },
  adminRemarks: String
}, { timestamps: true });
schema.index({ coordinates: '2dsphere' });
schema.index({ category: 1, createdAt: -1 });
export default mongoose.model('Incident', schema);
