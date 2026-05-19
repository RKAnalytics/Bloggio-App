const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Create images folder if it doesn't exist
const imagesDir = path.resolve('./public/images');
if (!fs.existsSync(imagesDir)) {
  fs.mkdirSync(imagesDir, { recursive: true });
}

function createUploader() {
  const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      cb(null, imagesDir);
    },
    filename: function (req, file, cb) {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    },
  });
  return multer({ storage });
}
module.exports = {
  createUploader,
};
