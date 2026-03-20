import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AmenitySchema, AmenityUpdateSchema } from '../lib/validation';

const router = Router();

// GET /api/amenities
router.get('/', async (req: Request, res: Response) => {
  try {
    const { category, q, page = '1', limit = '100', active = 'true' } = req.query as Record<string,string>;
    const take = Math.min(parseInt(limit), 200);
    const skip = (parseInt(page) - 1) * take;
    const where: any = {};
    if (active !== 'all') where.active = active === 'true';
    if (category) {
      const cats = category.split(',').map((c: string) => c.trim()).filter(Boolean);
      where.category = cats.length === 1 ? cats[0] : { in: cats };
    }
    if (q) where.OR = [
      { name:        { contains: q, mode: 'insensitive' } },
      { address:     { contains: q, mode: 'insensitive' } },
      { description: { contains: q, mode: 'insensitive' } },
    ];

    const [items, total] = await prisma.$transaction([
      prisma.amenity.findMany({ where, skip, take, orderBy: { name: 'asc' } }),
      prisma.amenity.count({ where }),
    ]);
    return res.json({ items, total, page: parseInt(page), limit: take });
  } catch (err) {
    console.error('[GET /amenities]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/amenities/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const amenity = await prisma.amenity.findUnique({ where: { id: req.params.id } });
    if (!amenity) return res.status(404).json({ error: 'Not found' });
    return res.json(amenity);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/amenities — admin only
router.post('/', requireAuth, requireAdmin, validate(AmenitySchema), async (req: Request, res: Response) => {
  try {
    const amenity = await prisma.amenity.create({ data: { ...req.body, createdById: req.user!.sub } });
    return res.status(201).json(amenity);
  } catch (err) {
    console.error('[POST /amenities]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/amenities/:id — admin only
router.patch('/:id', requireAuth, requireAdmin, validate(AmenityUpdateSchema), async (req: Request, res: Response) => {
  try {
    const exists = await prisma.amenity.findUnique({ where: { id: req.params.id } });
    if (!exists) return res.status(404).json({ error: 'Not found' });
    const amenity = await prisma.amenity.update({ where: { id: req.params.id }, data: req.body });
    return res.json(amenity);
  } catch (err) {
    console.error('[PATCH /amenities]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/amenities/:id — admin only (soft delete)
router.delete('/:id', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const exists = await prisma.amenity.findUnique({ where: { id: req.params.id } });
    if (!exists) return res.status(404).json({ error: 'Not found' });
    await prisma.amenity.update({ where: { id: req.params.id }, data: { active: false } });
    return res.json({ message: 'Amenity deactivated' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/amenities/:id/hard — admin only (hard delete)
router.delete('/:id/hard', requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    await prisma.amenity.delete({ where: { id: req.params.id } });
    return res.json({ message: 'Amenity permanently deleted' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;