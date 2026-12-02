import type { Task, TaskPriority, TaskStatus } from '../types/task'

export type StatusFilter = 'all' | TaskStatus
export type PriorityFilter = 'all' | TaskPriority
export type DeadlineFilter = 'all' | 'overdue' | 'next7' | 'noDate'
export type SortOrder = 'newest' | 'dueSoon' | 'priority'

export interface TaskFilters {
  search: string
  status: StatusFilter
  priority: PriorityFilter
  deadline: DeadlineFilter
  sort: SortOrder
}

export const defaultFilters: TaskFilters = {
  search: '',
  status: 'all',
  priority: 'all',
  deadline: 'all',
  sort: 'newest',
}

const priorityRank: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 }

// Datas vêm do input date no formato YYYY-MM-DD.
// Comparar esse formato evita diferenças de fuso horário na filtragem.
export function localToday(): string {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function addDays(date: string, amount: number): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10)
}

export function dueState(task: Task, today: string): 'overdue' | 'today' | 'soon' | 'normal' | 'none' {
  if (!task.dueDate) return 'none'
  if (task.status === 'done') return 'normal'
  if (task.dueDate < today) return 'overdue'
  if (task.dueDate === today) return 'today'
  if (task.dueDate <= addDays(today, 7)) return 'soon'
  return 'normal'
}

function normalize(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR')
}

export function filterAndSortTasks(tasks: Task[], filters: TaskFilters, today: string): Task[] {
  const query = normalize(filters.search.trim())
  const withinWeek = addDays(today, 7)

  const filtered = tasks.filter((task) => {
    if (query && !normalize(`${task.title} ${task.description}`).includes(query)) return false
    if (filters.status !== 'all' && task.status !== filters.status) return false
    if (filters.priority !== 'all' && task.priority !== filters.priority) return false

    if (filters.deadline === 'noDate') return task.dueDate === null
    if (filters.deadline === 'overdue') {
      return task.status !== 'done' && !!task.dueDate && task.dueDate < today
    }
    if (filters.deadline === 'next7') {
      return task.status !== 'done' && !!task.dueDate && task.dueDate >= today && task.dueDate <= withinWeek
    }
    return true
  })

  return filtered.sort((a, b) => {
    if (filters.sort === 'priority') {
      const priorityDiff = priorityRank[a.priority] - priorityRank[b.priority]
      if (priorityDiff) return priorityDiff
    }
    if (filters.sort === 'dueSoon') {
      // Tarefas sem prazo ficam no final.
      const dateDiff = (a.dueDate ?? '9999-12-31').localeCompare(b.dueDate ?? '9999-12-31')
      if (dateDiff) return dateDiff
    }
    return b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id)
  })
}
