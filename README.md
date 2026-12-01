# 🍻 Senzalas Bar

Sistema de gestão para bar desenvolvido para atender às necessidades reais do bar da minha família. O projeto foi criado com o objetivo de aplicar conhecimentos de desenvolvimento Full Stack, modelagem de banco de dados, arquitetura de software e construção de aplicações escaláveis.

---

## 🚀 Visão Geral

O Senzalas Bar é uma aplicação de gerenciamento que permite controlar produtos, clientes , fornecedores, compras, vendas e movimentações de estoque de forma organizada e eficiente.

Além de resolver um problema real de negócio, o projeto serve como laboratório para aprofundamento em tecnologias modernas do ecossistema JavaScript e TypeScript.

---

## ✨ Funcionalidades

### 📦 Gestão de Produtos

- Cadastro de produtos
- Controle de preços de custo e venda
- Controle de estoque mínimo
- Ativação e inativação de produtos
- Organização por categorias

### 🏷️ Gestão de Clientes

- Cadastro de clientes
- Associaçao a saldo devedor ao cliente

### 🚚 Gestão de Fornecedores

- Cadastro de fornecedores
- Informações de contato
- Histórico de compras

### 🛒 Gestão de Compras

- Registro de compras
- Associação de fornecedor
- Registro de múltiplos produtos por compra
- Atualização automática do estoque
- Histórico completo de movimentações

### 💰 Gestão de Vendas

- Registro de vendas
- Controle de itens vendidos
- Aplicação de descontos
- Registro da forma de pagamento

### 📊 Dashboard

- Total de produtos cadastrados
- Produtos com estoque baixo
- Total de vendas do dia
- Total de vendas do mês

### 📈 Controle de Estoque

- Movimentações de entrada
- Movimentações de saída
- Ajustes de estoque
- Histórico completo das alterações

---

## 🧠 Tecnologias Utilizadas

### Backend

- Node.js
- Express
- TypeScript
- Prisma ORM
- PostgreSQL
- Zod
- REST API
- JWT token
- Docker

### Frontend

- Next.js
- React
- TypeScript
- TailwindCSS
- Axios
- TanStack Query
- React Hook Form

### Banco de Dados

- PostgreSQL

---

## 🏗️ Arquitetura

O backend segue uma arquitetura organizada por responsabilidades:

```text
src/
├── controllers/
├── database/
├── errors/
├── middlewares/
├── routes/
├── schemas/
├── services/
└── utils/
```

### Principais conceitos aplicados

- Programação Orientada a Objetos (POO)
- Arquitetura em Camadas
- Validação de Dados
- Tratamento Centralizado de Erros
- Transações com Prisma
- Relacionamentos entre entidades
- Boas práticas REST

---

## 🗄️ Modelagem do Sistema

Principais entidades:

- User
- Customer
- Product
- Category
- Supplier
- Purchase
- PurchaseProduct
- Sale
- SaleItem
- StockMovement

Relacionamentos modelados utilizando Prisma ORM e PostgreSQL.

---
## 🐳 Docker Compose e Nginx

O Compose do ERP inicia PostgreSQL, duas instâncias do backend e o Nginx. O
Nginx é o único serviço HTTP publicado no host e distribui as requisições entre
as instâncias do backend usando `least_conn`.

```text
Aplicação web → localhost:8080 → Nginx → backend / backend-replica
                                      └→ PostgreSQL (usado pelos backends)
```

Na pasta `ERP`, copie os arquivos `.env.example` para `.env`, configure os
valores locais e aplique as migrations antes de iniciar os serviços:

```bash
docker compose up -d database
docker compose --profile migration run --rm migrate
docker compose up --build -d
```

A API continua acessível em `http://localhost:8080`, então o endereço local do
frontend não precisa mudar. A documentação Swagger fica em
`http://localhost:8080/api-docs`. Para encerrar os containers, use
`docker compose down`; os dados do PostgreSQL permanecem no volume nomeado.
O PostgreSQL fica somente na rede interna do Compose; para inspecioná-lo, use
`docker compose exec database psql -U "$POSTGRES_USER" "$POSTGRES_DB"`.

