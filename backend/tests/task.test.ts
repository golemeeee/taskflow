import assert from 'node:assert/strict'
import { test } from 'node:test'
import { TaskStore } from '../src/tasks/taskStore.js'

test('cria uma tarefa com valores padrão', () => {
  const store = new TaskStore()
  const task = store.create({ title: 'Estudar TypeScript' })

  assert.match(task.id, /^[0-9a-f-]{36}$/i)
  assert.equal(task.title, 'Estudar TypeScript')
  assert.equal(task.description, '')
  assert.equal(task.status, 'todo')
  assert.equal(task.priority, 'medium')
  assert.equal(task.dueDate, null)
  assert.ok(!Number.isNaN(Date.parse(task.createdAt)))
  assert.equal(task.updatedAt, task.createdAt)
})

test('guarda e consulta tarefas na memória', () => {
  const store = new TaskStore()
  const task = store.create({
    title: 'Revisar algoritmos',
    description: 'Resolver três exercícios',
    status: 'doing',
    priority: 'high',
    dueDate: '2026-12-10',
  })

  assert.deepEqual(store.getAll(), [task])
  assert.deepEqual(store.getById(task.id), task)
  assert.equal(store.getById('id-inexistente'), undefined)
})

test('não permite alterar a memória interna pela resposta', () => {
  const store = new TaskStore()
  const created = store.create({ title: 'Tarefa original' })
  created.title = 'Alterada fora do armazenamento'

  const listed = store.getAll()
  listed[0].title = 'Outra alteração'

  assert.equal(store.getById(created.id)?.title, 'Tarefa original')
})

test('cada instância possui sua própria lista', () => {
  const first = new TaskStore()
  const second = new TaskStore()
  first.create({ title: 'Somente na primeira lista' })

  assert.equal(first.getAll().length, 1)
  assert.deepEqual(second.getAll(), [])
})

test('atualiza uma tarefa sem alterar as demais', () => {
  const store = new TaskStore()
  const first = store.create({ title: 'Primeira tarefa' })
  const second = store.create({ title: 'Segunda tarefa' })

  const updated = store.update(first.id, { status: 'doing', priority: 'high' })

  assert.equal(updated?.status, 'doing')
  assert.equal(updated?.priority, 'high')
  assert.equal(updated?.title, 'Primeira tarefa')
  assert.ok(!Number.isNaN(Date.parse(updated?.updatedAt ?? '')))
  assert.deepEqual(store.getById(second.id), second)
  assert.equal(store.update('inexistente', { status: 'done' }), undefined)
})

test('exclui tarefa sem afetar as outras', () => {
  const store = new TaskStore()
  const first = store.create({ title: 'Excluir' })
  const second = store.create({ title: 'Manter' })

  assert.equal(store.delete(first.id), true)
  assert.equal(store.delete(first.id), false)
  assert.deepEqual(store.getAll(), [second])
})
