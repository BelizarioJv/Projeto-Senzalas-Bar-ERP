import { z } from "zod";
import { ComandaStatus } from "@prisma/client";
export const ComandaIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});
export const ComandaItemIdParamsSchema = ComandaIdParamsSchema.extend({
    itemId: z.coerce.number().int().positive(),
});
export const OpenComandaRequestSchema = z.object({
    barTableId: z.number().int().positive(),
});
export const AddComandaItemRequestSchema = z.object({
    productId: z.number().int().positive(),
    quantity: z.number().int().positive(),
});
export const ComandaListQuerySchema = z.object({
    barTableId: z.coerce.number().int().positive().optional(),
    status: z.nativeEnum(ComandaStatus).optional(),
});
export const ComandaItemResponseSchema = z.object({
    id: z.number().int().positive(),
    comandaId: z.number().int().positive(),
    productId: z.number().int().positive(),
    productName: z.string(),
    quantity: z.number().int().positive(),
    unitPrice: z.union([z.number(), z.string()]),
    subtotal: z.union([z.number(), z.string()]),
    cancelledAt: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
});
export const ComandaResponseSchema = z.object({
    id: z.number().int().positive(),
    barTableId: z.number().int().positive(),
    status: z.nativeEnum(ComandaStatus),
    total: z.union([z.number(), z.string()]),
    openedAt: z.string(),
    closedAt: z.string().nullable(),
    createdAt: z.string(),
    updatedAt: z.string(),
});
export const ComandaDetailsResponseSchema = ComandaResponseSchema.extend({
    barTable: z.object({
        id: z.number().int().positive(),
        number: z.number().int().positive(),
        capacity: z.number().int().positive(),
    }),
    items: ComandaItemResponseSchema.array(),
});
export const ComandaListResponseSchema = z.object({
    data: ComandaDetailsResponseSchema.array(),
});