O Compose espera o PostgreSQL e os backends ficarem saudáveis antes de iniciar
os serviços dependentes. A tarefa diária que verifica as cobranças mensais roda
somente na instância `backend`, evitando execução duplicada pela réplica.
Dentro dos containers, o Compose substitui a URL local do banco pela conexão ao
serviço `database`, usando as credenciais `POSTGRES_*` do arquivo `ERP/.env`.

O rate limiter da API ainda mantém contadores em memória por instância; assim,
os limites não são globais quando há mais de uma réplica. Para produção, use
um armazenamento compartilhado para o rate limiter (por exemplo, Redis) e
avalie como executar tarefas agendadas em apenas um processo.

### Publicação e autenticação em produção

- CI valida lint, tipos, testes do backend e builds. Push em `dev` aplica
  migrations e publica no serviço de staging; push em `main` aplica migrations
  de produção e publica a aplicação. Configure no GitHub os secrets
  `RENDER_STAGING_DEPLOY_HOOK`, `RENDER_DEPLOY_HOOK`, `VERCEL_TOKEN`,
  `VERCEL_ORG_ID` e `VERCEL_PROJECT_ID`, além da variável `STAGING_API_URL`.
  Configure também `PRODUCTION_API_URL` como variável do repositório. O deploy
  do front aguarda o health check do backend no mesmo ambiente.
  Não disponibilize a URL/credencial privada do banco ao GitHub Actions.
- Configure no backend de cada ambiente `JWT_SECRET` (mínimo de 32 caracteres),
  `DATABASE_URL`, `CORS_ORIGINS` com as origens HTTPS exatas do front-end e
  `COOKIE_DOMAIN` com o domínio raiz compartilhado (por exemplo,
  `.exemplo.com`) e `NODE_ENV=production`. A sessão permanece host-only; o
  domínio do cookie CSRF permite que o front-end nos subdomínios o leia. No
  provedor do banco, permita conexões somente pela rede privada/allowlist da
  aplicação. Configure também `NEXT_PUBLIC_API_URL` na Vercel para a API HTTPS.
  No Render, configure o build para `npm ci && npm run build`, o start para
  `npm start` e desative a tarefa embutida com
  `ENABLE_MONTHLY_BILLING_JOB=false` se houver mais de uma instância; nesse
  cenário, execute a tarefa por um worker/agendador único. Em cada serviço do
  Render, configure `DATABASE_URL` na rede privada e o Pre-Deploy Command como
  `npm run migrate:deploy`; o Render só promove a versão se as migrations
  passarem. Nunca use `.env` local como armazenamento de segredos da hospedagem.
- Para pagamentos Pix da tela de vendas, configure no backend
  `MERCADO_PAGO_ACCESS_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET` e
  `MERCADO_PAGO_WEBHOOK_URL`. A URL deve ser pública e, em produção, HTTPS,
  terminando em `/payments/webhook` (por exemplo,
  `https://api.exemplo.com/payments/webhook`). Gere o segredo em Webhooks nas
  configurações da aplicação do Mercado Pago. O backend cria um pagamento Pix
  vinculado à venda, mostra QR Code/código copia e cola e só muda o estado de
  `PENDENTE` para `PAGO_PIX` após validar a assinatura da notificação e
  confirmar o pagamento consultando a API do Mercado Pago. Aplique a migration
  antes de iniciar a versão com essa integração.
- Para as cobranças mensais por WhatsApp, configure `ZAPI_INSTANCE_ID`,
  `ZAPI_TOKEN` e `ZAPI_CLIENT_TOKEN` no ambiente do backend. A rotina consulta
  clientes com saldo devedor positivo e roda às 9h de São Paulo no quinto dia
  útil (considerando dias de segunda a sexta, sem calendário de feriados). O
  endpoint manual `POST /apiBilling/send-debt-reminders` exige autenticação.
- O login grava a sessão em cookie `HttpOnly` e usa um cookie CSRF separado
  para operações que alteram dados. Use domínios próprios sob o mesmo site
  (por exemplo, `app.exemplo.com` e `api.exemplo.com`) para evitar bloqueio de
  cookies de terceiros por navegadores. Valide login, expiração e mutações
  protegidas por CSRF nos navegadores suportados.
