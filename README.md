# TaskFlow

Aplicação para organizar tarefas por status e prioridade. O frontend foi feito com React e TypeScript; o backend usa Node.js e Express.

É possível cadastrar tarefas pelo site e visualizar o que está a fazer, em andamento ou concluído. Também há uma busca por título e descrição. Os dados ficam na memória do servidor e são perdidos ao reiniciá-lo.

## Rodar localmente

É necessário ter Node.js e npm instalados.

Abra **dois terminais** na pasta do projeto.

**Terminal 1 — backend:**

```bash
cd backend
npm install
npm run dev
```

O servidor usa a porta `3001`. Para verificar, abra `http://localhost:3001/health`.

**Terminal 2 — frontend:**

```bash
cd frontend
npm install
npm run dev
```

Abra `http://localhost:5173` no navegador.

O Vite encaminha as requisições `/api` para o backend na porta `3001` durante o desenvolvimento. Para criar e consultar tarefas pelo site, os **dois terminais** precisam estar rodando.

No PowerShell, se `npm` estiver bloqueado pela política de execução, use `npm.cmd` nos comandos.

## O que funciona

- Criar tarefa com título, descrição, prioridade, status e prazo opcional.
- Listar tarefas separadas em **A fazer**, **Em andamento** e **Concluídas**.
- Buscar por título ou descrição.
- Ver a quantidade de tarefas por status.
- Receber mensagens em caso de erro de validação ou de conexão com a API.

As tarefas são armazenadas **somente em memória**. Ainda não há edição, exclusão, alteração de status após o cadastro nem banco de dados.

## API

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/health` | Verifica se o servidor está ativo |
| GET | `/api/tasks` | Retorna as tarefas cadastradas |
| POST | `/api/tasks` | Cria uma tarefa |

Exemplo de corpo para `POST /api/tasks`:

```json
{
  "title": "Estudar TypeScript",
  "description": "Revisar interfaces",
  "priority": "high",
  "status": "todo",
  "dueDate": "2026-12-10"
}
```

O `title` é obrigatório, com no máximo 120 caracteres. Os campos `description` (até 1000 caracteres), `priority` (`low`, `medium`, `high`), `status` (`todo`, `doing`, `done`) e `dueDate` (`AAAA-MM-DD` ou `null`) são opcionais na API.

## Testar

Na pasta `backend`:

```bash
npm test
npm run build
```

Na pasta `frontend`:

```bash
npm run build
```

Para testar pelo navegador, mantenha os dois servidores abertos, crie uma tarefa pelo formulário e confira se ela aparece na coluna escolhida. Reinicie o backend para confirmar que os dados são temporários.

## Pastas principais

```text
taskflow/
├── frontend/
│   └── src/
│       ├── services/tasks.ts
│       ├── types/task.ts
│       ├── App.tsx
│       └── App.css
├── backend/
│   ├── src/tasks/
│   └── tests/
├── .gitignore
└── README.md
```
