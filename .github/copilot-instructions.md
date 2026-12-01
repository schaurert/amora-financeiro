# Instruções do GitHub Copilot — Amora

## Arquitetura obrigatória

- React com JavaScript/JSX é responsável exclusivamente pela interface.
- Python com FastAPI é responsável pela API e pelas regras de negócio.
- O frontend deve se comunicar com o backend por HTTP e nunca acessar os arquivos JSON diretamente.
- O backend é o único responsável por ler e persistir dados.
- Use Pydantic para validar dados de entrada e saída da API.
- Separe responsabilidades entre rotas, serviços, schemas e repositórios no backend.
- Mantenha frontend e backend em suas respectivas pastas.
- Não introduza Java, Spring Boot, Express, NestJS ou outra tecnologia de backend.
- Node.js deve ser usado apenas para ferramentas de desenvolvimento e build do frontend.
- Desenvolva funcionalidades por etapas; não antecipe telas ou regras ainda não solicitadas.
- Quando a API estiver implementada, não use dados fictícios como se fossem dados reais.
- O produto atual é local e de usuário único, sem autenticação.
- Não implemente lançamentos recorrentes, cartões de crédito, faturas ou parcelamentos sem nova solicitação.
- Preserve o histórico: prefira arquivar registros a excluí-los definitivamente.
- Os arquivos JSON contêm dados financeiros locais e não devem ser incluídos em commits nem enviados a terceiros.

## Convenções

- Centralize a URL da API no frontend por meio de `VITE_API_URL`.
- Configure origens CORS do backend por meio de `FRONTEND_ORIGINS`.
- Mantenha a interface acessível, responsiva e coerente com a identidade visual rosa, rosé, branco, bege, nude e vinho.
- Use `Decimal` no backend para todos os valores monetários.
- O saldo realizado considera somente receitas recebidas e despesas pagas; apresente valores pendentes separadamente.
- Classifique despesas pendentes vencidas como atrasadas sem alterar seu estado de pagamento.
- Atualizações manuais de metas não devem alterar lançamentos nem o saldo realizado.
- Trate erros de comunicação com a API de forma explícita na interface.
