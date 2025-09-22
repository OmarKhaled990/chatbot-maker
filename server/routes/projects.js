const express = require('express');
const { body, validationResult } = require('express-validator');
const Project = require('../models/Project');
const ChatSession = require('../models/ChatSession');
const auth = require('../middleware/auth');

const router = express.Router();

// @route   GET /api/projects
// @desc    Get all projects for current user
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const projects = await Project.findByOwner(req.user.id);
    res.json({ projects: projects.map(p => p.toJSON()) });
  } catch (error) {
    console.error('Get projects error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/projects/:id
// @desc    Get single project
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findByOwnerAndId(req.user.id, req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    res.json({ project: project.toJSON() });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   POST /api/projects
// @desc    Create a new project
// @access  Private
router.post('/', [
  auth,
  body('name').trim().isLength({ min: 1, max: 100 }).withMessage('Project name is required and must be less than 100 characters'),
  body('description').optional().isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
  body('settings.model').optional().isIn(['gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo-preview', 'llama2', 'mistral', 'codellama']).withMessage('Invalid model'),
  body('settings.temperature').optional().isFloat({ min: 0, max: 2 }).withMessage('Temperature must be between 0 and 2'),
  body('settings.maxTokens').optional().isInt({ min: 1, max: 4000 }).withMessage('Max tokens must be between 1 and 4000'),
  body('settings.systemPrompt').optional().isLength({ max: 2000 }).withMessage('System prompt must be less than 2000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const { name, description, settings = {} } = req.body;

    const project = await Project.create({
      name,
      description,
      ownerId: req.user.id,
      settings: {
        model: settings.model || 'llama2',
        temperature: settings.temperature || 0.7,
        maxTokens: settings.maxTokens || 1000,
        systemPrompt: settings.systemPrompt || 'You are a helpful AI assistant.'
      }
    });

    res.status(201).json({
      message: 'Project created successfully',
      project: project.toJSON()
    });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   PUT /api/projects/:id
// @desc    Update a project
// @access  Private
router.put('/:id', [
  auth,
  body('name').optional().trim().isLength({ min: 1, max: 100 }).withMessage('Project name must be less than 100 characters'),
  body('description').optional().isLength({ max: 500 }).withMessage('Description must be less than 500 characters'),
  body('settings.model').optional().isIn(['gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo-preview', 'llama2', 'mistral', 'codellama']).withMessage('Invalid model'),
  body('settings.temperature').optional().isFloat({ min: 0, max: 2 }).withMessage('Temperature must be between 0 and 2'),
  body('settings.maxTokens').optional().isInt({ min: 1, max: 4000 }).withMessage('Max tokens must be between 1 and 4000'),
  body('settings.systemPrompt').optional().isLength({ max: 2000 }).withMessage('System prompt must be less than 2000 characters')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        message: 'Validation failed', 
        errors: errors.array() 
      });
    }

    const project = await Project.findByOwnerAndId(req.user.id, req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const { name, description, settings } = req.body;

    const updatedProject = await project.update({
      name,
      description,
      settings
    });

    res.json({
      message: 'Project updated successfully',
      project: updatedProject.toJSON()
    });
  } catch (error) {
    console.error('Update project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   DELETE /api/projects/:id
// @desc    Delete a project (soft delete)
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const project = await Project.findByOwnerAndId(req.user.id, req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    await project.delete();

    res.json({ message: 'Project deleted successfully' });
  } catch (error) {
    console.error('Delete project error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// @route   GET /api/projects/:id/sessions
// @desc    Get chat sessions for a project
// @access  Private
router.get('/:id/sessions', auth, async (req, res) => {
  try {
    const project = await Project.findByOwnerAndId(req.user.id, req.params.id);

    if (!project) {
      return res.status(404).json({ message: 'Project not found' });
    }

    const sessions = await ChatSession.findByUserAndProject(req.user.id, project.id);

    res.json({ sessions: sessions.map(s => s.toJSON()) });
  } catch (error) {
    console.error('Get sessions error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;