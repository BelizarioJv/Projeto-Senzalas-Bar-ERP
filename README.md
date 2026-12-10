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

### 🪑 Gestão de Mesas

- Cadastro de mesas com número e capacidade
- Visualização do status da mesa: ativa, inativa ou em atendimento
- Controle das mesas disponíveis para abertura de comandas
- Ativação e desativação de mesas cadastradas
- Acesso direto à comanda aberta de cada mesa

### 🧾 Gestão de Comandas

- Abertura de comandas vinculadas às mesas
- Controle dos itens consumidos em cada atendimento
- Acompanhamento de quantidade, preço unitário e subtotal dos itens
- Cálculo automático do total da comanda
- Cancelamento de itens
- Consulta de comandas abertas, fechadas e canceladas
- Encerramento e pagamento das comandas
- Atualização automática do estoque nas movimentações relacionadas às comandas
- Histórico completo com data de abertura e fechamento

### 📊 Relatórios

- Relatório de vendas por período
- Relatório de compras por período
- Relatório financeiro com receita, despesas e lucro líquido
- Relatório dos produtos mais vendidos
- Relatório de posição de estoque
- Alerta de produtos com estoque baixo
- Relatório de comandas por status e período
- Relatório por mesa com quantidade de comandas e faturamento fechado
- Exportação dos relatórios em PDF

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

- Node.js 22
- Express 5
- TypeScript 5
- Prisma ORM
- PostgreSQL
- REST API
- Zod
- JWT
- bcryptjs
- Helmet
- CORS
- Express Rate Limit
- Swagger UI e OpenAPI
- Mercado Pago SDK
- AWS SDK para S3
- Multer
- node-cron
- Vitest e Supertest
- Docker

### Frontend

- Next.js 16
- React 18
- TypeScript 5
- Tailwind CSS 4
- Axios
- TanStack React Query
- React Hook Form
- shadcn/ui
- Radix UI
- Recharts
- jsPDF e jsPDF-AutoTable
- Lucide React
- Sonner
- next-themes

### Banco de Dados

- PostgreSQL
- Prisma Migrate

### Infraestrutura e DevOps

- Docker e Docker Compose
- Nginx
- AWS S3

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

O sistema utiliza relacionamentos entre usuários, clientes, fornecedores,
produtos, compras, vendas, mesas, comandas e movimentações de estoque.

### Principais entidades

- **User:** usuário responsável pelas operações realizadas no sistema.
- **Customer:** cliente cadastrado e seu saldo devedor.
- **Supplier:** fornecedor e dados comerciais utilizados nas compras.
- **BarTable:** mesa, número, capacidade e situação de ativação.
- **Comanda:** atendimento vinculado a uma mesa, com status, total e datas de abertura e fechamento.
- **ComandaItem:** item consumido em uma comanda, com quantidade, preço unitário e subtotal.
- **Product:** produto, categoria, unidade de medida, preços, estoque atual e mínimo e imagens.
- **Purchase:** compra realizada, fornecedor, forma de pagamento e usuário responsável.
- **PurchaseProduct:** relacionamento entre compra e produto, com quantidade e valor.
- **Sale:** venda realizada, cliente, forma e status do pagamento, descontos e usuário responsável.
- **SaleProducts:** relacionamento entre venda e produto, com quantidade, preço e subtotal.
- **StockMovement:** entrada, saída ou ajuste de estoque associado aos produtos e às operações realizadas.

### Principais relacionamentos

- Um usuário pode registrar compras, vendas e produtos.
- Um cliente pode estar associado a várias vendas.
- Um fornecedor pode estar associado a várias compras.
- Uma mesa pode possuir várias comandas ao longo do tempo.
- Uma comanda pertence a uma mesa e contém vários itens de consumo.
- Uma compra contém vários produtos e atualiza o estoque.
- Uma venda contém vários produtos e atualiza o estoque.
- Produtos podem participar de compras, vendas, comandas e movimentações de estoque.
- Movimentações de estoque podem estar associadas a uma compra, venda, comanda ou ajuste manual.

Os relacionamentos e tipos de dados são modelados com Prisma ORM e persistidos
no PostgreSQL.

---

## 🔌 Integrações

### Mercado Pago

