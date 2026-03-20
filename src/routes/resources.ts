import { Router, Request, Response } from 'express';

const router = Router();

// Static kosher resources — no DB needed
const KOSHER_RESOURCES = [
  {
    id: 'res-001',
    title: 'Scroll K / Vaad HaKashrus',
    description: "Colorado's primary kosher certifying agency — search certified products and establishments.",
    url: 'https://www.scrollk.org',
    category: 'Certification',
  },
  {
    id: 'res-002',
    title: 'OU Kosher',
    description: "The world's largest kosher certification agency with a comprehensive product database.",
    url: 'https://www.oukosher.org',
    category: 'Certification',
  },
  {
    id: 'res-003',
    title: 'Jewish Colorado',
    description: 'The hub of Jewish community life in Colorado — programs, philanthropy, and connections.',
    url: 'https://www.jewishcolorado.org',
    category: 'Community',
  },
  {
    id: 'res-004',
    title: 'Denver Jewish News',
    description: 'Local Jewish news, events, and community stories from the Denver–Boulder region.',
    url: 'https://www.jewishnews.net',
    category: 'News',
  },
  {
    id: 'res-005',
    title: 'Laws of Kashrut Guide',
    description: 'A beginner-friendly guide to understanding kosher laws and practices.',
    url: 'https://www.chabad.org/library/article_cdo/aid/113395',
    category: 'Education',
  },
  {
    id: 'res-006',
    title: 'Kosher Denver Guide',
    description: 'Community-maintained guide to all kosher establishments in the Denver metro area.',
    url: 'https://www.scrollk.org/kosher-food-establishments/',
    category: 'Guides',
  },
];

// GET /api/resources/kosher
router.get('/kosher', (_req: Request, res: Response) => {
  res.json(KOSHER_RESOURCES);
});

export default router;
