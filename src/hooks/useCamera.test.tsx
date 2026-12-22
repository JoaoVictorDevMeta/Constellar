// @vitest-environment jsdom
import { useRef } from 'react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import { NO_INSETS, useCamera } from './useCamera'

beforeAll(() => {
  vi.stubGlobal('matchMedia', (q: string) => ({
    matches: false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  }))
})

afterEach(() => {
  cleanup()
})

function CameraHarness({
  onReady,
}: {
  onReady: (api: ReturnType<typeof useCamera>) => void
}) {
  const rootRef = useRef<HTMLDivElement>(null)
  const worldRef = useRef<HTMLDivElement>(null)
  const svgWorldRef = useRef<SVGGElement>(null)

  const camera = useCamera({
    rootRef,
    worldRef,
    svgWorldRef,
    world: { width: 4800, height: 3000 },
    viewport: { width: 1200, height: 800 },
    insets: NO_INSETS,
  })
  onReady(camera)

  return (
    <div ref={rootRef} data-testid="root">
      <svg width={1200} height={800}>
        <g ref={svgWorldRef} data-testid="svg-world" />
      </svg>
      <div ref={worldRef} data-testid="world-overlay" />
    </div>
  )
}

function pointerEvt(type: string, opts: PointerEventInit = {}) {
  const ev = new MouseEvent(type, { bubbles: true, cancelable: true, ...opts }) as unknown as PointerEvent
  Object.defineProperty(ev, 'pointerId', { value: opts.pointerId ?? 1 })
  Object.defineProperty(ev, 'pointerType', { value: opts.pointerType ?? 'mouse' })
  return ev
}

describe('useCamera drag behavior', () => {
  it('sai imediatamente do canto ao inverter a direção do arrasto', async () => {
    let camApi!: ReturnType<typeof useCamera>
    const { getByTestId } = render(<CameraHarness onReady={(c) => (camApi = c)} />)
    const root = getByTestId('root')

    await act(async () => {
      camApi.flyTo({ x: 800, y: 600 }, { zoom: 1, instant: true })
    })

    // Inicia arrasto e puxa muito além da borda superior-esquerda (até clamped em 0,0)
    await act(async () => {
      fireEvent(root, pointerEvt('pointerdown', { clientX: 500, clientY: 500, button: 0 }))
      fireEvent(root, pointerEvt('pointermove', { clientX: 510, clientY: 510 }))
      fireEvent(root, pointerEvt('pointermove', { clientX: 1400, clientY: 1400 }))
    })

    expect(camApi.getCamera().x).toBe(0)
    expect(camApi.getCamera().y).toBe(0)

    // Ao inverter apenas 40px, a câmera deve sair do canto imediatamente (sem precisar desfazer os ~890px extras)
    await act(async () => {
      fireEvent(root, pointerEvt('pointermove', { clientX: 1360, clientY: 1350 }))
    })

    expect(camApi.getCamera().x).toBeCloseTo(40, 1)
    expect(camApi.getCamera().y).toBeCloseTo(50, 1)

    await act(async () => {
      fireEvent(root, pointerEvt('pointerup', { clientX: 1360, clientY: 1350, button: 0 }))
    })

    expect(root.dataset.dragging).toBeUndefined()
    expect(getByTestId('svg-world').getAttribute('transform')).toContain('translate(-40.00, -50.00)')
  })

  it('ignora clique direito e limpa estado no blur da janela', async () => {
    let camApi!: ReturnType<typeof useCamera>
    const { getByTestId } = render(<CameraHarness onReady={(c) => (camApi = c)} />)
    const root = getByTestId('root')

    await act(async () => {
      camApi.flyTo({ x: 1000, y: 1000 }, { zoom: 1, instant: true })
    })
    const before = camApi.getCamera()

    // Clique direito não inicia arrasto
    await act(async () => {
      fireEvent(root, pointerEvt('pointerdown', { clientX: 400, clientY: 400, button: 2 }))
      fireEvent(root, pointerEvt('pointermove', { clientX: 500, clientY: 500 }))
    })
    expect(camApi.getCamera()).toEqual(before)
    expect(root.dataset.dragging).toBeUndefined()

    // Arrasto normal interrompido por blur limpa data-dragging
    await act(async () => {
      fireEvent(root, pointerEvt('pointerdown', { clientX: 400, clientY: 400, button: 0 }))
      fireEvent(root, pointerEvt('pointermove', { clientX: 420, clientY: 420 }))
    })
    expect(root.dataset.dragging).toBe('true')

    await act(async () => {
      window.dispatchEvent(new Event('blur'))
    })
    expect(root.dataset.dragging).toBeUndefined()
  })
})
