import { z } from 'zod';

const AMENITY_CATEGORIES = [
  'synagogue','kosher_restaurant','kosher_grocery','jewish_school',
  'mikveh','jewish_center','accommodation','cemetery','bakery','butcher',
] as const;

export const RegisterSchema = z.object({
  firstName: z.string().min(1).max(50).trim(),
  lastName:  z.string().min(1).max(50).trim(),
  email:     z.string().email().toLowerCase(),
  password:  z.string()
    .min(8, 'At least 8 characters')
    .regex(/[A-Z]/, 'At least one uppercase letter')
    .regex(/[0-9]/, 'At least one number'),
});

export const LoginSchema = z.object({
  email:    z.string().email().toLowerCase(),
  password: z.string().min(1),
});

export const ForgotPasswordSchema = z.object({ email: z.string().email().toLowerCase() });

export const ResetPasswordSchema = z.object({
  token:    z.string().min(1),
  password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
});

export const AmenitySchema = z.object({
  name:               z.string().min(1).max(200),
  category:           z.enum(AMENITY_CATEGORIES),
  address:            z.string().min(1),
  lat:                z.number(),
  lng:                z.number(),
  phone:              z.string().optional(),
  website:            z.string().url().optional().or(z.literal('')),
  description:        z.string().optional(),
  imageUrl:           z.string().url().optional().or(z.literal('')),
  tags:               z.array(z.string()).default([]),
  rating:             z.number().min(0).max(5).optional(),
  reviewCount:        z.number().int().min(0).optional(),
  denomination:       z.string().optional(),
  rabbi:              z.string().optional(),
  services:           z.array(z.string()).default([]),
  certificationBody:  z.string().optional(),
  certificationLevel: z.string().optional(),
  cuisine:            z.string().optional(),
  priceRange:         z.string().optional(),
  hours:              z.record(z.string()).optional(),
  active:             z.boolean().default(true),
});

export const AmenityUpdateSchema = AmenitySchema.partial();

export const EventSchema = z.object({
  title:       z.string().min(1).max(200),
  description: z.string().min(1),
  date:        z.string().datetime(),
  time:        z.string().min(1),
  location:    z.string().min(1),
  amenityId:   z.string().optional(),
  category:    z.string().min(1),
  imageUrl:    z.string().url().optional().or(z.literal('')),
  active:      z.boolean().default(true),
});

export const EventUpdateSchema = EventSchema.partial();

export const UpdateUserSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName:  z.string().min(1).max(50).optional(),
  role:      z.enum(['USER', 'ADMIN']).optional(),
  active:    z.boolean().optional(),
});
