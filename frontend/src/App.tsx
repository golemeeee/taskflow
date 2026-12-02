import { useEffect, useMemo, useState } from 'react'
import type { DragEvent, FormEvent } from 'react'
import { createTask, deleteTask, listTasks, updateTask } from './services/tasks'
import type { NewTask, Task, TaskPriority, TaskStatus } from './types/task'
import { defaultFilters, dueState, filterAndSortTasks, localToday } from './utils/taskFilters'
import type { TaskFilters } from './utils/taskFilters'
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

interface TaskCardProps {
  task: Task
  busy: boolean
  dragging: boolean
  today: string
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onStatusChange: (task: Task, status: TaskStatus) => void
  onDragStart: (event: DragEvent<HTMLElement>, taskId: string) => void
  onDragEnd: () => void
}

function TaskCard({
  task, busy, dragging, today, onEdit, onDelete, onStatusChange, onDragStart, onDragEnd,
}: TaskCardProps) {
  const deadlineState = dueState(task, today)
  return (
    <article
      className={`task-card${dragging ? ' is-dragging' : ''}`}
      draggable={!busy}
      onDragStart={(event) => onDragStart(event, task.id)}
      onDragEnd={onDragEnd}
      title="Arraste para outra coluna para mudar o status"
    >
      <div className="task-card-top">
        <span className={`priority priority-${task.priority}`}>{priorityLabel(task.priority)}</span>
        <span className="task-id" title="Arraste o card para outra coluna">⠿ #{task.id.slice(0, 6)}</span>
      </div>
      <h3>{task.title}</h3>
      {task.description && <p className="task-description">{task.description}</p>}
      <div className="task-meta">
        {task.dueDate ? (
          <span className={`due-date${deadlineState === 'overdue' ? ' due-overdue' : deadlineState === 'today' ? ' due-today' : deadlineState === 'soon' ? ' due-soon' : ''}`}>
            <span aria-hidden="true">◷</span> {formatDate(task.dueDate)}
            {deadlineState === 'overdue' && <strong> · Atrasada</strong>}
            {deadlineState === 'today' && <strong> · Vence hoje</strong>}
          </span>
        ) : (
          <span className="no-date">Sem prazo</span>
        )}
      </div>
      <div className="task-controls">
        <label className="sr-only" htmlFor={`status-${task.id}`}>Status de {task.title}</label>
        <select
          id={`status-${task.id}`}
          className="card-status"
          value={task.status}
          disabled={busy}
          onChange={(event) => onStatusChange(task, event.target.value as TaskStatus)}
          aria-label={`Alterar status da tarefa ${task.title}`}
        >
          {statuses.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}
        </select>
        <button type="button" className="card-action" disabled={busy} onClick={() => onEdit(task)} aria-label={`Editar ${task.title}`}>
          Editar
        </button>
        <button type="button" className="card-action card-delete" disabled={busy} onClick={() => onDelete(task)} aria-label={`Excluir ${task.title}`}>
          Excluir
        </button>
      </div>
    </article>
  )
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [form, setForm] = useState(initialForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filters, setFilters] = useState<TaskFilters>(defaultFilters)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [draggingId, setDraggingId] = useState<string | null>(null)
  const [dropStatus, setDropStatus] = useState<TaskStatus | null>(null)
  const [loadError, setLoadError] = useState('')
  const [formError, setFormError] = useState('')
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')

  async function reloadTasks() {
    setLoading(true)
    setLoadError('')
    try {
      setTasks(await listTasks())
    } catch {
      setLoadError('Não foi possível carregar as tarefas. Confira se o backend está ligado.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    listTasks()
      .then((data) => { if (active) setTasks(data) })
      .catch(() => {
        if (active) setLoadError('Não foi possível carregar as tarefas. Confira se o backend está ligado.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  function cancelEditing() {
    setEditingId(null)
    setForm(initialForm)
    setFormError('')
  }

  function startEditing(task: Task) {
    setEditingId(task.id)
    setForm({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ?? '',
    })
    setFormError('')
    setNotice('')
    document.getElementById('task-title')?.focus()
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.title.trim() || saving || busyId) return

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
      if (editingId) {
        const updated = await updateTask(editingId, payload)
        setTasks((previous) => previous.map((task) => task.id === updated.id ? updated : task))
        setNotice('Tarefa atualizada.')
      } else {
        const created = await createTask(payload)
        setTasks((previous) => [...previous, created])
        setNotice('Tarefa criada com sucesso.')
      }
      setForm(initialForm)
      setEditingId(null)
      setLoadError('')
      setActionError('')
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível salvar a tarefa.')
    } finally {
      setSaving(false)
    }
  }

  async function changeStatus(task: Task, status: TaskStatus) {
    if (task.status === status || busyId || saving) return
    setBusyId(task.id)
    setActionError('')
    setNotice('')

    try {
      const updated = await updateTask(task.id, { status })
      setTasks((previous) => previous.map((item) => item.id === updated.id ? updated : item))
      if (editingId === task.id) setForm((previous) => ({ ...previous, status }))
      setNotice('Status atualizado.')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível mover a tarefa.')
    } finally {
      setBusyId(null)
    }
  }

  async function removeTask(task: Task) {
    if (busyId || saving || !window.confirm(`Excluir a tarefa "${task.title}"?`)) return
    setBusyId(task.id)
    setActionError('')
    setNotice('')

    try {
      await deleteTask(task.id)
      setTasks((previous) => previous.filter((item) => item.id !== task.id))
      if (editingId === task.id) cancelEditing()
      setNotice('Tarefa excluída.')
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível excluir a tarefa.')
    } finally {
      setBusyId(null)
    }
  }

  function handleDragStart(event: DragEvent<HTMLElement>, taskId: string) {
    if (busyId || saving) {
      event.preventDefault()
      return
    }
    event.dataTransfer.setData('text/plain', taskId)
    event.dataTransfer.effectAllowed = 'move'
    setDraggingId(taskId)
  }

  function handleDragEnd() {
    setDraggingId(null)
    setDropStatus(null)
  }

  function handleDragOver(event: DragEvent<HTMLElement>, status: TaskStatus) {
    if (!draggingId || busyId || saving) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'move'
    if (dropStatus !== status) setDropStatus(status)
  }

  function handleDrop(event: DragEvent<HTMLElement>, status: TaskStatus) {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain') || draggingId
    setDraggingId(null)
    setDropStatus(null)
    const task = tasks.find((item) => item.id === id)
    if (task) void changeStatus(task, status)
  }

  const counts = useMemo(() => ({
    total: tasks.length,
    todo: tasks.filter((task) => task.status === 'todo').length,
    doing: tasks.filter((task) => task.status === 'doing').length,
    done: tasks.filter((task) => task.status === 'done').length,
  }), [tasks])

  const today = localToday()
  const visibleTasks = useMemo(() => filterAndSortTasks(tasks, filters, today), [tasks, filters, today])
  const visibleStatuses = statuses.filter((status) => filters.status === 'all' || filters.status === status.id)
  const filtersActive = filters.search.trim() !== '' || filters.status !== 'all' || filters.priority !== 'all' || filters.deadline !== 'all' || filters.sort !== 'newest'

  function setFilter<Key extends keyof TaskFilters>(key: Key, value: TaskFilters[Key]) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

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
          <section className="form-panel" aria-labelledby="task-form-title">
            <div className="panel-heading">
              <div className="panel-icon" aria-hidden="true">{editingId ? '✎' : '+'}</div>
              <div>
                <h2 id="task-form-title">{editingId ? 'Editar tarefa' : 'Nova tarefa'}</h2>
                <p>{editingId ? 'Altere as informações e salve.' : 'Adicione uma atividade ao quadro.'}</p>
              </div>
            </div>
            <form onSubmit={(event) => void handleSubmit(event)} className="task-form">
              <label htmlFor="task-title">Título <span className="required">*</span></label>
              <input id="task-title" type="text" value={form.title} maxLength={120} required placeholder="Ex.: Estudar TypeScript" onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))} />

              <label htmlFor="task-description">Descrição <span className="optional">(opcional)</span></label>
              <textarea id="task-description" rows={3} maxLength={1000} value={form.description} placeholder="Detalhes da tarefa..." onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))} />

              <div className="form-row">
                <div className="field">
                  <label htmlFor="task-priority">Prioridade</label>
                  <select id="task-priority" value={form.priority} onChange={(event) => setForm((prev) => ({ ...prev, priority: event.target.value as TaskPriority }))}>
                    {priorities.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="task-status">Status</label>
                  <select id="task-status" value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value as TaskStatus }))}>
                    {statuses.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                  </select>
                </div>
              </div>

              <label htmlFor="task-due">Prazo <span className="optional">(opcional)</span></label>
              <input id="task-due" type="date" value={form.dueDate} onChange={(event) => setForm((prev) => ({ ...prev, dueDate: event.target.value }))} />

              {formError && <p className="form-feedback error" role="alert">{formError}</p>}
              {notice && <p className="form-feedback success" role="status">{notice}</p>}

              <button className="submit-button" type="submit" disabled={saving || busyId !== null || !form.title.trim()}>
                <span aria-hidden="true">{editingId ? '✓' : '+'}</span> {saving ? 'Salvando...' : editingId ? 'Salvar alterações' : 'Criar tarefa'}
              </button>
              {editingId && <button className="cancel-button" type="button" onClick={cancelEditing} disabled={saving}>Cancelar edição</button>}
            </form>
          </section>

          <section className="board-panel" aria-labelledby="board-title">
            <div className="board-heading">
              <div>
                <h2 id="board-title">Meu quadro</h2>
                <p>Arraste os cards entre as colunas ou altere o status no próprio card.</p>
              </div>
              <div className="search-box">
                <label className="sr-only" htmlFor="search">Buscar tarefas</label>
                <span aria-hidden="true">⌕</span>
                <input id="search" type="search" placeholder="Buscar tarefa..." value={filters.search} onChange={(event) => setFilter('search', event.target.value)} />
              </div>
            </div>

            <div className="board-toolbar" aria-label="Filtros e ordenação">
              <div className="board-filter-field">
                <label htmlFor="filter-status">Status</label>
                <select id="filter-status" value={filters.status} onChange={(event) => setFilter('status', event.target.value as TaskFilters['status'])}>
                  <option value="all">Todos</option>
                  {statuses.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}
                </select>
              </div>
              <div className="board-filter-field">
                <label htmlFor="filter-priority">Prioridade</label>
                <select id="filter-priority" value={filters.priority} onChange={(event) => setFilter('priority', event.target.value as TaskFilters['priority'])}>
                  <option value="all">Todas</option>
                  {priorities.map((priority) => <option key={priority.id} value={priority.id}>{priority.label}</option>)}
                </select>
              </div>
              <div className="board-filter-field">
                <label htmlFor="filter-deadline">Prazo</label>
                <select id="filter-deadline" value={filters.deadline} onChange={(event) => setFilter('deadline', event.target.value as TaskFilters['deadline'])}>
                  <option value="all">Todos os prazos</option>
                  <option value="overdue">Atrasadas</option>
                  <option value="next7">Próximos 7 dias</option>
                  <option value="noDate">Sem prazo</option>
                </select>
              </div>
              <div className="board-filter-field">
                <label htmlFor="sort-tasks">Ordenar por</label>
                <select id="sort-tasks" value={filters.sort} onChange={(event) => setFilter('sort', event.target.value as TaskFilters['sort'])}>
                  <option value="newest">Mais recentes</option>
                  <option value="dueSoon">Prazo mais próximo</option>
                  <option value="priority">Maior prioridade</option>
                </select>
              </div>
            </div>
            <div className="board-filter-summary" role="status">
              <span>Mostrando <strong>{visibleTasks.length}</strong> de <strong>{tasks.length}</strong> tarefas</span>
              {filtersActive && (
                <button type="button" className="clear-filters" onClick={() => setFilters(defaultFilters)}>
                  Limpar filtros
                </button>
              )}
            </div>

            {actionError && <p className="form-feedback error board-action-error" role="alert">{actionError}</p>}
            {loading ? <div className="board-message" role="status">Carregando tarefas...</div> : null}
            {loadError ? (
              <div className="board-message board-error" role="alert">
                <strong>Erro de conexão</strong>
                <span>{loadError}</span>
                <button type="button" onClick={() => void reloadTasks()}>Tentar novamente</button>
              </div>
            ) : null}
            {!loading && !loadError && (
              <div className={`board-columns${filters.status !== 'all' ? ' single-column' : ''}`}>
                {visibleStatuses.map((status) => {
                  const items = visibleTasks.filter((task) => task.status === status.id)
                  return (
                    <section
                      key={status.id}
                      className={`board-column${dropStatus === status.id ? ' drop-target' : ''}`}
                      aria-label={status.label}
                      onDragOver={(event) => handleDragOver(event, status.id)}
                      onDragLeave={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget as Node)) setDropStatus(null)
                      }}
                      onDrop={(event) => handleDrop(event, status.id)}
                    >
                      <div className="column-heading">
                        <div className="column-title"><span className={`stat-dot ${status.id}`} /><h3>{status.label}</h3></div>
                        <span className="column-count">{items.length}</span>
                      </div>
                      <p className="column-caption">{status.description}</p>
                      <div className="column-body">
                        {items.length ? items.map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            busy={busyId !== null || saving}
                            dragging={draggingId === task.id}
                            today={today}
                            onEdit={startEditing}
                            onDelete={(item) => void removeTask(item)}
                            onStatusChange={(item, nextStatus) => void changeStatus(item, nextStatus)}
                            onDragStart={handleDragStart}
                            onDragEnd={handleDragEnd}
                          />
                        )) : (
                          <div className="empty-column"><span aria-hidden="true">□</span>{draggingId ? 'Solte a tarefa aqui.' : filtersActive ? 'Nenhuma tarefa corresponde aos filtros.' : 'Nenhuma tarefa por aqui.'}</div>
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
