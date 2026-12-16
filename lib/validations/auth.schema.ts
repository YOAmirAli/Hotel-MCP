import { z } from 'zod'

/** SRS FR-01: passwords have at least 8 characters. */
export const PASSWORD_MIN_LENGTH = 8
export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `Password must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(128, 'Password is too long')

export const loginSchema = z.object({
  email: z.string().email('Please enter a valid e-mail'),
  // No length rule at login: older accounts may have shorter passwords.
  password: z.string().min(1, 'Password is required'),
  role: z.enum(['guest', 'staff', 'admin', 'hotel_manager', 'receptionist']).optional(),
})

export const registerSchema = z.object({
  email: z.string().email('Please enter a valid e-mail'),
  password: passwordSchema,
  firstName: z.string().trim().min(1, 'First name is required').max(100),
  lastName: z.string().trim().min(1, 'Last name is required').max(100),
  phone: z.string().optional(),
  // Public signup creates guests and receptionists only. Managers come from hotel
  // registration, staff from their manager, and there is one admin.
  role: z.enum(['guest', 'receptionist'], { message: 'You can only sign up as a guest or receptionist' }).default('guest'),
  adminSecurityKey: z.string().optional(),
})

export const hotelRegistrationSchema = z.object({
  email: z.string().email(),
  password: passwordSchema,
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  hotelName: z.string().min(2).max(200),
  address: z.string().min(5).max(500),
  city: z.string().min(2).max(100),
  country: z.string().min(2).max(100),
  phone: z.string().max(20).optional(),
  description: z.string().max(2000).optional(),
  hasDining: z.boolean().optional(),
  diningFacilities: z.array(z.string()).optional(),
  hasSpa: z.boolean().optional(),
  spaServices: z.array(z.string()).optional(),
})

export const reviewRegistrationSchema = z.object({
  status: z.enum(['approved', 'rejected']),
  adminNotes: z.string().max(1000).optional(),
})

export const hotelProfileSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  description: z.string().max(5000).optional(),
  address: z.string().min(3).max(500).optional(),
  city: z.string().min(2).max(100).optional(),
  country: z.string().min(2).max(100).optional(),
  phone: z.string().max(30).optional(),
  email: z.string().email().optional().or(z.literal('')),
  website: z.string().optional().or(z.literal('')),
  facebook: z.string().optional().or(z.literal('')),
  instagram: z.string().optional().or(z.literal('')),
  twitter: z.string().optional().or(z.literal('')),
  whatsapp: z.string().optional().or(z.literal('')),
  services: z.array(z.string()).optional(),
  imageUrl: z.string().optional().or(z.literal('')),
  hasDining: z.boolean().optional(),
  diningFacilities: z.array(z.string()).optional(),
  hasSpa: z.boolean().optional(),
  spaServices: z.array(z.string()).optional(),
  status: z.enum(['pending_profile', 'active', 'approved', 'suspended', 'pending']).optional(),
})

export const roomTypeSchema = z.object({
  hotelId: z.number().int().positive().optional(),
  name: z.string().min(1).max(100),
  description: z.string().max(2000).optional(),
  basePrice: z.number().positive(),
  capacity: z.number().int().min(1).max(20).default(2),
  amenities: z.array(z.string()).optional(),
  imageUrl: z.string().url().optional().or(z.literal('')),
})

export const roomSchema = z.object({
  roomTypeId: z.number().int().positive(),
  roomNumber: z.string().min(1).max(10),
  floor: z.number().int().min(0),
  status: z.enum(['available', 'occupied', 'cleaning', 'maintenance']).default('available'),
})

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
export type HotelRegistrationInput = z.infer<typeof hotelRegistrationSchema>
export type RoomTypeInput = z.infer<typeof roomTypeSchema>
export type RoomInput = z.infer<typeof roomSchema>
