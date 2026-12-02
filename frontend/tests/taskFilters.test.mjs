import assert from 'node:assert/strict'
import test from 'node:test'
import { defaultFilters, dueState, filterAndSortTasks } from '../src/utils/taskFilters.ts'

const today = '2026-12-02'
const tasks = [
  { id: '1', title: 'Reunião de projeto', description: 'Preparar apresentação', status: 'todo', priority: 'high', dueDate: '2026-11-30', createdAt: '2026-12-01T10:00:00Z', updatedAt: '' },
  { id: '2', title: 'Estudar React', description: 'Componentes', status: 'doing', priority: 'low', dueDate: '2026-12-05', createdAt: '2026-12-02T10:00:00Z', updatedAt: '' },
  { id: '3', title: 'Revisar documentação', description: '', status: 'done', priority: 'medium', dueDate: '2026-11-20', createdAt: '2026-11-30T10:00:00Z', updatedAt: '' },
  { id: '4', title: 'Criar testes', description: 'Revisar cenários', status: 'todo', priority: 'medium', dueDate: null, createdAt: '2026-12-02T14:00:00Z', updatedAt: '' },
]

const apply = (overrides = {}) => filterAndSortTasks(tasks, { ...defaultFilters, ...overrides }, today)

test('ordena por criação, da mais recente para a antiga', () => {
  assert.deepEqual(apply().map((task) => task.id), ['4', '2', '1', '3'])
})
test('busca texto sem diferenciar maiúsculas e acentos', () => {
  assert.deepEqual(apply({ search: 'REUNIAO' }).map((task) => task.id), ['1'])
})
test('filtra por status', () => {
  assert.deepEqual(apply({ status: 'todo' }).map((task) => task.id), ['4', '1'])
})
test('filtra por prioridade', () => {
  assert.deepEqual(apply({ priority: 'high' }).map((task) => task.id), ['1'])
})
test('identifica atrasadas e ignora concluídas', () => {
  assert.deepEqual(apply({ deadline: 'overdue' }).map((task) => task.id), ['1'])
})
test('seleciona próximos sete dias de tarefas não concluídas', () => {
  assert.deepEqual(apply({ deadline: 'next7' }).map((task) => task.id), ['2'])
})
test('filtra tarefas sem prazo', () => {
  assert.deepEqual(apply({ deadline: 'noDate' }).map((task) => task.id), ['4'])
})
test('ordena por prazo e mantém tarefas sem prazo no fim', () => {
  assert.deepEqual(apply({ sort: 'dueSoon' }).map((task) => task.id), ['3', '1', '2', '4'])
})
test('ordena prioridades da alta para a baixa', () => {
  assert.deepEqual(apply({ sort: 'priority' }).map((task) => task.id), ['1', '4', '3', '2'])
})
test('combina filtros sem alterar a lista original', () => {
  assert.deepEqual(apply({ status: 'todo', priority: 'medium', deadline: 'noDate' }).map((task) => task.id), ['4'])
  assert.deepEqual(tasks.map((task) => task.id), ['1', '2', '3', '4'])
})
test('exibe aviso de atraso apenas para tarefas abertas', () => {
  assert.equal(dueState(tasks[0], today), 'overdue')
  assert.equal(dueState(tasks[2], today), 'normal')
  assert.equal(dueState(tasks[3], today), 'none')
})
