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

### GitHub Pages

O workflow `.github/workflows/deploy-pages.yml` compila e publica a interface
quando há um push para `master`. Para ativá-lo, nas configurações do repositório
abra **Settings > Pages** e selecione **GitHub Actions** como origem de build.
Depois da conclusão do workflow, a interface estará em:

`https://schaurert.github.io/amora-financeiro/`

O Vite usa o caminho `/amora-financeiro/` no build do GitHub Pages. O Pages
hospeda somente os arquivos estáticos do frontend; a API FastAPI continua local
e não estará acessível pelo site publicado.

## Testes

```powershell
cd backend
python -m unittest discover -s tests -v
```