- Geração de pagamentos PIX vinculados às vendas
- Identificação da venda por referência externa
- Uso de chave de idempotência para evitar cobranças duplicadas
- Recebimento de notificações por webhook
- Atualização do status da venda de acordo com o pagamento

### AWS S3

- Upload das imagens dos produtos
- Armazenamento das imagens com chaves organizadas por produto
- Validação dos formatos JPEG, PNG e WebP
- Geração temporária de URLs assinadas para leitura das imagens
- Exclusão das imagens vinculadas aos produtos

### Documentação da API

- Documentação interativa com Swagger UI
- Definição dos endpoints em OpenAPI
- Validação das requisições com Zod

### Infraestrutura

- PostgreSQL executado em rede interna no Docker Compose
- Duas instâncias do backend distribuídas pelo Nginx
- Balanceamento de carga com `least_conn`
- Serviços HTTP expostos no host exclusivamente pelo Nginx

---

## 🐳 Docker Compose e Nginx

O Compose padrão inicia PostgreSQL local, duas instâncias do backend e Nginx.
Em produção, o override desativa o banco local e aponta as instâncias do backend
para o RDS. Em ambos os casos, o Nginx é o único serviço HTTP publicado no host
e distribui as requisições entre as instâncias do backend usando `least_conn`.

```text
Desenvolvimento: Aplicação → Nginx → backend / backend-replica → PostgreSQL local
Produção:        Aplicação → Nginx → backend / backend-replica → Amazon RDS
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

No Compose padrão, o PostgreSQL e os backends ficam saudáveis antes de iniciar
os serviços dependentes. A tarefa diária que verifica as cobranças mensais roda
somente na instância `backend`, evitando execução duplicada pela réplica.
No perfil local, o Compose configura a URL do banco para o serviço `database`,
usando as credenciais `POSTGRES_*` do arquivo `ERP/.env`.

O rate limiter da API ainda mantém contadores em memória por instância; assim,
os limites não são globais quando há mais de uma réplica. Para produção, use
um armazenamento compartilhado para o rate limiter (por exemplo, Redis) e
avalie como executar tarefas agendadas em apenas um processo.

### Usar PostgreSQL no Amazon RDS

O Prisma conecta ao RDS por meio de `DATABASE_URL`; o AWS SDK não é usado para
acessar o banco. No arquivo `ERP/.env` (ignorado pelo Git), configure a URL com
o endpoint, o banco e as credenciais do RDS:

```env
DATABASE_URL=postgresql://USUARIO:SENHA_CODIFICADA@ENDPOINT_RDS:5432/NOME_BANCO?schema=public&sslmode=require
```

Codifique caracteres especiais da senha conforme a codificação de URL. Na AWS,
mantenha o RDS em uma subnet privada e permita a porta 5432 no Security Group do
RDS somente a partir do Security Group da EC2. O override de produção usa essa
URL para as duas instâncias do backend e para as migrations, sem iniciar o
PostgreSQL local do Compose.

Com o `DATABASE_URL` configurado e os certificados TLS disponíveis em
`ERP/certs/`, aplique as migrations e inicie os serviços:

```bash
docker compose -f docker-compose.yml -f docker-compose.prod.yml --profile migration run --rm migrate
docker compose -f docker-compose.yml -f docker-compose.prod.yml up --build -d
```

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

### 🧾 Integração com NFC-e

- Entrada de produtos por meio da leitura e importação de notas fiscais de consumidor eletrônica (NFC-e)
- Integração das vendas com a emissão de NFC-e

---

## 💡 Aprendizados

Este projeto marca um ponto decisivo na minha trajetória como desenvolvedor, reunindo conceitos de backend, frontend, banco de dados e regras de negócio em uma aplicação voltada para resolver problemas reais.

Durante o desenvolvimento, aprofundei meus conhecimentos em arquitetura de software, APIs REST, ORM, bancos de dados relacionais, validação de dados, integração entre frontend e backend e na construção de sistemas escaláveis e robustos.

## Para mim, este projeto tem um significado especial: ele evidencia minha evolução. O que antes era apenas uma ideia distante, quando eu ainda aprendia HTML, hoje se transformou em um sistema completo, onde enfrento desafios muito maiores e mais complexos. É uma prova concreta de como dedicação e aprendizado contínuo podem transformar imaginação em realidade.

### 👨‍💻 Desenvolvido por

João Victor Belizário
