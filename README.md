# Amora — Controle Financeiro Pessoal

Aplicação de controle financeiro para um único usuário, com interface em React
e API em Python/FastAPI. Os dados são persistidos em arquivos JSON gerenciados
exclusivamente pelo backend.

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

O app hospedado não possui login nem outra autenticação: a API pública permite
que qualquer pessoa que conheça seu endereço consulte e altere os dados. Não use
o deploy sem compreender esse risco. Os dados locais não são enviados durante
o deploy; a instância hospedada começa com dados vazios. Não inclua arquivos
JSON com dados pessoais em commits ou compartilhe-os.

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

## Hospedagem

O frontend é hospedado na Vercel e a API FastAPI no Render, pois o backend
precisa de um disco persistente para manter os arquivos JSON após reinícios.
O blueprint [render.yaml](./render.yaml) cria um serviço Render Starter com
disco persistente de 1 GB em Ohio. Esse plano e o disco podem gerar cobrança;
confira os preços atuais na sua conta antes de provisionar.

### API no Render

1. No Render, crie um **Blueprint** a partir do repositório
   `schaurert/amora-financeiro` e confirme o serviço definido em `render.yaml`.
2. O blueprint solicita `FRONTEND_ORIGINS`. Ela pode ficar temporariamente
   vazia enquanto o frontend não estiver publicado.
3. Após o deploy, verifique `https://<servico>.onrender.com/api/health`.
4. Confirme que `DATA_DIR` está configurado como `/var/data`. O disco montado
   nesse caminho preserva os JSON entre reinícios. Não escale o serviço para
   múltiplas instâncias: esse armazenamento JSON foi projetado para uma única
   instância.

### Frontend na Vercel

1. Importe `schaurert/amora-financeiro` na Vercel e configure **Root Directory**
   como `frontend`. O arquivo [frontend/vercel.json](./frontend/vercel.json)
   define build, saída e fallback da SPA.
2. Configure a variável de ambiente de produção `VITE_API_URL` com a URL base
   HTTPS do serviço Render, sem `/api` no final, por exemplo
   `https://<servico>.onrender.com`.
3. Faça o deploy e copie a origem do domínio de produção, por exemplo
   `https://amora-financeiro.vercel.app`.
4. No Render, configure `FRONTEND_ORIGINS` com essa origem exata, sem barra no
   final. Se usar um domínio personalizado, inclua também sua origem. Faça novo
   deploy do backend e recarregue o frontend.

`FRONTEND_ORIGINS` restringe origens de navegador via CORS, mas **não é
autenticação**: chamadas diretas à API continuam públicas. A aplicação não tem
login, e qualquer visitante que conheça a URL da API pode consultar, criar,
editar e arquivar registros. Para dados financeiros reais, adicione autenticação
antes de compartilhar o endereço.
