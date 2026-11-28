import { registry } from "../registry.js";
import { AddComandaItemRequestSchema, ComandaDetailsResponseSchema, ComandaIdParamsSchema, ComandaItemIdParamsSchema, ComandaListQuerySchema, ComandaListResponseSchema, OpenComandaRequestSchema, } from "../schemas/ComandaRequestSchema.js";
registry.registerPath({
    method: "get",
    path: "/comandas/",
    tags: ["Comandas"],
    summary: "Listar comandas",
    request: { query: ComandaListQuerySchema },
    responses: {
        200: {
            description: "Comandas filtradas.",
            content: { "application/json": { schema: ComandaListResponseSchema } },
        },
        400: { description: "Filtros inválidos." },
        401: { description: "Usuário não autenticado." },
    },
});
registry.registerPath({
    method: "post",
    path: "/comandas/",
    tags: ["Comandas"],
    summary: "Abrir comanda em uma mesa",
    request: {
        body: {
            content: {
                "application/json": { schema: OpenComandaRequestSchema },
            },
        },
    },
    responses: {
        201: {
            description: "Comanda aberta.",
            content: { "application/json": { schema: ComandaDetailsResponseSchema } },
        },
        400: { description: "Dados inválidos." },
        401: { description: "Usuário não autenticado." },
        404: { description: "Mesa não encontrada ou inativa." },
        409: { description: "A mesa já possui uma comanda aberta." },
    },
});
registry.registerPath({
    method: "get",
    path: "/comandas/{id}",
    tags: ["Comandas"],
    summary: "Consultar comanda e itens",
    request: { params: ComandaIdParamsSchema },
    responses: {
        200: {
            description: "Detalhes da comanda.",
            content: { "application/json": { schema: ComandaDetailsResponseSchema } },
        },
        400: { description: "ID inválido." },
        401: { description: "Usuário não autenticado." },
        404: { description: "Comanda não encontrada." },
    },
});
registry.registerPath({
    method: "post",
    path: "/comandas/{id}/items",
    tags: ["Comandas"],
    summary: "Adicionar produto à comanda",
    request: {
        params: ComandaIdParamsSchema,
        body: {
            content: {
                "application/json": { schema: AddComandaItemRequestSchema },
            },
        },
    },
    responses: {
        201: {
            description: "Item adicionado e estoque atualizado.",
            content: { "application/json": { schema: ComandaDetailsResponseSchema } },
        },
        400: { description: "Dados inválidos ou estoque insuficiente." },
        401: { description: "Usuário não autenticado." },
        404: { description: "Comanda ou produto não encontrado." },
        409: { description: "A comanda não está aberta." },
    },
});
registry.registerPath({
    method: "delete",
    path: "/comandas/{id}/items/{itemId}",
    tags: ["Comandas"],
    summary: "Remover item da comanda",
    request: { params: ComandaItemIdParamsSchema },
    responses: {
        200: {
            description: "Item cancelado e estoque devolvido.",
            content: { "application/json": { schema: ComandaDetailsResponseSchema } },
        },
        400: { description: "Parâmetros inválidos." },
        401: { description: "Usuário não autenticado." },
        404: { description: "Comanda ou item não encontrado." },
        409: { description: "A comanda não está aberta." },
    },
});
registry.registerPath({
    method: "post",
    path: "/comandas/{id}/close",
    tags: ["Comandas"],
    summary: "Fechar comanda",
    request: { params: ComandaIdParamsSchema },
    responses: {
        200: {
            description: "Comanda fechada.",
            content: { "application/json": { schema: ComandaDetailsResponseSchema } },
        },
        400: { description: "A comanda está vazia." },
        401: { description: "Usuário não autenticado." },
        404: { description: "Comanda não encontrada." },
        409: { description: "A comanda não está aberta." },
    },
});
registry.registerPath({
    method: "post",
    path: "/comandas/{id}/cancel",
    tags: ["Comandas"],
    summary: "Cancelar comanda aberta",
    request: { params: ComandaIdParamsSchema },
    responses: {
        200: {
            description: "Comanda cancelada e estoque devolvido.",
            content: { "application/json": { schema: ComandaDetailsResponseSchema } },
        },
        400: { description: "ID inválido." },
        401: { description: "Usuário não autenticado." },
        404: { description: "Comanda não encontrada." },
        409: { description: "Só é possível cancelar comandas abertas." },
    },
});
