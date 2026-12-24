export function errorHandler(err, req, res, next) {
  if (err.name === 'MulterError')
    return res.status(400).json({ message: err.code === 'LIMIT_FILE_SIZE' ? 'Each image must be 5 MB or smaller.' : 'Upload up to 4 images.' });
  if (err.code === 11000) return res.status(409).json({ message: 'This record already exists.' });
  if (err.name === 'ValidationError' || err.name === 'CastError')
    return res.status(400).json({ message: 'Invalid input.' });
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: status === 500 ? 'Something went wrong.' : err.message });
}