- Para o Compose com TLS, obtenha certificados válidos fora do repositório e
  coloque `fullchain.pem` e `privkey.pem` em `ERP/certs/` (diretório ignorado
  pelo Git). Inicie com
  `docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d`.
  O override publica apenas as portas TLS/redirect do Nginx; o serviço de banco
  não publica porta no host.
- Antes de cada release, gere e retenha um backup do banco. Em staging, restaure
  periodicamente esse backup em uma base descartável, aplique migrations e
  valide os fluxos críticos. Em produção, monitore `/health/ready`, logs e
  alertas após o deploy. Faça rollback da aplicação somente se a migration for
  compatível com a versão anterior; migrations destrutivas exigem um plano de
  recuperação específico e restauração validada.
- Proteja os environments `staging` e `production` no GitHub; exija aprovação
  manual para `production`. Só aprove após o deploy de `dev`, smoke test de
  readiness e testes dos fluxos críticos na URL de staging. Antes da migration
  de produção, confirme o backup recente e o procedimento de restauração.

### Segurança da API

O backend aplica cabeçalhos de segurança com Helmet, limita a API a 300 requisições
por IP a cada 15 minutos e limita tentativas malsucedidas de login a 10 no mesmo
período. Em produção com múltiplas instâncias, configure um armazenamento
compartilhado para o rate limiter.

Configure `CORS_ORIGINS` no ambiente do backend como uma lista separada por
vírgulas de origens confiáveis, sem barra final, por exemplo:

```env
CORS_ORIGINS=https://app.exemplo.com,https://delivery.exemplo.com
```

Sem essa variável, somente as origens locais `localhost:3000` e `localhost:3001`
são permitidas. CORS restringe o acesso de navegadores; não substitui autenticação
nem impede clientes que chamem a API diretamente. Os corpos JSON são limitados a
1 MB, e o upload de imagens aceita um arquivo de até 5 MB com limites adicionais
para campos e partes do formulário.

### Testes do backend

Os testes de integração HTTP ficam em `backend/tests/integration` e usam Vitest
com Supertest. Cobrem login e as rotas de vendas, compras, produtos e
fornecedores, incluindo validações, operações de estoque e respostas para
registros inexistentes. O Prisma é mockado, então não é necessário iniciar
PostgreSQL para executá-los.

```bash
cd backend
npm test
npm run test:watch
```


## 🎯 Objetivos do Projeto

- Aplicar conceitos de desenvolvimento Full Stack
- Consolidar conhecimentos em TypeScript
- Praticar modelagem de banco de dados relacional
- Construir APIs REST profissionais
- Desenvolver interfaces modernas com React e Next.js
- Criar uma solução utilizável em um cenário real

---

## 📈 Próximas Implementações

### 📊 
- Controle de mesas
- Pedidos vinculados às mesas
- cliente vinculados à mesa

### 🪑 Gestão de Mesas
- Controle de mesas
- Pedidos vinculados às mesas
- cliente vinculados à mesa

### 📊 Relatórios Avançados

- Produtos mais vendidos
- Faturamento por período
- Compras por fornecedor
- Evolução do estoque

### 📉 Dashboard Avançado

- Gráficos de vendas
- Indicadores financeiros
- Métricas operacionais

### 📱 Responsividade

- Interface otimizada para tablets
- Interface otimizada para dispositivos móveis

---

## 💡 Aprendizados

Este projeto marca um ponto decisivo na minha trajetória como desenvolvedor, reunindo conceitos de backend, frontend, banco de dados e regras de negócio em uma aplicação voltada para resolver problemas reais.

Durante o desenvolvimento, aprofundei meus conhecimentos em arquitetura de software, APIs REST, ORM, bancos de dados relacionais, validação de dados, integração entre frontend e backend e na construção de sistemas escaláveis e robustos.

Para mim, este projeto tem um significado especial: ele evidencia minha evolução. O que antes era apenas uma ideia distante, quando eu ainda aprendia HTML, hoje se transformou em um sistema completo, onde enfrento desafios muito maiores e mais complexos. É uma prova concreta de como dedicação e aprendizado contínuo podem transformar imaginação em realidade.
---

### 👨‍💻 Desenvolvido por

João Victor Belizário
