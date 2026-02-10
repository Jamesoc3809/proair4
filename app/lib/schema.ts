import { z } from "zod";

export const CustomerSchema = z.object({
  companyName: z.string().min(1, "Company Name is required"),
  contactName: z.string().min(1, "Contact Name is required"),
  phone: z.string().min(1, "Phone is required"),
  email: z.string().email("Valid email required"),
  deliveryAddress: z.string().min(1, "Delivery address is required"),
  deliveryDate: z.string().min(1, "Delivery date is required"),
  poNumber: z.string().min(1, "P.O. Number is required"),
  notes: z.string().optional().default("")
});

export const LineSchema = z.object({
  sku: z.string(),
  category: z.string(),
  productName: z.string(),
  packingType: z.string(),
  packQty: z.string(),
  qty: z.number().int().positive()
});

export const SubmitSchema = z.object({
  customer: CustomerSchema,
  lines: z.array(LineSchema).min(1, "Add at least one item with a quantity"),
});

export type SubmitPayload = z.infer<typeof SubmitSchema>;
