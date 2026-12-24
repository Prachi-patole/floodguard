import { Router } from 'express';
import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import Incident from '../models/Incident.js';
import { Draft, StatusHistory, logAudit } from '../models/index.js';
import { CATEGORIES, SEVERITIES, STATUSES } from '../models/constants.js';
import { protect, authorize } from '../middleware/auth.js';

const r = Router();
const fail = (status, message) => Object.assign(new Error(message), { status });
const citizen = [protect, authorize('citizen')];
const FIELDS = ['title', 'category', 'severity', 'description', 'location', 'occurredAt', 'latitude', 'longitude'];
const clean = body => Object.fromEntries(FIELDS.map(k => [k, typeof body?.[k] === 'string' ? body[k].slice(0, 2000) : '']));
const mine = req => {
  if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, 'Draft not found.');
  return { _id: req.params.id, userId: req.user._id };
};

r.get('/drafts', citizen, async (req, res) => res.json(await Draft.find({ userId: req.user._id }).sort('-updatedAt')));
r.post('/drafts', citizen, async (req, res) => {
  if (await Draft.countDocuments({ userId: req.user._id }) >= 10) throw fail(400, 'You can keep up to 10 drafts.');
  res.status(201).json(await Draft.create({ userId: req.user._id, data: clean(req.body) }));
});
r.put('/drafts/:id', citizen, async (req, res) => {
  const doc = await Draft.findOneAndUpdate(mine(req), { data: clean(req.body) }, { returnDocument: 'after' });
  if (!doc) throw fail(404, 'Draft not found.');
  res.json(doc);
});
r.delete('/drafts/:id', citizen, async (req, res) => {
  await Draft.deleteOne(mine(req));
  res.json({ message: 'Deleted' });
});

r.get('/admin/export', protect, authorize('admin'), async (req, res) => {
  const { format, from, to } = req.query;
  if (!['xlsx', 'pdf'].includes(format)) throw fail(400, 'Choose PDF or Excel.');
  const filter = {};
  for (const [key, list] of [['category', CATEGORIES], ['severity', SEVERITIES], ['status', STATUSES]])
    if (list.includes(req.query[key])) filter[key] = req.query[key];
  const range = {};
  if (from) range.$gte = new Date(`${from}T00:00:00+05:30`);
  if (to) range.$lte = new Date(`${to}T23:59:59+05:30`);
  if (Object.values(range).some(d => isNaN(d))) throw fail(400, 'Invalid date.');
  if (from || to) filter.occurredAt = range;

  const list = await Incident.find(filter).sort('-occurredAt').limit(2000).lean();
  const resolved = await StatusHistory.find({ incidentId: { $in: list.map(i => i._id) }, newStatus: 'Resolved' }).sort('createdAt').lean();
  const info = new Map(resolved.map(h => [String(h.incidentId), h]));
  const date = d => d ? new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '';
  const heads = ['Incident ID', 'Title', 'Category', 'Severity', 'Location', 'Status', 'Occurred', 'Reported', 'Resolved', 'Remarks', 'Resolution photos'];
  const rows = list.map(i => {
    const h = i.status === 'Resolved' ? info.get(String(i._id)) : null;
    return [i.incidentId, i.title, i.category, i.severity, i.location, i.status, date(i.occurredAt), date(i.createdAt), date(h?.createdAt), h?.remarks || '', i.resolutionImages?.length || 0];
  });
  await logAudit(req, `Exported ${format}`, undefined, { records: rows.length });
  res.attachment(`floodguard-incidents.${format}`);

  if (format === 'xlsx') {
    const book = new ExcelJS.Workbook(), sheet = book.addWorksheet('Incidents');
    sheet.addRows([heads, ...rows]);
    sheet.getRow(1).font = { bold: true };
    sheet.columns.forEach(c => { c.width = 22; });
    await book.xlsx.write(res);
    return res.end();
  }
  const doc = new PDFDocument({ size: 'A4', margin: 40 });
  doc.pipe(res);
  doc.fontSize(16).text(`FloodGuard incident report (${rows.length} records)`).moveDown();
  for (const row of rows) {
    doc.fontSize(11).text(`${row[0]}: ${row[1]}`);
    doc.fontSize(9).text(heads.slice(2).map((h, n) => `${h}: ${row[n + 2] || '-'}`).join(' | ')).moveDown();
  }
  doc.end();
});
export default r;
