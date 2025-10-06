import { Router, Request, Response } from 'express';
import { database } from '../services/database';
import { genesisEngine } from '../services/genesisEngine';
import archiver from 'archiver';

const router: Router = Router();

// Create new project
router.post('/', async (req: Request, res: Response) => {
  try {
    const { prompt } = req.body;

    if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Prompt is required and must be a non-empty string',
      });
    }

    if (prompt.length > 5000) {
      return res.status(400).json({
        success: false,
        error: 'Prompt is too long (max 5000 characters)',
      });
    }

    const project = await genesisEngine.createProject(prompt);

    return res.json({
      success: true,
      project,
    });
  } catch (error) {
    console.error('Error creating project:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create project',
    });
  }
});

// Get all projects
router.get('/', async (_req: Request, res: Response) => {
  try {
    const projects = await database.getAllProjects();
    return res.json({ projects });
  } catch (error) {
    console.error('Error fetching projects:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch projects',
    });
  }
});

// Get project by ID
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const project = await database.getProject(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    return res.json({ project });
  } catch (error) {
    console.error('Error fetching project:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch project',
    });
  }
});

// Delete project
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const project = await database.getProject(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    await database.deleteProject(id);

    return res.json({ success: true });
  } catch (error) {
    console.error('Error deleting project:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to delete project',
    });
  }
});

// Send message to Genesis
router.post('/:id/messages', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Message is required',
      });
    }

    const response = await genesisEngine.processMessage(id, message);

    return res.json({
      success: true,
      response,
    });
  } catch (error) {
    console.error('Error processing message:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error && error.message === 'Project not found'
        ? 'Project not found'
        : 'Failed to process message',
    });
  }
});

// Get project files
router.get('/:id/files', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const project = await database.getProject(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    return res.json({ files: project.files });
  } catch (error) {
    console.error('Error fetching files:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch files',
    });
  }
});

// Download project as zip
router.get('/:id/download', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const project = await database.getProject(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        error: 'Project not found',
      });
    }

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${project.name.replace(/\s+/g, '-')}.zip"`);

    const archive = archiver('zip', { zlib: { level: 9 } });

    archive.on('error', (err) => {
      console.error('Archive error:', err);
      res.status(500).json({ error: 'Failed to create archive' });
    });

    archive.pipe(res);

    // Add files to archive
    for (const file of project.files) {
      archive.append(file.content, { name: file.path });
    }

    await archive.finalize();
    return;
  } catch (error) {
    console.error('Error downloading project:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to download project',
    });
  }
});

export default router;
