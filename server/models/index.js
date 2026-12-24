import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name, required = true) => ({ type: Schema.Types.ObjectId, ref: name, required });
const created = { timestamps: { createdAt: true, updatedAt: false } };

const notification = new Schema({
  userId: ref('User'), title: { type: String, required: true },
  message: { type: String, required: true }, type: { type: String, required: true },
  isRead: { type: Boolean, default: false }
}, created);
notification.index({ userId: 1, isRead: 1, createdAt: -1 });

const history = new Schema({
  incidentId: { ...ref('Incident'), index: true },
  previousStatus: String, newStatus: { type: String, required: true },
  updatedBy: ref('User'), remarks: String
}, created);

const verification = new Schema({
  incidentId: ref('Incident'), userId: ref('User'),
  verificationType: { type: String, enum: ['still_present', 'supporting_info'], required: true },
  remarks: { type: String, maxlength: 500 },
  images: [String],
  reviewStatus: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' }
}, created);
verification.index({ incidentId: 1, userId: 1 }, { unique: true });

const announcement = new Schema({
  title: { type: String, required: true }, description: { type: String, required: true },
  createdBy: ref('User'), publishedAt: Date,
  status: { type: String, enum: ['draft', 'published'], default: 'draft' }
}, { timestamps: true });

export const Notification = model('Notification', notification);
export const StatusHistory = model('StatusHistory', history);
export const CommunityVerification = model('CommunityVerification', verification);
export const Announcement = model('Announcement', announcement);

const setting = new Schema({ key: { type: String, unique: true }, hours: { type: Number, min: 1, max: 720 } });
const audit = new Schema({
  userId: ref('User'), action: { type: String, required: true },
  incidentId: ref('Incident', false), changes: Schema.Types.Mixed
}, created);
audit.index({ createdAt: -1 });
export const Setting = model('Setting', setting);
export const AuditLog = model('AuditLog', audit);
export const logAudit = (req, action, incidentId, changes) =>
  AuditLog.create({ userId: req.user._id, action, incidentId, changes });

const draft = new Schema({ userId: { ...ref('User'), index: true }, data: Schema.Types.Mixed }, { timestamps: true });
export const Draft = model('Draft', draft);
