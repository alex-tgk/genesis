import { Router } from 'express';
import projectsRouter from './projects';

const router: Router = Router();

router.use('/projects', projectsRouter);

// Health check
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

export default router;
