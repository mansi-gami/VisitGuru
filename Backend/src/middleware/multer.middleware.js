const multer = require("multer");
 const path = require("path");
 
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, "./public/temp");
    },
    filename: function (req, file, cb) {
        cb(null, file.originalname);
    },
});

const upload = multer({ storage: storage });

module.exports = { upload };


// const multer = require("multer");
// const path = require("path");

// // Filter only video files
// const fileFilter = (req, file, cb) => {
//   const ext = path.extname(file.originalname).toLowerCase();
//   if (ext === ".mp4" || ext === ".mov" || ext === ".avi" || ext === ".mkv") {
//     cb(null, true);
//   } else {
//     cb(new Error("Only video files are allowed"), false);
//   }
// };

// const storage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb(null, "./public/temp");
//   },
//   filename: function (req, file, cb) {
//     const uniqueName = `${Date.now()}-${file.originalname}`;
//     cb(null, uniqueName);
//   },
// });

// const upload = multer({ storage: storage, fileFilter });

// module.exports = { upload };
