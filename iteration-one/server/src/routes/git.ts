import express, { Request, Response, Router } from 'express';
import { gitService } from '../services/gitService';

const router: Router = express.Router();

/**
 * GET /api/git/:projectId/history
 * Get commit history for a project
 */
router.get('/:projectId/history', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const limit = parseInt(req.query.limit as string) || 50;

    const history = await gitService.getHistory(projectId, limit);

    return res.json({ history });
  } catch (error) {
    console.error('Error fetching git history:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch git history',
    });
  }
});

/**
 * GET /api/git/:projectId/status
 * Get current git status
 */
router.get('/:projectId/status', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const status = await gitService.getStatus(projectId);

    return res.json({ status });
  } catch (error) {
    console.error('Error fetching git status:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch git status',
    });
  }
});

/**
 * POST /api/git/:projectId/rollback
 * Rollback to a specific commit
 */
router.post('/:projectId/rollback', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { commitHash } = req.body;

    if (!commitHash) {
      return res.status(400).json({
        success: false,
        error: 'Commit hash is required',
      });
    }

    await gitService.rollback(projectId, commitHash);

    return res.json({
      success: true,
      message: `Rolled back to commit ${commitHash}`,
    });
  } catch (error) {
    console.error('Error rolling back:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to rollback',
    });
  }
});

/**
 * GET /api/git/:projectId/diff
 * Get diff between commits or current state
 */
router.get('/:projectId/diff', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { from, to } = req.query;

    const diff = await gitService.getDiff(
      projectId,
      from as string | undefined,
      to as string | undefined
    );

    return res.json({ diff });
  } catch (error) {
    console.error('Error fetching diff:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch diff',
    });
  }
});

/**
 * GET /api/git/:projectId/branches
 * Get list of branches
 */
router.get('/:projectId/branches', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;

    const branches = await gitService.getBranches(projectId);

    return res.json({ branches });
  } catch (error) {
    console.error('Error fetching branches:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch branches',
    });
  }
});

/**
 * POST /api/git/:projectId/branch
 * Create a new branch
 */
router.post('/:projectId/branch', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { branchName } = req.body;

    if (!branchName) {
      return res.status(400).json({
        success: false,
        error: 'Branch name is required',
      });
    }

    await gitService.createBranch(projectId, branchName);

    return res.json({
      success: true,
      message: `Created branch ${branchName}`,
    });
  } catch (error) {
    console.error('Error creating branch:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create branch',
    });
  }
});

/**
 * POST /api/git/:projectId/checkout
 * Switch to a branch
 */
router.post('/:projectId/checkout', async (req: Request, res: Response) => {
  try {
    const { projectId } = req.params;
    const { branchName } = req.body;

    if (!branchName) {
      return res.status(400).json({
        success: false,
        error: 'Branch name is required',
      });
    }

    await gitService.checkoutBranch(projectId, branchName);

    return res.json({
      success: true,
      message: `Switched to branch ${branchName}`,
    });
  } catch (error) {
    console.error('Error checking out branch:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to checkout branch',
    });
  }
});

export default router;
