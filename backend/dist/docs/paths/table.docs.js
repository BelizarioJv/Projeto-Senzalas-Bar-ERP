import { registry } from "../registry.js";
import { TableIdParamsSchema, TableListResponseSchema, TableRequestSchema, TableResponseSchema, UpdateTableRequestSchema, } from "../schemas/TableRequestSchema.js";
registry.registerPath({
    method: "get",
    path: "/tables/",
    tags: ["Tables"],
    summary: "Listar mesas",
    responses: {
        200: {
            description: "Mesas ordenadas pelo número.",
            content: {
                "application/json": {
                    schema: TableListResponseSchema,
                },
            },
        },
        401: { description: "Usuário não autenticado." },
    },
});
registry.registerPath({
    method: "get",
    path: "/tables/{id}",
    tags: ["Tables"],
    summary: "Buscar mesa por ID",
    request: { params: TableIdParamsSchema },
    responses: {
        200: {
            description: "Mesa encontrada.",
            content: {
                "application/json": { schema: TableResponseSchema },
            },
        },
        400: { description: "ID inválido." },
        401: { description: "Usuário não autenticado." },
        404: { description: "Mesa não encontrada." },
    },
});
registry.registerPath({
    method: "post",
    path: "/tables/",
    tags: ["Tables"],
    summary: "Cadastrar mesa",
    request: {
        body: {
            content: {
                "application/json": { schema: TableRequestSchema },
            },
        },
    },
    responses: {
        201: {
            description: "Mesa cadastrada.",
            content: {
                "application/json": { schema: TableResponseSchema },
            },
        },
        400: { description: "Dados inválidos." },
        401: { description: "Usuário não autenticado." },
        409: { description: "Já existe uma mesa com esse número." },
    },
});
registry.registerPath({
    method: "patch",
    path: "/tables/{id}",
    tags: ["Tables"],
    summary: "Atualizar ou desativar mesa",
    request: {
        params: TableIdParamsSchema,
        body: {
            content: {
                "application/json": { schema: UpdateTableRequestSchema },
            },
        },
    },
    responses: {
        200: {
            description: "Mesa atualizada.",
            content: {
                "application/json": { schema: TableResponseSchema },
            },
        },
        400: { description: "ID ou dados inválidos." },
        401: { description: "Usuário não autenticado." },
        404: { description: "Mesa não encontrada." },
        409: { description: "Já existe uma mesa com esse número." },
    },
});
