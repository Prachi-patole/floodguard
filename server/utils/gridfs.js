import mongoose from 'mongoose';
import multer from 'multer';
import { once } from 'node:events';

export const MAX_PHOTOS = 4;
export const bucket = () => new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName: 'incidentImages' });
const bad = message => Object.assign(new Error(message), { status: 400 });

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: MAX_PHOTOS },
  fileFilter: (req, f, cb) => /\.(jpe?g|png|webp)$/i.test(f.originalname) && ['image/jpeg', 'image/png', 'image/webp'].includes(f.mimetype)
    ? cb(null, true) : cb(bad('Only JPG, JPEG, PNG and WEBP images are allowed.'))
});

// Check the file's first bytes, because names and MIME types can be faked
function detect(b) {
  if (b.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg';
  if (b.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png';
  if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

export const removeImage = id => bucket().delete(new mongoose.Types.ObjectId(id));

export async function saveImages(files = []) {
  const types = files.map(f => detect(f.buffer));
  if (types.includes(null)) throw bad('A file is not a valid image.');
  const saved = [];
  try {
    for (const [i, file] of files.entries()) {
      const stream = bucket().openUploadStream(file.originalname, { metadata: { contentType: types[i] } });
      const done = once(stream, 'finish');
      stream.end(file.buffer);
      await done;
      saved.push({ fileId: stream.id, url: `/api/images/${stream.id}`, filename: file.originalname, contentType: types[i] });
    }
  } catch (err) {
    await Promise.allSettled(saved.map(s => removeImage(s.fileId)));
    throw err;
  }
  return saved;
}
