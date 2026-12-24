import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import tools from './tools.js';
import insights from './insights.js';
import images, { getImage } from './images.js';
import { upload, saveImages, removeImage } from '../utils/gridfs.js';
import Incident from '../models/Incident.js';
import User from '../models/User.js';
import { Notification, StatusHistory, CommunityVerification, Announcement, logAudit } from '../models/index.js';
import { STATUSES } from '../models/constants.js';
import { protect, authorize } from '../middleware/auth.js';

const r = Router();
const PUBLIC = 'incidentId title category description location coordinates severity status images occurredAt createdAt';
const fail = (status, message) => Object.assign(new Error(message), { status });
const str = v => (typeof v === 'string' ? v.trim() : '');
const notify = (userId, title, message) => Notification.create({ userId, title, message, type: 'incident' });

r.get('/incidents', async (req, res) => res.json(
  await Incident.find({ status: { $ne: 'Rejected' } }).select(PUBLIC).sort('-createdAt').limit(2000)));
r.get('/announcements', async (req, res) => res.json(
  await Announcement.find({ status: 'published' }).sort('-publishedAt').limit(5)));

r.get('/images/:fileId', getImage);

r.use(protect);

r.get('/incidents/similar', async (req, res) => {
  const { lat, lng, category } = req.query;
  res.json(await Incident.find({
    category: str(category), status: { $nin: ['Resolved', 'Rejected'] },
    createdAt: { $gt: new Date(Date.now() - 72 * 36e5) },
    coordinates: { $near: { $geometry: { type: 'Point', coordinates: [Number(lng), Number(lat)] }, $maxDistance: 200 } }
  }).select('title location').limit(3));
});
r.get('/incidents/my-reports', async (req, res) => res.json(
  await Incident.find({ reportedBy: req.user._id }).sort('-createdAt')));

r.post('/incidents', authorize('citizen'), upload.array('images', 4), async (req, res) => {
  const b = req.body || {};
  if (!str(b.latitude) || !str(b.longitude)) throw fail(400, 'Select a location on the map.');
  const doc = new Incident({
    incidentId: `FG-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    title: b.title, category: b.category, description: b.description, location: b.location,
    severity: b.severity, occurredAt: b.occurredAt, reportedBy: req.user._id,
    coordinates: { type: 'Point', coordinates: [Number(b.longitude), Number(b.latitude)] }
  });
  await doc.validate();
  doc.images = await saveImages(req.files);
  try { await doc.save(); }
  catch (err) { await Promise.allSettled(doc.images.map(i => removeImage(i.fileId))); throw err; }
  await StatusHistory.create({ incidentId: doc._id, newStatus: 'Submitted', updatedBy: req.user._id });
  await notify(req.user._id, 'Report submitted', `${doc.incidentId} was received.`);
  res.status(201).json(doc);
});

r.post('/incidents/:id/verify', async (req, res) => {
  const doc = await Incident.findById(req.params.id);
  if (!doc) throw fail(404, 'Not found.');
  if (doc.reportedBy.equals(req.user._id)) throw fail(400, 'You cannot confirm your own report.');
  await CommunityVerification.create({ incidentId: doc._id, userId: req.user._id, verificationType: 'still_present' });
  res.status(201).json({ count: await CommunityVerification.countDocuments({ incidentId: doc._id }) });
});

r.get('/users/profile', async (req, res) => {
  const { name, email, phone, role, createdAt } = req.user;
  res.json({ name, email, phone, role, createdAt });
});
r.put('/users/profile', async (req, res) => {
  const name = str(req.body?.name), phone = str(req.body?.phone);
  if (name.length < 2 || name.length > 80) throw fail(400, 'Enter a name of 2 to 80 characters.');
  if (!/^[6-9]\d{9}$/.test(phone)) throw fail(400, 'Enter a 10-digit mobile number.');
  Object.assign(req.user, { name, phone });
  await req.user.save();
  res.json({ message: 'Profile saved' });
});
r.get('/notifications', async (req, res) => res.json(
  await Notification.find({ userId: req.user._id }).sort('-createdAt').limit(30)));
r.put('/notifications/read-all', async (req, res) => {
  await Notification.updateMany({ userId: req.user._id }, { isRead: true });
  res.json({ message: 'Done' });
});

r.get('/manage/incidents', authorize('admin', 'coordinator'), async (req, res) => res.json(
  await Incident.find(req.user.role === 'admin' ? {} : { assignedTo: req.user._id }).sort('-createdAt')));

r.put('/manage/incidents/:id', authorize('admin', 'coordinator'), async (req, res) => {
  const { status, assignedTo, remarks } = req.body || {};
  const admin = req.user.role === 'admin';
  const doc = await Incident.findById(req.params.id);
  if (!doc || (!admin && !doc.assignedTo?.equals(req.user._id))) throw fail(404, 'Not found.');
  const previous = doc.status, previousAssignee = String(doc.assignedTo || '');
  if (status) {
    if (!(admin ? STATUSES : ['In Progress', 'Resolved']).includes(status)) throw fail(403, 'Status not allowed.');
    doc.status = status;
  }
  if (assignedTo && admin && String(doc.assignedTo) !== assignedTo) {
    if (!(await User.exists({ _id: assignedTo, role: 'coordinator' }))) throw fail(400, 'Invalid coordinator.');
    doc.assignedTo = assignedTo;
    await notify(assignedTo, 'New assignment', `You were assigned ${doc.incidentId}: ${doc.title} (${doc.location}).`);
  }
  await doc.save();
  if (previous !== doc.status || previousAssignee !== String(doc.assignedTo || ''))
    await logAudit(req, 'Incident updated', doc._id, { status: [previous, doc.status], assignedTo: [previousAssignee, String(doc.assignedTo || '')], remarks: str(remarks) });
  if (previous !== doc.status) {
    await StatusHistory.create({ incidentId: doc._id, previousStatus: previous, newStatus: doc.status, updatedBy: req.user._id, remarks: str(remarks) });
    await notify(doc.reportedBy, 'Status updated', `${doc.incidentId} is now ${doc.status}.`);
  }
  res.json(doc);
});

r.get('/admin/coordinators', authorize('admin'), async (req, res) => res.json(await User.find({ role: 'coordinator' }).select('name')));
r.post('/admin/coordinators', authorize('admin'), async (req, res) => {
  const { name, email, phone, password } = req.body || {};
  if (str(password).length < 8) throw fail(400, 'Password must be 8+ characters.');
  await User.create({ name, email, phone, role: 'coordinator', password: await bcrypt.hash(str(password), 12) });
  await logAudit(req, 'Coordinator created', undefined, { email });
  res.status(201).json({ message: 'Coordinator created' });
});
r.post('/admin/announcements', authorize('admin'), async (req, res) => {
  const item = await Announcement.create({
  title: str(req.body?.title), description: str(req.body?.description),
  createdBy: req.user._id, status: 'published', publishedAt: new Date()
  });
  await logAudit(req, 'Announcement published', undefined, { title: item.title });
  res.status(201).json(item);
});
r.use(tools);
r.use(insights);
r.use(images); // after /incidents/similar and /my-reports
export default r;
