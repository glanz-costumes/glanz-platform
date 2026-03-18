import { z } from 'zod';

// Review Schema
export const ReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  title: z.string().min(2).max(100).trim(),
  comment: z.string().min(10).max(1000).trim(),
  images: z.array(z.string().url()).max(2).optional(),
  orderId: z.string().uuid(),
  productId: z.string().uuid(),
});

// Order Item Schema
export const OrderItemSchema = z.object({
  product_id: z.string().uuid(),
  variant_id: z.string().uuid().or(z.string()).nullable().optional(),
  quantity: z.number().int().positive(),
  price: z.number().positive(),
  name: z.string(),
});

// Create Order Schema
export const CreateOrderSchema = z.object({
  items: z.array(OrderItemSchema).min(1),
  shipping_address_id: z.string().uuid(),
  idempotency_key: z.string().min(1).optional(), // Optional as it was recently added
  customer_notes: z.string().max(500).optional(),
  payment_method: z.string().min(1),
  coupon_id: z.string().uuid().optional(), // Added for Spin Wheel Coupons
});

// Address Schema
export const AddressSchema = z.object({
  full_name: z.string().min(2).max(100).trim(),
  phone_number: z.string().regex(/^[0-9]{10}$/, "Invalid phone number"),
  pincode: z.string().regex(/^[0-9]{6}$/, "Invalid pincode"),
  address_line1: z.string().min(5).max(255).trim(),
  address_line2: z.string().max(255).trim().optional(),
  city: z.string().min(2).max(100).trim(),
  state: z.string().min(2).max(100).trim(),
  is_default: z.boolean().optional().default(false),
});
