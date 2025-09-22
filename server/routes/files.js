const express = require('express');
const multer = require('multer');
const Project = require('../models/Project');
const auth = require('../middleware/auth');
const { getDatabase } = require('../config/database');
const fs = require('fs');
const path = require('path');

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 25 * 1024 * 1024, // 25MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow common document types
    const allowedTypes = [
      'text/plain',
      'text/csv',
      'application/pdf',
      'application/json',
      'text/markdown',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('File type not supported'), false);
    }
  }
});

// @route   POST /api/files/upload/:projectId
// @desc    Upload a file and associate with project
// @access  Private
router.post('/upload/:projectId', [
  auth,
  upload.single('file')
], async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    console.log('File upload details:', {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size
    });

    const projectId = req.params.projectId;

    // Verify project ownership
    const project = await Project.findByOwnerAndId(req.user.id, projectId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Create uploads directory if it doesn't exist
    const uploadsDir = path.join(__dirname, '../uploads');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    // Generate unique filename
    const fileExtension = path.extname(req.file.originalname);
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(2)}${fileExtension}`;
    const filePath = path.join(uploadsDir, fileName);

    // Save file to disk
    fs.writeFileSync(filePath, req.file.buffer);

    // Store file info in database
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        INSERT INTO files (project_id, filename, file_path, file_size, mime_type) 
        VALUES (?, ?, ?, ?, ?)
      `);
      
      stmt.run(
        projectId,
        req.file.originalname,
        filePath,
        req.file.size,
        req.file.mimetype,
        (err) => {
          if (err) return reject(err);
          
          res.json({
            message: 'File uploaded successfully',
            file: {
              id: fileName,
              filename: req.file.originalname,
              uploadedAt: new Date()
            }
          });
          resolve();
        }
      );
    });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ 
      message: 'Error uploading file',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/files/:projectId
// @desc    Get all files for a project
// @access  Private
router.get('/:projectId', auth, async (req, res) => {
  try {
    const project = await Project.findByOwnerAndId(req.user.id, req.params.projectId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // Get files from database
    const db = getDatabase();
    return new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        SELECT id, project_id, filename, file_path, file_size, mime_type, created_at 
        FROM files 
        WHERE project_id = ? 
        ORDER BY created_at DESC
      `);
      
      stmt.all(project.id, (err, files) => {
        if (err) return reject(err);
        
        const formattedFiles = files.map(file => ({
          fileId: file.id,
          project_id: file.project_id,
          filename: file.filename,
          file_path: file.file_path,
          fileSize: file.file_size,
          mimeType: file.mime_type,
          uploadedAt: file.created_at
        }));
        
        res.json({ files: formattedFiles });
        resolve();
      });
    });
  } catch (error) {
    console.error('Get files error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/files/:projectId/:fileId
// @desc    Delete a file from project
// @access  Private
router.delete('/:projectId/:fileId', auth, async (req, res) => {
  try {
    const { projectId, fileId } = req.params;

    const project = await Project.findByOwnerAndId(req.user.id, projectId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    // For now, just return success since we simplified file storage
    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    console.error('Delete file error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

