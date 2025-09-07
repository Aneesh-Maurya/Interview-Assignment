const User = require('../Model/UserModel');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
// let uploadQueue = Promise.resolve()
let isUploading = false;
let uploadQueue = []; // queued requests

module.exports = {

    // Register User
    signUP: async (req, res) => {
        try {
            const { name, email, password } = req.body;
            if (!name || !email || !password) {
                return res.status(400).json({ message: 'name,email,password fields are required' });
            }
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({ message: 'User already exists' });
            }
            const hashedPassword = await bcrypt.hash(password, 10);
            const newUser = new User({
                name,
                email,
                password: hashedPassword
            });
            await newUser.save();
            res.status(201).json({ message: 'User registered successfully' });
        } catch (err) {
            res.status(500).json({ message: 'Server error', error: err.message });
        }
    },

    // login User
    login: async (req, res) => {
        try {
            const { email, password } = req.body;
            if (!email || !password) {
                return res.status(400).json({ message: 'email,password fields are required' });
            }

            const user = await User.findOne({ email });
            if (!user) {
                return res.status(400).json({ message: 'Invalid email' });
            }
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return res.status(400).json({ message: 'Invalid password' });
            }
            const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });

            res.status(200).json({ message: 'User Login Successfully', token, UserData: user });



        } catch (err) {
            res.status(500).json({ message: 'Server error', error: err.message });

        }
    },

    // upload file

    uploadFile: async (req, res) => {
        if (uploadQueue.length > 0) {
            const next = uploadQueue.shift(); // 🔹 queue से remove
            next(); // 🔹 execute next upload
        }
        try {
            if (!req.file) {
                return res.status(400).json({
                    message: "Only PDF files are allowed and size must be <= 20MB",
                });
            }
            const user = await User.findById(req.user.userId);
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }

            // Delete old file if exists
            if (user.filename) {
                const filePath = path.join(__dirname, "../uploads/", user.filename);
                fs.unlink(filePath, (err) => {
                    if (err) console.log("Failed to delete previous file:", err);
                });
            }

            // Save new file
            user.filedetails.push({
                filename: req.file.filename,
                filepath: req.file.path,
                filetype: req.file.mimetype,
                filesize: req.file.size,
            });

            await user.save();

            return res.status(200).json({
                message: "File uploaded successfully",
                filename: req.file.filename,
            });

        } catch (err) {
            return res.status(500).json({
                message: "Server error",
            });
        }


    },



    // get fileDetails ................


    getProfile: async (req, res) => {
        try {
            const user = await User.findById(req.user.userId).select('-password');
            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }
            res.status(200).json(user);
        } catch (err) {
            res.status(500).json({ message: 'Server error', error: err.message });
        }
    },

    deletefile: async (req, res) => {

        try {
            const { filename } = req.params;
            console.log(filename, "filename", req.user);
            if (!filename) {
                return res.status(400).json({ message: "Filename is required" });
            }

            // ✅ Find user by token
            const user = await User.findById(req.user.userId);
            if (!user) {
                return res.status(404).json({ message: "User not found" });
            }

            // ✅ Find file in user.filedetails
            const fileIndex = user.filedetails.findIndex(
                (file) => file.filename === filename
            );

            if (fileIndex === -1) {
                return res.status(404).json({ message: "File not found in user account" });
            }

            // ✅ Delete file from server storage
            const filePath = path.join(__dirname, "../uploads/", filename);
            fs.unlink(filePath, (err) => {
                if (err) console.log("Failed to delete file from storage:", err);
            });

            // ✅ Remove file from user DB
            user.filedetails.splice(fileIndex, 1);
            await user.save();

            return res.status(200).json({
                message: "File deleted successfully",
                deletedFile: filename,
            });
        } catch (err) {
            console.error("Delete file error:", err);
            return res.status(500).json({ message: "Server error while deleting file" });
        }

    },
    uploadFileQueued: (req, res) => {
        const processUpload = () => uploadFile(req, res);

        if (isUploading) {
            uploadQueue.push(processUpload);
            return res.status(200).json({ message: "Server busy, your upload is queued" });
        } else {
            isUploading = true;
            processUpload();
        }

    }


}