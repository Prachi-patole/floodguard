import { Router } from 'express';
import mongoose from 'mongoose';
import Incident from '../models/Incident.js';
import { StatusHistory, logAudit } from '../models/index.js';
import { protect } from '../middleware/auth.js';
import { upload, saveImages, removeImage, bucket, MAX_PHOTOS } from '../utils/gridfs.js';

const fail = (status, message) => Object.assign(new Error(message), { status });

// Public, like the flood map: <img> tags cannot send a login token
export async function getImage(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.fileId)) throw fail(404, 'Image not found.');
  const _id = new mongoose.Types.ObjectId(req.params.fileId);
  const [file] = await bucket().find({ _id }).toArray();
  if (!file) throw fail(404, 'Image not found.');
  res.type(file.metadata.contentType).set('X-Content-Type-Options', 'nosniff');
  bucket().openDownloadStream(_id).on('error', next).pipe(res);
}

const router = Router();

async function load(req, res, next) {
  const doc = await Incident.findById(req.params.id);
  const me = req.user._id;
  const owner = doc?.reportedBy.equals(me), admin = req.user.role === 'admin';
  if (!doc || !(owner || admin || doc.assignedTo?.equals(me))) throw fail(404, 'Incident not found.');
  req.incident = doc;
  // Owners may change photos only before review starts; admins always
  req.canEdit = admin || (owner && doc.status === 'Submitted');
  next();
}
const editor = (req, res, next) => { if (!req.canEdit) throw fail(403, 'You cannot change these photos.'); next(); };

router.get('/incidents/:id', protect, load, async (req, res) => res.json({
  incident: req.incident, canEdit: req.canEdit,
  history: await StatusHistory.find({ incidentId: req.incident._id }).sort('createdAt').select('newStatus remarks createdAt')
}));

router.post('/incidents/:id/images', protect, load, editor, upload.array('images', MAX_PHOTOS), async (req, res) => {
  const doc = req.incident;
  if (!req.files?.length) throw fail(400, 'Choose at least one image.');
  if (doc.images.length + req.files.length > MAX_PHOTOS) throw fail(400, `Maximum ${MAX_PHOTOS} photos per incident.`);
  const saved = await saveImages(req.files);
  try { doc.images.push(...saved); await doc.save(); }
  catch (err) { await Promise.allSettled(saved.map(s => removeImage(s.fileId))); throw err; }
  if (req.user.role !== 'citizen') await logAudit(req, 'Photos added', doc._id, { count: saved.length });
  res.status(201).json(doc.images);
});

router.delete('/incidents/:id/images/:fileId', protect, load, editor, async (req, res) => {
  const doc = req.incident;
  const image = doc.images.find(i => String(i.fileId) === req.params.fileId);
  if (!image) throw fail(404, 'Image not found on this incident.');
  doc.images = doc.images.filter(i => i !== image);
  await doc.save();
  await removeImage(image.fileId);
  if (req.user.role !== 'citizen') await logAudit(req, 'Photo deleted', doc._id, { file: image.filename });
  res.json(doc.images);
});
export default router;
