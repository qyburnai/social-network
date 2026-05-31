const multer = require('multer');
const path = require('path');
const crypto = require('crypto');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    let uploadPath = 'uploads/';

    if (file.fieldname === 'avatar') {
      uploadPath += 'avatars/';
    } else if (file.fieldname === 'coverPhoto') {
      uploadPath += 'covers/';
    } else if (file.fieldname === 'postMedia') {
      uploadPath += 'posts/';
    } else if (file.fieldname === 'messageMedia') {
      uploadPath += 'messages/';
    } else if (file.fieldname === 'groupAvatar') {
      uploadPath += 'groups/';
    }

    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = crypto.randomBytes(16).toString('hex');
    const ext = path.extname(file.originalname);
    cb(null, `${uniqueSuffix}${ext}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedImageTypes = /jpeg|jpg|png|gif|webp/;
  const allowedVideoTypes = /mp4|mov|avi|webm/;
  const allowedFileTypes = /pdf|doc|docx|txt/;

  const ext = path.extname(file.originalname).toLowerCase().slice(1);
  const mimetype = file.mimetype;

  if (file.fieldname === 'avatar' || file.fieldname === 'coverPhoto' || file.fieldname === 'groupAvatar') {
    if (allowedImageTypes.test(ext) && mimetype.startsWith('image/')) {
      return cb(null, true);
    }
  } else if (file.fieldname === 'postMedia' || file.fieldname === 'messageMedia') {
    if (
      (allowedImageTypes.test(ext) && mimetype.startsWith('image/')) ||
      (allowedVideoTypes.test(ext) && mimetype.startsWith('video/'))
    ) {
      return cb(null, true);
    }
  } else if (file.fieldname === 'document') {
    if (allowedFileTypes.test(ext)) {
      return cb(null, true);
    }
  }

  cb(new Error('Invalid file type'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

const uploadAvatar = upload.single('avatar');
const uploadCoverPhoto = upload.single('coverPhoto');
const uploadPostMedia = upload.array('postMedia', 5);
const uploadMessageMedia = upload.array('messageMedia', 3);
const uploadGroupAvatar = upload.single('groupAvatar');

module.exports = {
  uploadAvatar,
  uploadCoverPhoto,
  uploadPostMedia,
  uploadMessageMedia,
  uploadGroupAvatar
};
