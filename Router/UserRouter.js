const express=require('express');
const multer = require('multer');
const userController=require('../Controller/UserController');
const authMiddleware=require('../Middleware/auth');
const router=express.Router();

const path = require('path');
const fs = require('fs');




// Set storage engine
const storage = multer.diskStorage({
  destination: './uploads/',
  filename: function (req, file, cb) {
    
    cb(null, file.fieldname + '-' + Date.now() + path.extname(file.originalname));
  }

});

const filefilter = (req, file, cb) => {
  if (file.mimetype === "application/pdf") {
    cb(null, true);
  } else {
    cb(new Error("Only PDF files are allowed"), false);
  }
};

// Initialize upload
const upload = multer({
  storage: storage,
  fileFilter:filefilter,
  limits: { fileSize: 20 * 1024 * 1024 } // Limit file size to 20MB
});

// User Registration Route

router.post('/register',userController.signUP);

// User Login Route
router.post('/login',userController.login);

// file upload route

router.post("/upload", authMiddleware.verifyToken, (req, res) => {
  upload.single("file")(req, res, (err) => {
    if (err) {
      // For any error (wrong type, too big, etc.)
      return res.status(400).json({
        message: "Only PDF files are allowed and size must be <= 20MB",
      });
    }

    // No file uploaded
    if (!req.file) {
      return res.status(400).json({
        message: "Only PDF files are allowed and size must be <= 20MB",
      });
    }

    userController.uploadFile(req, res);
  });
});


// get user file route
router.get('/getuserfile',authMiddleware.verifyToken,userController.getProfile);

// delete user file route
router.delete('/deletefile/:filename',authMiddleware.verifyToken,userController.deletefile);


module.exports=router;