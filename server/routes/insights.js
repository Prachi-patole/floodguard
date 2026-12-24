import { Router } from 'express';
import Incident from '../models/Incident.js';
import { CommunityVerification, Setting, AuditLog, logAudit } from '../models/index.js';
import { SEVERITIES } from '../models/constants.js';
import { protect, authorize } from '../middleware/auth.js';
import { upload, saveImages, removeImage, MAX_PHOTOS } from '../utils/gridfs.js';
import { suggest } from '../utils/priority.js';

const r = Router();
const fail = (status, message) => Object.assign(new Error(message), { status });
const staff = [protect, authorize('admin', 'coordinator')];
const admin = [protect, authorize('admin')];

r.get('/manage/alerts', staff, async (req, res) => {
  const filter = { status: { $nin: ['Resolved', 'Rejected'] } };
  if (req.user.role === 'coordinator') filter.assignedTo = req.user._id;
  const hours = (await Setting.findOne({ key: 'response' }))?.hours || 24;
  const list = await Incident.find(filter).lean();
  const counts = await CommunityVerification.aggregate([
    { $match: { incidentId: { $in: list.map(i => i._id) }, reviewStatus: { $ne: 'rejected' } } },
    { $group: { _id: '$incidentId', n: { $sum: 1 } } }]);
  const byId = new Map(counts.map(c => [String(c._id), c.n]));
  const items = list.map(i => {
    const s = suggest(i, byId.get(String(i._id)) || 0);
    return { _id: i._id, title: i.title, location: i.location, status: i.status, override: i.priority,
      ...s, priority: i.priority || s.level, overdue: s.hours > hours };
  }).sort((a, b) => b.score - a.score);
  res.json({ hours, items });
});

r.put('/admin/settings', admin, async (req, res) => {
  const hours = Number(req.body?.hours);
  if (!(hours >= 1 && hours <= 720)) throw fail(400, 'Enter 1 to 720 hours.');
  await Setting.updateOne({ key: 'response' }, { hours }, { upsert: true });
  await logAudit(req, 'Response time changed', undefined, { hours });
  res.json({ hours });
});

r.put('/admin/incidents/:id/priority', admin, async (req, res) => {
  const priority = req.body?.priority || undefined;
  if (priority && !SEVERITIES.includes(priority)) throw fail(400, 'Invalid priority.');
  const doc = await Incident.findById(req.params.id);
  if (!doc) throw fail(404, 'Incident not found.');
  const from = doc.priority || 'Suggested';
  doc.priority = priority;
  await doc.save();
  await logAudit(req, 'Priority override', doc._id, { from, to: priority || 'Suggested' });
  res.json({ priority });
});

r.post('/manage/incidents/:id/resolution', staff, upload.array('images', MAX_PHOTOS), async (req, res) => {
  const doc = await Incident.findById(req.params.id);
  if (!doc || (req.user.role !== 'admin' && !doc.assignedTo?.equals(req.user._id))) throw fail(404, 'Incident not found.');
  if (!['In Progress', 'Resolved'].includes(doc.status)) throw fail(400, 'Set the status to In Progress first.');
  if (!req.files?.length || doc.resolutionImages.length + req.files.length > MAX_PHOTOS) throw fail(400, `Add 1 to ${MAX_PHOTOS} photos in total.`);
  const saved = await saveImages(req.files);
  try { doc.resolutionImages.push(...saved); await doc.save(); }
  catch (e) { await Promise.allSettled(saved.map(s => removeImage(s.fileId))); throw e; }
  await logAudit(req, 'Resolution photos added', doc._id, { count: saved.length });
  res.status(201).json(doc.resolutionImages);
});

r.get('/admin/audit', admin, async (req, res) => res.json(await AuditLog.find().sort('-createdAt').limit(200)
  .populate('userId', 'name role').populate('incidentId', 'incidentId')));
export default r;
