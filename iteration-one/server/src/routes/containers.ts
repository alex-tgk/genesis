import express, { Request, Response, Router } from 'express';
import { containerService } from '../services/containerService';
import path from 'path';

const router: Router = express.Router();

/**
 * GET /api/containers/check
 * Check if Docker/OrbStack is available
 */
router.get('/check', async (_req: Request, res: Response) => {
  try {
    const availability = await containerService.checkAvailability();

    return res.json(availability);
  } catch (error) {
    return res.json({
      available: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * POST /api/containers/:projectId/start
 * Start a container for a project
 */
router.post('/:projectId/start', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { port, env } = req.body;

    // Note: The projectPath should be the actual location where the project files are stored
    // For now, we're using a placeholder path. This should be updated to use the actual
    // project storage location from the database
    const baseProjectsPath = process.env.GENERATED_PROJECTS_PATH
      ? path.resolve(process.env.GENERATED_PROJECTS_PATH)
      : path.resolve(process.cwd(), '..', 'generated-projects');

    const projectPath = path.join(baseProjectsPath, projectId);

    console.log(`Starting container for project ${projectId} at path: ${projectPath}`);

    const containerInfo = await containerService.startContainer({
      projectId,
      projectPath,
      port,
      env,
    });

    return res.json({
      success: true,
      container: containerInfo,
    });
  } catch (error) {
    console.error('Error starting container:', error);
    return res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to start container',
    });
  }
});

/**
 * POST /api/containers/:projectId/stop
 * Stop a container
 */
router.post('/:projectId/stop', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    await containerService.stopContainer(projectId);

    return res.json({
      success: true,
      message: 'Container stopped',
    });
  } catch (error) {
    console.error('Error stopping container:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to stop container',
    });
  }
});

/**
 * POST /api/containers/:projectId/restart
 * Restart a container
 */
router.post('/:projectId/restart', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    await containerService.restartContainer(projectId);

    return res.json({
      success: true,
      message: 'Container restarted',
    });
  } catch (error) {
    console.error('Error restarting container:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to restart container',
    });
  }
});

/**
 * GET /api/containers/:projectId/status
 * Get container status
 */
router.get('/:projectId/status', (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const containerInfo = containerService.getContainerInfo(projectId);

    if (!containerInfo) {
      return res.json({
        status: 'not_started',
      });
    }

    return res.json({
      container: containerInfo,
    });
  } catch (error) {
    console.error('Error fetching container status:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch container status',
    });
  }
});

/**
 * GET /api/containers/:projectId/logs
 * Get container logs
 */
router.get('/:projectId/logs', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const tail = parseInt(req.query.tail as string) || 100;

    const logs = await containerService.getContainerLogs(projectId, tail);

    return res.json({ logs });
  } catch (error) {
    console.error('Error fetching container logs:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch logs',
    });
  }
});

/**
 * DELETE /api/containers/:projectId
 * Remove a container
 */
router.delete('/:projectId', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    await containerService.removeContainer(projectId);

    return res.json({
      success: true,
      message: 'Container removed',
    });
  } catch (error) {
    console.error('Error removing container:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to remove container',
    });
  }
});

/**
 * GET /api/containers
 * Get all containers
 */
router.get('/', (_req: Request, res: Response) => {
  try {
    const containers = containerService.getAllContainers();

    return res.json({ containers });
  } catch (error) {
    console.error('Error fetching containers:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch containers',
    });
  }
});

export default router;
