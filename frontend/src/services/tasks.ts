import type { NewTask, Task } from '../types/task'

const TASKS_URL = '/api/tasks'

async function readResponse<T>(response: Response): Promise<T> {
  const body: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
      throw new Error(body.error)
    }
    throw new Error(`A API retornou o erro ${response.status}.`)
  }

  return body as T
}

export async function listTasks(): Promise<Task[]> {
  const response = await fetch(TASKS_URL)
  return readResponse<Task[]>(response)
}

export async function createTask(data: NewTask): Promise<Task> {
  const response = await fetch(TASKS_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return readResponse<Task>(response)
}


export async function updateTask(id: string, changes: Partial<NewTask>): Promise<Task> {
  const response = await fetch(`${TASKS_URL}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(changes),
  })
  return readResponse<Task>(response)
}

export async function deleteTask(id: string): Promise<void> {
  const response = await fetch(`${TASKS_URL}/${encodeURIComponent(id)}`, { method: 'DELETE' })
  if (!response.ok) {
    await readResponse<unknown>(response)
  }
}
