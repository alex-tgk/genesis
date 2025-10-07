import { Router } from 'express';
import projectsRouter from './projects';
import gitRouter from './git';
import containersRouter from './containers';

const router: Router = Router();

router.use('/projects', projectsRouter);
router.use('/git', gitRouter);
router.use('/containers', containersRouter);

// Health check
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

export default router;
