exports.handleUpload = (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'No file uploaded.' });
  }

  const fileInfo = {
    filename: req.file.filename,
    mimetype: req.file.mimetype,
    size: req.file.size,
    path: req.file.path.replace(process.cwd(), ''),
  };

  return res.status(201).json({ file: fileInfo });
};
