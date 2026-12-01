# Amora — Controle Financeiro Pessoal

Aplicação local de controle financeiro para um único usuário, com interface em
React e API em Python/FastAPI. Os dados são persistidos em arquivos JSON
gerenciados exclusivamente pelo backend.

## Funcionalidades

- Dashboard mensal com saldo realizado, receitas recebidas, despesas pagas,
  valores previstos e despesas vencidas.
- Cadastro, edição, filtros e arquivamento de receitas e despesas.
- Categorias editáveis, com categorias iniciais para receitas e despesas.
- Orçamentos mensais por categoria, mostrando despesas pagas e pendentes
  separadamente.
- Metas financeiras com atualização manual do valor guardado.
- Relatórios de até 24 meses, com gráficos mensais e despesas por categoria.
- Interface responsiva em português brasileiro, com identidade visual Amora.

O saldo realizado considera somente receitas recebidas e despesas pagas.
Arquivar um registro o retira dos totais, mas preserva o histórico. Despesas
pendentes com data anterior ao dia atual são destacadas como atrasadas. Metas
são informativas e não alteram lançamentos nem saldo.

Esta versão é local e não possui login, recorrências, cartões de crédito,
faturas ou parcelamentos. Não inclua arquivos JSON com dados pessoais em
commits ou compartilhe-os.

## Pré-requisitos

- Python 3.14
- Node.js e npm

## Backend

No PowerShell, na pasta do projeto:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

O backend fica em `http://127.0.0.1:8000`. A rota de saúde é
`http://127.0.0.1:8000/api/health`; a documentação Swagger está em
`http://127.0.0.1:8000/docs`.

Na primeira inicialização, o backend cria em `backend/dados/` os arquivos JSON
ausentes e categorias padrão. Os arquivos de dados são locais e estão
intencionalmente ignorados pelo Git. Para usar outro diretório, defina
`DATA_DIR`. Para configurar o CORS, defina `FRONTEND_ORIGINS` como origens
separadas por vírgula; por padrão são permitidos `localhost:5173` e
`127.0.0.1:5173`.

### Rotas principais

- `GET/POST /api/entries`, `PATCH/DELETE /api/entries/{id}` — lançamentos.
- `GET/POST /api/categories`, `PATCH/DELETE /api/categories/{id}` — categorias.
- `GET /api/budgets?month=AAAA-MM`, `POST /api/budgets`,
  `PATCH/DELETE /api/budgets/{id}` — orçamentos.
- `GET/POST /api/goals`, `PATCH/DELETE /api/goals/{id}` — metas.
- `GET /api/dashboard?month=AAAA-MM` — resumo mensal.
- `GET /api/reports?start_month=AAAA-MM&end_month=AAAA-MM` — relatório.

Operações `DELETE` arquivam os registros, preservando o histórico. Registros
arquivados podem ser consultados com `include_archived=true` e restaurados por
`POST /api/{entries,categories,budgets,goals}/{id}/restore`.

## Frontend

Em outro terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Abra `http://127.0.0.1:5173`. Ajuste `VITE_API_URL` em `.env` se o backend
estiver em outro endereço. O frontend nunca acessa os arquivos JSON.

Para validar a compilação, execute `npm run build` na pasta `frontend`.

## Testes

```powershell
cd backend
python -m unittest discover -s tests -v
```

## Hospedagem: Vercel e Fly.io

O frontend React é publicado pela Vercel a partir da pasta `frontend`. A API
FastAPI roda no Fly.io com o volume `/data` para persistir os arquivos JSON.
Máquinas e volumes do Fly.io podem gerar custos; confira os valores atuais
antes de provisionar. Os JSON financeiros locais são ignorados pelo Git e não
são copiados para a imagem Docker nem migrados para o Fly.io.

### API no Fly.io

1. Instale o `flyctl`, entre com `fly auth login` e, na raiz do repositório,
   crie o app com `fly launch --config fly.toml --no-deploy`. Se o nome
   `amora-financeiro-api` já estiver ocupado, escolha outro e atualize `fly.toml`.
2. Crie o volume persistente na região `iad`:

   ```powershell
   fly volumes create amora_financeiro_data --region iad --size 1
   ```

3. Faça o deploy com `fly deploy --config fly.toml`. A API ficará disponível
   em `https://<nome-do-app>.fly.dev`; valide `/api/health`.
4. Depois de publicar o frontend, configure a origem exata da Vercel:

   ```powershell
   fly secrets set FRONTEND_ORIGINS=https://<dominio-do-projeto>.vercel.app
   ```

   Para domínios adicionais, separe as origens por vírgula.

### Frontend na Vercel

1. Importe o repositório `schaurert/amora-financeiro` e selecione
   `frontend` como **Root Directory**. O arquivo
   [frontend/vercel.json](./frontend/vercel.json) configura o build Vite.
2. Antes de publicar, configure `VITE_API_URL` como a URL base HTTPS do app Fly,
   sem `/api` no final, por exemplo `https://amora-financeiro-api.fly.dev`.
3. Faça o deploy e configure `FRONTEND_ORIGINS` no Fly.io com a origem de
   produção da Vercel, conforme a etapa anterior.

A API não possui autenticação. Qualquer pessoa que conheça a URL do Fly.io pode
consultar e alterar os dados. Não use dados financeiros reais enquanto a API
permanecer pública e sem login.
