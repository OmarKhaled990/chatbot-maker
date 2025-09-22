const express = require('express');
const { body, validationResult } = require('express-validator');
const Project = require('../models/Project');
const ChatSession = require('../models/ChatSession');
const aiService = require('../services/aiService');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   POST /api/chat/sessions
// @desc    Create a new chat session
// @access  Private
router.post('/sessions', [
  auth,
  body('projectId').isInt().withMessage('Valid project ID is required'),
  body('title').optional().trim().isLength({ max: 100 }).withMessage('Title must be less than 100 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { projectId, title = 'New Chat' } = req.body;

    // Verify project ownership
    const project = await Project.findByOwnerAndId(req.user.id, projectId);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const session = await ChatSession.create({
      projectId: projectId,
      userId: req.user.id,
      title
    });

    res.status(201).json({
      message: 'Chat session created successfully',
      session
    });
  } catch (error) {
    console.error('Create session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/chat/sessions/:id/messages
// @desc    Send a message and get AI response
// @access  Private
router.post('/sessions/:id/messages', [
  auth,
  body('message').trim().isLength({ min: 1, max: 4000 }).withMessage('Message is required and must be less than 4000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { message } = req.body;
    const sessionId = req.params.id;

    // Get session and verify ownership
    const session = await ChatSession.findByUserAndId(req.user.id, sessionId);

    if (!session) {
      return res.status(404).json({ message: 'Chat session not found' });
    }

    // Get project details
    const project = await Project.findById(session.projectId);

    // Get project files
    const { getDatabase } = require('../config/database');
    const db = getDatabase();
    const projectFiles = await new Promise((resolve, reject) => {
      const stmt = db.prepare(`
        SELECT id, filename, file_path, file_size, mime_type 
        FROM files 
        WHERE project_id = ? 
        ORDER BY created_at DESC
      `);
      
      stmt.all(project.id, (err, files) => {
        if (err) return reject(err);
        resolve(files || []);
      });
    });

    // Add user message to session
    await session.addMessage({
      role: 'user',
      content: message
    });

    // Prepare messages for AI service (without system prompt here, it's handled in AI service)
    const messages = session.messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));

    // Call AI service with project settings and files
    const aiResponse = await aiService.generateResponse(messages, {
      model: project.settings.model,
      temperature: project.settings.temperature,
      maxTokens: project.settings.maxTokens,
      systemPrompt: project.settings.systemPrompt
    }, projectFiles, project.id);

    // Add AI response to session
    await session.addMessage({
      role: 'assistant',
      content: aiResponse.content,
      tokens: aiResponse.tokens,
      model: aiResponse.model
    });

    res.json({
      message: 'Message sent successfully',
      response: aiResponse.content,
      session: {
        id: session.id,
        title: session.title,
        messages: session.messages
      }
    });
  } catch (error) {
    console.error('Send message error:', error);

    res.status(500).json({ 
      message: 'Error processing message',
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
    });
  }
});

// @route   GET /api/chat/sessions/:id
// @desc    Get chat session with messages
// @access  Private
router.get('/sessions/:id', auth, async (req, res) => {
  try {
    const session = await ChatSession.findByUserAndId(req.user.id, req.params.id);

    if (!session) {
      return res.status(404).json({ message: 'Chat session not found' });
    }

    // Get project details
    const project = await Project.findById(session.projectId);

    res.json({ 
      session: {
        ...session.toJSON(),
        project: {
          name: project.name,
          settings: project.settings
        }
      }
    });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/chat/sessions/:id
// @desc    Delete a chat session
// @access  Private
router.delete('/sessions/:id', auth, async (req, res) => {
  try {
    const session = await ChatSession.findByUserAndId(req.user.id, req.params.id);

    if (!session) {
      return res.status(404).json({ message: 'Chat session not found' });
    }

    await session.delete();

    res.json({ message: 'Chat session deleted successfully' });
  } catch (error) {
    console.error('Delete session error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
