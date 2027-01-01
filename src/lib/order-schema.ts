import { z } from "zod";

export const orderSchema = z.object({
  items: z
    .array(z.object({ productId: z.string().max(64), sizeId: z.string().min(1).max(64), qty: z.number().int().min(1).max(20) }))
    .min(1, "Your bag is empty")
    .max(50),
  couponCode: z.string().trim().max(40).optional(),
  area: z.enum(["inside", "outside"]),
  name: z.string().trim().min(2, "Please enter your name").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^(?:\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladeshi mobile number, e.g. 01712345678"),
  email: z.string().trim().email("Enter a valid email, or leave it empty").max(200).optional(),
  address: z.string().trim().min(5, "Please enter your full address").max(500),
  note: z.string().trim().max(500).optional(),
});
export type OrderInput = z.infer<typeof orderSchema>;

export const emailSchema = z.object({ email: z.string().trim().email("Enter a valid email").max(255) });
