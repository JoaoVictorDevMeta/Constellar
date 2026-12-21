// @vitest-environment jsdom
import { describe, expect, it, vi, beforeAll } from 'vitest'
import { act, render, fireEvent } from '@testing-library/react'
import { TasksScene } from '@/components/tasks/TasksScene'
import { getMockSkyGraph } from '@/lib/mock/sky-tasks'

beforeAll(() => {
  class RO {
    cb: ResizeObserverCallback
    constructor(cb: ResizeObserverCallback) { this.cb = cb }
    observe(el: Element) {
      this.cb([{ target: el, contentRect: { width: 1280, height: 800 } } as ResizeObserverEntry], this as unknown as ResizeObserver)
    }
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', RO)
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {} }))
  vi.stubGlobal('requestAnimationFrame', () => 0)
  vi.stubGlobal('cancelAnimationFrame', () => {})
  HTMLCanvasElement.prototype.getContext = (() => null) as never
})

describe('TasksScene', () => {
  it('renderiza uma estrela por task, linhas e alterna concluída', async () => {
    const { tasks, links } = getMockSkyGraph()
    const { container, getByText, getAllByRole } = render(<TasksScene initialTasks={tasks} links={links} />)
    await act(async () => {})
    const nodes = container.querySelectorAll('g[role="button"]')
    expect(nodes.length).toBe(tasks.length)
    expect(container.querySelectorAll('path[pathLength], path[pathlength]').length).toBe(links.length)
    expect(container.querySelectorAll('radialGradient, radialgradient').length).toBe(5)
    const done = [...nodes].filter((n) => n.getAttribute('data-done') === 'true').length
    expect(done).toBe(tasks.filter((t) => t.status === 'DONE').length)

    // clicar numa estrela abre o card; concluir muda data-done
    const first = [...nodes].find((n) => n.getAttribute('data-done') === 'false')!
    await act(async () => { fireEvent.click(first) })
    await act(async () => { fireEvent.click(getByText('Concluir tarefa')) })
    const after = [...container.querySelectorAll('g[role="button"]')].filter((n) => n.getAttribute('data-done') === 'true').length
    expect(after).toBe(done + 1)
    expect(getAllByRole('button').length).toBeGreaterThan(tasks.length)
  })
})
