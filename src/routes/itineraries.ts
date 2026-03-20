import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';

const router = Router();
router.use(requireAuth);

const StopSchema = z.object({
  amenityId:   z.string().min(1),
  position:    z.number().int().min(0),
  notes:       z.string().optional(),
  arrivalTime: z.string().optional(),
  duration:    z.number().int().min(0).optional(),
});

const ItinerarySchema = z.object({
  name:  z.string().min(1).max(100).trim(),
  stops: z.array(StopSchema).min(1).max(20),
});

const ItineraryUpdateSchema = z.object({
  name:  z.string().min(1).max(100).trim().optional(),
  stops: z.array(StopSchema).min(1).max(20).optional(),
});

// GET /api/itineraries — list all itineraries for current user
router.get('/', async (req: Request, res: Response) => {
  try {
    const itineraries = await prisma.itinerary.findMany({
      where:   { userId: req.user!.sub },
      include: { stops: { orderBy: { position: 'asc' } } },
      orderBy: { updatedAt: 'desc' },
    });
    return res.json(itineraries);
  } catch (err) {
    console.error('[GET /itineraries]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/itineraries/:id
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const itinerary = await prisma.itinerary.findFirst({
      where:   { id: req.params.id, userId: req.user!.sub },
      include: { stops: { orderBy: { position: 'asc' } } },
    });
    if (!itinerary) return res.status(404).json({ error: 'Not found' });
    return res.json(itinerary);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/itineraries — create new itinerary
router.post('/', validate(ItinerarySchema), async (req: Request, res: Response) => {
  try {
    const { name, stops } = req.body;
    const itinerary = await prisma.itinerary.create({
      data: {
        userId: req.user!.sub,
        name,
        stops: {
          create: stops.map((s: any) => ({
            amenityId:   s.amenityId,
            position:    s.position,
            notes:       s.notes,
            arrivalTime: s.arrivalTime,
            duration:    s.duration,
          })),
        },
      },
      include: { stops: { orderBy: { position: 'asc' } } },
    });
    return res.status(201).json(itinerary);
  } catch (err) {
    console.error('[POST /itineraries]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /api/itineraries/:id — update name and/or replace stops
router.patch('/:id', validate(ItineraryUpdateSchema), async (req: Request, res: Response) => {
  try {
    const existing = await prisma.itinerary.findFirst({
      where: { id: req.params.id, userId: req.user!.sub },
    });
    if (!existing) return res.status(404).json({ error: 'Not found' });

    const { name, stops } = req.body;

    const itinerary = await prisma.$transaction(async (tx) => {
      // If stops provided, replace them entirely
      if (stops) {
        await tx.itineraryStop.deleteMany({ where: { itineraryId: req.params.id } });
        await tx.itineraryStop.createMany({
          data: stops.map((s: any) => ({
            itineraryId: req.params.id,
            amenityId:   s.amenityId,
            position:    s.position,
            notes:       s.notes,
            arrivalTime: s.arrivalTime,
            duration:    s.duration,
          })),
        });
      }
      return tx.itinerary.update({
        where:   { id: req.params.id },
        data:    { name: name ?? existing.name },
        include: { stops: { orderBy: { position: 'asc' } } },
      });
    });

    return res.json(itinerary);
  } catch (err) {
    console.error('[PATCH /itineraries]', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/itineraries/:id
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const existing = await prisma.itinerary.findFirst({
      where: { id: req.params.id, userId: req.user!.sub },
    });
    if (!existing) return res.status(404).json({ error: 'Not found' });
    await prisma.itinerary.delete({ where: { id: req.params.id } });
    return res.json({ message: 'Deleted' });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
