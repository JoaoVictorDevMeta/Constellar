// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render } from '@testing-library/react'
import { TasksScene } from '@/components/tasks/TasksScene'
import { getMockSkyGraph } from '@/lib/mock/sky-tasks'

beforeAll(() => {
  class RO {
    cb: ResizeObserverCallback
    constructor(cb: ResizeObserverCallback) {
      this.cb = cb
    }
    observe(el: Element) {
      this.cb(
        [{ target: el, contentRect: { width: 1280, height: 800 } } as ResizeObserverEntry],
        this as unknown as ResizeObserver,
      )
    }
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', RO)
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  }))
  vi.stubGlobal('requestAnimationFrame', () => 0)
  vi.stubGlobal('cancelAnimationFrame', () => {})
  HTMLCanvasElement.prototype.getContext = (() => null) as never
})

describe('TasksScene smoke', () => {
  it('renderiza estrelas, controles de zoom e painel Aparência', async () => {
    const now = Date.UTC(2026, 11, 20)
    const { tasks, links } = getMockSkyGraph(now)
    const { container, getByLabelText, queryByRole } = render(
      <TasksScene initialTasks={tasks} links={links} now={now} />,
    )
    await act(async () => {})

    const nodes = container.querySelectorAll('g[role="button"]')
    expect(nodes.length).toBe(tasks.length)
    expect(getByLabelText('Aumentar zoom')).toBeTruthy()
    expect(getByLabelText('Diminuir zoom')).toBeTruthy()

    expect(queryByRole('dialog', { name: 'Aparência' })).toBeNull()
    await act(async () => {
      fireEvent.click(getByLabelText('Aparência'))
    })
    const dialog = queryByRole('dialog', { name: 'Aparência' })
    expect(dialog).toBeTruthy()
    expect(dialog?.className).not.toContain('glass')
    expect(dialog?.className).toContain('bg-[#18191e]')

    const sciFiBtn = dialog?.querySelector('[data-font-preview="scifi"]') as HTMLButtonElement | null
    expect(sciFiBtn).toBeTruthy()
    await act(async () => {
      fireEvent.click(sciFiBtn!)
    })
    expect(document.documentElement.getAttribute('data-font')).toBe('scifi')
    expect(window.localStorage.getItem('constellar-font')).toBe('scifi')
  })
})