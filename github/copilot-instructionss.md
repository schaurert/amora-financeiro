:::writing{variant="document" id="62941"}
# Instruções do GitHub Copilot — Controle Financeiro

## Contexto do projeto

Estamos desenvolvendo um sistema web de controle financeiro pessoal.

O projeto utiliza:

- Frontend: React, JavaScript, Vite e CSS.
- Backend: Python e FastAPI.
- Validação: Pydantic.
- Servidor: Uvicorn.
- Persistência inicial: arquivos JSON.
- Gráficos: Recharts.
- Ícones: Font Awesome.

## Regras obrigatórias de arquitetura

1. O frontend e o backend devem permanecer separados em suas respectivas pastas.
2. O React deve se comunicar com o Python exclusivamente por meio da API REST.
3. O frontend nunca deve acessar ou modificar diretamente os arquivos JSON.
4. Toda leitura e gravação dos dados deve ser realizada pelo backend Python.
5. Separar rotas, schemas, modelos, serviços e repositórios.
6. Não misturar regras financeiras com componentes visuais.
7. Organizar o código para permitir uma futura migração de JSON para MySQL ou PostgreSQL.
8. Não utilizar Java, Spring Boot, Express ou NestJS.
9. Não implementar gerenciamento de cartões de crédito, faturas, limites ou parcelamentos.

## Regras financeiras

- O saldo realizado considera somente receitas recebidas e despesas pagas.
- Valores previstos devem ser apresentados separadamente.
- Despesas pendentes devem ser identificadas.
- Despesas vencidas e não pagas devem ser classificadas como atrasadas.
- Não duplicar lançamentos recorrentes.
- Não contabilizar duas vezes uma mesma despesa paga no crédito.
- Preservar o histórico financeiro.
- Utilizar Decimal no backend para trabalhar com valores monetários.

## Design

O sistema deve apresentar uma identidade visual feminina, elegante e profissional.

Utilizar:
- Rosa pastel.
- Rosé.
- Bege.
- Nude.
- Branco.
- Vinho para destaques.
- Verde suave para receitas.
- Vermelho suave para despesas.

Priorizar:
- Interface limpa.
- Cards arredondados.
- Sombras discretas.
- Responsividade.
- Componentes reutilizáveis.
- Boa acessibilidade.

## Orientações de desenvolvimento

- Antes de modificar arquivos, analisar a estrutura existente.
- Não apagar funcionalidades já implementadas.
- Não recriar o projeto sem necessidade.
- Não substituir tecnologias definidas neste documento.
- Implementar funcionalidades reais, evitando dados simulados quando a API estiver disponível.
- Validar os dados no frontend e no backend.
- Tratar erros de requisição.
- Escrever código organizado, legível e modular.
- Criar ou atualizar testes quando necessário.
- Atualizar a documentação quando houver mudanças importantes.
- Explicar alterações relevantes e informar quais arquivos foram modificados.

## Forma de trabalho

Desenvolver uma etapa por vez.

Antes de começar uma funcionalidade:
1. Analisar os arquivos relacionados.
2. Identificar dependências e impactos.
3. Apresentar brevemente o que será implementado.
4. Implementar a funcionalidade.
5. Executar testes e verificações.
6. Informar o resultado e possíveis pendências.

Não avançar automaticamente para funcionalidades de etapas futuras sem solicitação.
:::