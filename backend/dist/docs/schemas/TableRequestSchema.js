import { z } from "zod";
//Schemas para validação de dados relacionados às mesas
export const TableIdParamsSchema = z.object({
    id: z.coerce.number().int().positive(),
});
export const TableRequestSchema = z.object({
    number: z.number().int().positive(),
    capacity: z.number().int().positive().default(4),
});
export const UpdateTableRequestSchema = z
    .object({
    number: z.number().int().positive().optional(),
    capacity: z.number().int().positive().optional(),
    isActive: z.boolean().optional(),
})
    .refine((data) => Object.keys(data).length > 0, {
    message: "Informe ao menos um campo para atualizar.",
});
export const TableResponseSchema = z.object({
    id: z.number().int().positive(),
    number: z.number().int().positive(),
    capacity: z.number().int().positive(),
    isActive: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
});
export const TableListResponseSchema = z.object({
    data: TableResponseSchema.array(),
});
