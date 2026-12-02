# TaskFlow

Aplicação web para organizar tarefas em um quadro Kanban. As tarefas ficam nas colunas **A fazer**, **Em andamento** e **Concluídas**. O frontend foi desenvolvido com React e TypeScript; a API usa Node.js e Express.

## Como rodar

É necessário ter Node.js e npm instalados. Abra a pasta do projeto no VS Code e use dois terminais.

**Backend:**

```bash
cd backend
npm install
npm run dev
```

O backend usa a porta `3001`. Para conferir, acesse `http://localhost:3001/health`.

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173`. O Vite encaminha as chamadas `/api` para o backend.

Se o PowerShell bloquear o `npm`, utilize `npm.cmd` no lugar dele.

## Funcionalidades

- Criar tarefas com título, descrição, prioridade, status e prazo opcional.
- Editar e excluir tarefas.
- Arrastar cards entre as colunas para alterar o status, ou usar o seletor no card.
- Buscar tarefas por título ou descrição (ignorando diferenças entre letras maiúsculas e acentos).
- Filtrar por status, prioridade e prazo: atrasadas, próximos sete dias ou sem prazo.
- Ordenar por data de criação, prazo ou prioridade.
- Limpar todos os filtros e consultar quantas tarefas correspondem à busca.
- Identificar visualmente tarefas atrasadas ou que vencem hoje.

Os filtros e a ordenação funcionam no navegador, sem alterar os dados da API. As colunas continuam aceitando tarefas arrastadas. Ao filtrar por status, só a coluna selecionada aparece; para voltar a mostrar todas as colunas, selecione **Todos** ou clique em **Limpar filtros**.

**Importante:** as tarefas ficam apenas na memória do backend. Ao reiniciar o servidor, elas são apagadas. O banco de dados ainda não foi integrado.

## API

| Método | Endpoint | Função |
| --- | --- | --- |
| GET | `/health` | Verificar se o servidor está ativo |
| GET | `/api/tasks` | Listar tarefas |
| POST | `/api/tasks` | Criar tarefa |
| PATCH | `/api/tasks/:id` | Editar tarefa ou mudar o status |
| DELETE | `/api/tasks/:id` | Excluir tarefa |

Exemplo de criação com `POST /api/tasks`:

```json
{
  "title": "Estudar TypeScript",
  "description": "Revisar tipos e interfaces",
  "status": "todo",
  "priority": "high",
  "dueDate": "2026-12-10"
}
```

## Testes

No terminal do backend:

```bash
cd backend
npm test
npm run build
```

No frontend:

```bash
cd frontend
npm test
npm run build
```

Os testes do frontend cobrem os filtros e a ordenação, e utilizam a execução nativa de TypeScript do Node.js 22.12+ (ou mais recente). Para testar as interações visuais, mantenha frontend e backend ligados e experimente criar tarefas, alterar status e arrastar cards entre as colunas.

## Estrutura resumida

```text
taskflow/
├── backend/
│   ├── src/tasks/
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── services/
│   │   ├── types/
│   │   ├── utils/taskFilters.ts
│   │   ├── App.tsx
│   │   └── App.css
│   └── tests/taskFilters.test.mjs
├── .gitignore
└── README.md
```
