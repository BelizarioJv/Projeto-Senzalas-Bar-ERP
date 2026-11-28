import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { prisma } from "@/database/prisma.js";
import { tableRouter } from "@/routes/tableRoutes.js";
import {
  authenticatedRequest,
  createAuthenticatedApp,
  testJwtSecret,
} from "../../helpers/authenticatedApp.js";

vi.mock("@/database/prisma.js", () => ({
  prisma: {
    barTable: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

const app = createAuthenticatedApp("/tables", tableRouter);

//Testes de integração para as rotas relacionadas às mesas
describe("table routes", () => {
  beforeEach(() => {
    process.env.JWT_SECRET = testJwtSecret;
    vi.clearAllMocks();
  });

  it("lists tables ordered by their number", async () => {
    vi.mocked(prisma.barTable.findMany).mockResolvedValue([] as never);

    const response = await authenticatedRequest(app).get("/tables");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ data: [] });
    expect(prisma.barTable.findMany).toHaveBeenCalledWith({
      orderBy: { number: "asc" },
    });
  });

  it("returns a table by ID", async () => {
    const table = { id: 1, number: 4, capacity: 6, isActive: true };
    vi.mocked(prisma.barTable.findUnique).mockResolvedValue(
      table as never,
    );

    const response = await authenticatedRequest(app).get("/tables/1");

    expect(response.status).toBe(200);
    expect(response.body).toEqual(table);
    expect(prisma.barTable.findUnique).toHaveBeenCalledWith({
      where: { id: 1 },
    });
  });

  it("returns 404 for a table that does not exist", async () => {
    vi.mocked(prisma.barTable.findUnique).mockResolvedValue(null);

    const response = await authenticatedRequest(app).get("/tables/999");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ message: "Mesa não encontrada." });
  });

  it("rejects invalid table IDs", async () => {
    const response = await authenticatedRequest(app).get("/tables/abc");

    expect(response.status).toBe(400);
    expect(prisma.barTable.findUnique).not.toHaveBeenCalled();
  });

  it("creates a table with the default capacity", async () => {
    const table = { id: 2, number: 8, capacity: 4, isActive: true };
    vi.mocked(prisma.barTable.create).mockResolvedValue(table as never);

    const response = await authenticatedRequest(app)
      .post("/tables")
      .send({ number: 8 });

    expect(response.status).toBe(201);
    expect(response.body).toEqual(table);
    expect(prisma.barTable.create).toHaveBeenCalledWith({
      data: { number: 8, capacity: 4 },
    });
  });

  it("rejects invalid table data without writing to the database", async () => {
    const response = await authenticatedRequest(app)
      .post("/tables")
      .send({ number: 0, capacity: 0 });

    expect(response.status).toBe(400);
    expect(prisma.barTable.create).not.toHaveBeenCalled();
  });

  it("returns a conflict when the table number is already in use", async () => {
    vi.mocked(prisma.barTable.create).mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError("Unique constraint failed", {
        code: "P2002",
        clientVersion: "test",
      }),
    );

    const response = await authenticatedRequest(app)
      .post("/tables")
      .send({ number: 8 });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      message: "Já existe uma mesa com esse número.",
    });
  });

  it("updates a table and can deactivate it without deleting its record", async () => {
    const table = { id: 2, number: 8, capacity: 6, isActive: false };
    vi.mocked(prisma.barTable.update).mockResolvedValue(table as never);

    const response = await authenticatedRequest(app)
      .patch("/tables/2")
      .send({ capacity: 6, isActive: false });

    expect(response.status).toBe(200);
    expect(response.body).toEqual(table);
    expect(prisma.barTable.update).toHaveBeenCalledWith({
      where: { id: 2 },
      data: { capacity: 6, isActive: false },
    });
  });

  it("rejects empty table updates", async () => {
    const response = await authenticatedRequest(app)
      .patch("/tables/2")
      .send({});

    expect(response.status).toBe(400);
    expect(prisma.barTable.update).not.toHaveBeenCalled();
  });
});
