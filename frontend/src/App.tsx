import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { createTask, listTasks } from './services/tasks'
import type { NewTask, Task, TaskPriority, TaskStatus } from './types/task'
import './App.css'

const statuses: { id: TaskStatus; label: string; description: string }[] = [
  { id: 'todo', label: 'A fazer', description: 'Tarefas pendentes' },
  { id: 'doing', label: 'Em andamento', description: 'Em execução' },
  { id: 'done', label: 'Concluídas', description: 'Tarefas finalizadas' },
]

const priorities: { id: TaskPriority; label: string }[] = [
  { id: 'low', label: 'Baixa' },
  { id: 'medium', label: 'Média' },
  { id: 'high', label: 'Alta' },
]

const initialForm = {
  title: '',
  description: '',
  status: 'todo' as TaskStatus,
  priority: 'medium' as TaskPriority,
  dueDate: '',
}

function priorityLabel(value: TaskPriority): string {
  return priorities.find((priority) => priority.id === value)?.label ?? value
}

function formatDate(value: string): string {
  const date = new Date(`${value}T12:00:00`)
  return new Intl.DateTimeFormat('pt-BR').format(date)
}

function TaskCard({ task }: { task: Task }) {
  return (
    <article className="task-card">
      <div className="task-card-top">
        <span className={`priority priority-${task.priority}`}>{priorityLabel(task.priority)}</span>
        <span className="task-id" title={task.id}>#{task.id.slice(0, 6)}</span>
      </div>
      <h3>{task.title}</h3>
      {task.description && <p className="task-description">{task.description}</p>}
      <div className="task-meta">
        {task.dueDate ? (
          <span className="due-date"><span aria-hidden="true">◷</span> {formatDate(task.dueDate)}</span>
        ) : (
          <span className="no-date">Sem prazo</span>
        )}
      </div>
    </article>
  )
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [form, setForm] = useState(initialForm)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')
  const [notice, setNotice] = useState('')

  async function reloadTasks() {
    setLoading(true)
    setLoadError('')
    try {
      const data = await listTasks()
      setTasks(data)
    } catch {
      setLoadError('Não foi possível carregar as tarefas. Confira se o backend está ligado.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    // StrictMode no desenvolvimento monta e desmonta o componente duas vezes.
    // O sinal evita atualizar a interface com uma resposta antiga.
    let active = true
    listTasks()
      .then((data) => { if (active) setTasks(data) })
      .catch(() => {
        if (active) setLoadError('Não foi possível carregar as tarefas. Confira se o backend está ligado.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.title.trim() || saving) return

    setSaving(true)
    setFormError('')
    setNotice('')

    const payload: NewTask = {
      title: form.title.trim(),
      description: form.description.trim(),
      priority: form.priority,
      status: form.status,
      dueDate: form.dueDate || null,
    }

    try {
      const task = await createTask(payload)
      setTasks((previous) => [...previous, task])
      setForm(initialForm)
      setNotice('Tarefa criada com sucesso.')
      setLoadError('')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível criar a tarefa.')
    } finally {
      setSaving(false)
    }
  }

  const counts = useMemo(() => ({
    total: tasks.length,
    todo: tasks.filter((task) => task.status === 'todo').length,
    doing: tasks.filter((task) => task.status === 'doing').length,
    done: tasks.filter((task) => task.status === 'done').length,
  }), [tasks])

  const visibleTasks = useMemo(() => {
    const text = search.trim().toLocaleLowerCase('pt-BR')
    const filtered = !text ? tasks : tasks.filter((task) =>
      `${task.title} ${task.description}`.toLocaleLowerCase('pt-BR').includes(text),
    )
    return [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [tasks, search])

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="content header-content">
          <a className="brand" href="#inicio" aria-label="TaskFlow, início">
            <span className="brand-mark" aria-hidden="true">✓</span>
            <span>taskflow<span className="brand-period">.</span></span>
          </a>
          <span className="header-label"><span className="header-label-dot" /> Painel de tarefas</span>
        </div>
      </header>

      <main className="content" id="inicio">
        <section className="page-intro" aria-labelledby="main-title">
          <div>
            <span className="overline">SEU ESPAÇO DE TRABALHO</span>
            <h1 id="main-title">Organize seu dia<span>.</span></h1>
            <p>Reúna suas tarefas e acompanhe o que está em andamento.</p>
          </div>
          <span className="version-note">Quadro de tarefas</span>
        </section>

        <section className="stats" aria-label="Resumo das tarefas">
          <div className="stat"><span className="stat-label">Total de tarefas</span><strong>{counts.total}</strong><span className="stat-footer">No seu quadro</span></div>
          <div className="stat"><span className="stat-label"><span className="stat-dot todo" /> A fazer</span><strong>{counts.todo}</strong><span className="stat-footer">Aguardando início</span></div>
          <div className="stat"><span className="stat-label"><span className="stat-dot doing" /> Em andamento</span><strong>{counts.doing}</strong><span className="stat-footer">Em execução</span></div>
          <div className="stat"><span className="stat-label"><span className="stat-dot done" /> Concluídas</span><strong>{counts.done}</strong><span className="stat-footer">Finalizadas</span></div>
        </section>

        <div className="workspace">
          <section className="form-panel" aria-labelledby="new-task-title">
            <div className="panel-heading">
              <div className="panel-icon" aria-hidden="true">+</div>
              <div>
                <h2 id="new-task-title">Nova tarefa</h2>
                <p>Adicione uma atividade ao quadro.</p>
              </div>
            </div>
            <form onSubmit={handleSubmit} className="task-form">
              <label htmlFor="task-title">Título <span className="required">*</span></label>
              <input id="task-title" type="text" value={form.title} maxLength={120} required placeholder="Ex.: Estudar TypeScript" onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} />

              <label htmlFor="task-description">Descrição <span className="optional">(opcional)</span></label>
              <textarea id="task-description" rows={3} maxLength={1000} value={form.description} placeholder="Detalhes da tarefa..." onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} />

              <div className="form-row">
                <div className="field">
                  <label htmlFor="task-priority">Prioridade</label>
                  <select id="task-priority" value={form.priority} onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value as TaskPriority }))}>
                    {priorities.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="task-status">Status</label>
                  <select id="task-status" value={form.status} onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value as TaskStatus }))}>
                    {statuses.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </div>
              </div>

              <label htmlFor="task-due">Prazo <span className="optional">(opcional)</span></label>
              <input id="task-due" type="date" value={form.dueDate} onChange={(e) => setForm((prev) => ({ ...prev, dueDate: e.target.value }))} />

              {formError && <p className="form-feedback error" role="alert">{formError}</p>}
              {notice && <p className="form-feedback success" role="status">{notice}</p>}

              <button className="submit-button" type="submit" disabled={saving || !form.title.trim()}>
                <span aria-hidden="true">+</span> {saving ? 'Salvando...' : 'Criar tarefa'}
              </button>
            </form>
          </section>

          <section className="board-panel" aria-labelledby="board-title">
            <div className="board-heading">
              <div>
                <h2 id="board-title">Meu quadro</h2>
                <p>Veja suas tarefas separadas por status.</p>
              </div>
              <div className="search-box">
                <label className="sr-only" htmlFor="search">Buscar tarefas</label>
                <span aria-hidden="true">⌕</span>
                <input id="search" type="search" placeholder="Buscar tarefa..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>

            {loading ? <div className="board-message" role="status">Carregando tarefas...</div> : null}
            {loadError ? (
              <div className="board-message board-error" role="alert">
                <strong>Erro de conexão</strong>
                <span>{loadError}</span>
                <button type="button" onClick={() => void reloadTasks()}>Tentar novamente</button>
              </div>
            ) : null}
            {!loading && !loadError && (
              <div className="board-columns">
                {statuses.map((status) => {
                  const items = visibleTasks.filter((task) => task.status === status.id)
                  return (
                    <section key={status.id} className="board-column" aria-label={status.label}>
                      <div className="column-heading">
                        <div className="column-title"><span className={`stat-dot ${status.id}`} /><h3>{status.label}</h3></div>
                        <span className="column-count">{items.length}</span>
                      </div>
                      <p className="column-caption">{status.description}</p>
                      <div className="column-body">
                        {items.length ? items.map((task) => <TaskCard key={task.id} task={task} />) : (
                          <div className="empty-column"><span aria-hidden="true">□</span>{search ? 'Nenhuma tarefa encontrada.' : 'Nenhuma tarefa por aqui.'}</div>
                        )}
                      </div>
                    </section>
                  )
                })}
              </div>
            )}
          </section>
        </div>
        <p className="data-note">As tarefas são armazenadas temporariamente e desaparecem quando o backend é reiniciado.</p>
      </main>
      <footer className="site-footer"><div className="content footer-content"><span>TaskFlow</span><span>React · TypeScript · Express</span></div></footer>
    </div>
  )
}

export default App
