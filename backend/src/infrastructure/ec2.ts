import { Pool } from "pg";
import { Signer } from "@aws-sdk/rds-signer";

const host = process.env.DB_HOST!;
const port = Number(process.env.DB_PORT ?? 5432);
const user = process.env.DB_USER!;
const region = process.env.AWS_REGION!;

const signer = new Signer({
  hostname: host,
  port,
  username: user,
  region,
});

export const pool = new Pool({
  host,
  port,
  database: process.env.DB_NAME,
  user,

  // Gera um token novo quando uma conexão
  // precisar ser estabelecida.
  password: async () => signer.getAuthToken(),

  ssl: {
    rejectUnauthorized: true,
    // Configure o certificado CA da AWS
    // conforme o ambiente de execução.
  },

  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});
