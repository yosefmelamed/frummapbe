import { Router, Request, Response } from 'express';
import { prisma } from '../../lib/prisma';
import { requireAuth, requireAdmin } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { UpdateUserSchema } from '../../lib/validation';

const router = Router();
// All routes require auth + admin
router.use(requireAuth, requireAdmin);

// GET /api/admin/users
router.get('/', async (req: Request, res: Response) => {
  try {
    const { q, role, page = '1', limit = '50' } = req.query as Record<string,string>;
    const take = Math.min(parseInt(limit), 100);
    const skip = (parseInt(page) - 1) * take;
    const where: any = {};
    if (role) where.role = role;
    if (q) where.OR = [
      { firstName: { contains: q, mode: 'insensitive' } },
      { lastName:  { contains: q, mode: 'insensitive' } },
      { email:     { contains: q, mode: 'insensitive' } },
    ];
    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where, skip, take,
        orderBy: { createdAt: 'desc' },
        select: { id: true, email: true, firstName: true, lastName: true, role: true, emailVerified: true, active: true, createdAt: true },
      }),
      prisma.user.count({ where }),
    ]);
    return res.json({ users, total, page: parseInt(page), limit: take });
  } catch (err) {
    console.error('[GET /admin/users]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/admin/users/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: { id: true, email: true, firstName: true, lastName: true, role: true, emailVerified: true, active: true, createdAt: true, updatedAt: true },
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(user);
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/admin/users/:id — update role, name, active status
router.patch('/:id', validate(UpdateUserSchema), async (req: Request, res: Response) => {
  try {
    // Prevent admin from deactivating themselves
    if (req.params.id === req.user!.sub && req.body.active === false) {
      return res.status(400).json({ error: 'You cannot deactivate your own account' });
    }
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data:  req.body,
      select: { id: true, email: true, firstName: true, lastName: true, role: true, active: true },
    });
    return res.json(user);
  } catch (err: any) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/admin/users/:id — hard delete (also cascades tokens)
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    if (req.params.id === req.user!.sub) {
      return res.status(400).json({ error: 'You cannot delete your own account' });
    }
    await prisma.user.delete({ where: { id: req.params.id } });
    return res.json({ message: 'User permanently deleted' });
  } catch (err: any) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/admin/users/:id/deactivate
router.post('/:id/deactivate', async (req: Request, res: Response) => {
  try {
    if (req.params.id === req.user!.sub) {
      return res.status(400).json({ error: 'You cannot deactivate your own account' });
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: req.params.id }, data: { active: false } }),
      prisma.refreshToken.updateMany({ where: { userId: req.params.id }, data: { revokedAt: new Date() } }),
    ]);
    return res.json({ message: 'User deactivated and sessions revoked' });
  } catch (err: any) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/admin/users/:id/activate
router.post('/:id/activate', async (req: Request, res: Response) => {
  try {
    await prisma.user.update({ where: { id: req.params.id }, data: { active: true } });
    return res.json({ message: 'User activated' });
  } catch (err: any) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/admin/users/stats
router.get('/stats/summary', async (_req: Request, res: Response) => {
  try {
    const [total, admins, unverified, inactive] = await prisma.$transaction([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'ADMIN' } }),
      prisma.user.count({ where: { emailVerified: false } }),
      prisma.user.count({ where: { active: false } }),
    ]);
    return res.json({ total, admins, unverified, inactive });
  } catch {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
