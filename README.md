# TaskFlow

Aplicação para organizar tarefas em um quadro com três colunas: **A fazer**, **Em andamento** e **Concluídas**. O frontend usa React e TypeScript. A API foi feita com Node.js e Express.

## Rodar localmente

Você precisa ter Node.js e npm instalados. Abra dois terminais na pasta do projeto.

**Backend:**

```bash
cd backend
npm install
npm run dev
```

O servidor fica em `http://localhost:3001`. Você pode conferir se está ativo em `http://localhost:3001/health`.

**Frontend:**

```bash
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173` no navegador. Durante o desenvolvimento, o Vite encaminha as chamadas `/api` para o backend.

No PowerShell, caso o comando `npm` esteja bloqueado, use `npm.cmd`.

## Funcionalidades

- Criar tarefas com título, descrição, prioridade, status e prazo opcional.
- Editar e excluir tarefas.
- Mover tarefas entre as colunas arrastando o card com o mouse.
- Alterar o status pelo seletor de cada card (também funciona sem arrastar).
- Buscar tarefas pelo título ou pela descrição.
- Ver a quantidade de tarefas em cada coluna.
- Receber mensagens quando uma operação falhar.

As mudanças de status são enviadas à API. **Os dados ficam somente na memória do servidor**, então as tarefas desaparecem quando o backend é reiniciado. O projeto ainda não usa banco de dados.

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/health` | Verifica o servidor |
| GET | `/api/tasks` | Lista as tarefas |
| POST | `/api/tasks` | Cria uma tarefa |
| PATCH | `/api/tasks/:id` | Atualiza dados ou status |
| DELETE | `/api/tasks/:id` | Remove uma tarefa |

Exemplo para `POST /api/tasks`:

```json
{
  "title": "Estudar TypeScript",
  "description": "Revisar interfaces",
  "priority": "high",
  "status": "todo",
  "dueDate": "2026-12-10"
}
```

Exemplo para mover uma tarefa com `PATCH /api/tasks/:id`:

```json
{
  "status": "doing"
}
```

O título é obrigatório na criação (até 120 caracteres). Os campos `description` (até 1000 caracteres), `priority` (`low`, `medium`, `high`), `status` (`todo`, `doing`, `done`) e `dueDate` (`AAAA-MM-DD` ou `null`) são opcionais. Na atualização, envie pelo menos um campo válido.

## Testes

Na pasta `backend`:

```bash
npm test
npm run build
```

Na pasta `frontend`:

```bash
npm run build
```

Para testar a interface, deixe os dois servidores em execução. Crie uma tarefa em **A fazer**, arraste o card para **Em andamento**, edite o título e exclua a tarefa. No celular, ou se preferir não arrastar, use o seletor de status no próprio card.

## Estrutura

```text
taskflow/
├── backend/
│   ├── src/tasks/
│   └── tests/
├── frontend/
│   └── src/
│       ├── services/tasks.ts
│       ├── types/task.ts
│       ├── App.tsx
│       └── App.css
├── .gitignore
└── README.md
```
