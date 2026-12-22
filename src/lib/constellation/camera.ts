import { CAMERA } from './config'
import type { Bounds, Point, Size } from './types'

export interface Camera {
  x: number
  y: number
  zoom: number
}

export interface Insets {
  left: number
  right: number
  top: number
  bottom: number
}

export const NO_INSETS: Insets = { left: 0, right: 0, top: 0, bottom: 0 }

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

export function minZoomFor(world: Size, viewport: Size, insets: Insets = NO_INSETS): number {
  const w = Math.max(1, viewport.width - insets.left - insets.right)
  const h = Math.max(1, viewport.height - insets.top - insets.bottom)
  return Math.max(CAMERA.minZoom, Math.min(w / Math.max(1, world.width), h / Math.max(1, world.height)))
}

function clampAxis(
  pos: number,
  worldSize: number,
  viewSize: number,
  zoom: number,
  insetStart: number,
  insetEnd: number,
): number {
  const span = viewSize / zoom
  const s = insetStart / zoom
  const e = insetEnd / zoom
  const minPos = 0 - s
  const maxPos = worldSize - span + e
  if (worldSize <= span - s - e) return Math.max(minPos, (worldSize - span) / 2 + (e - s) / 2)
  return clamp(pos, minPos, maxPos)
}

export function clampCamera(
  cam: Camera,
  world: Size,
  viewport: Size,
  insets: Insets = NO_INSETS,
): Camera {
  const zoom = clamp(cam.zoom, minZoomFor(world, viewport, insets), CAMERA.maxZoom)
  return {
    zoom,
    x: clampAxis(cam.x, world.width, viewport.width, zoom, insets.left, insets.right),
    y: clampAxis(cam.y, world.height, viewport.height, zoom, insets.top, insets.bottom),
  }
}

export function centerCamera(
  point: Point,
  zoom: number,
  viewport: Size,
  insets: Insets = NO_INSETS,
): Camera {
  const cx = (insets.left + (viewport.width - insets.right)) / 2
  const cy = (insets.top + (viewport.height - insets.bottom)) / 2
  return { x: point.x - cx / zoom, y: point.y - cy / zoom, zoom }
}

export function fitBounds(
  bounds: Bounds,
  viewport: Size,
  insets: Insets = NO_INSETS,
  opts: { padding?: number; maxZoom?: number } = {},
): Camera {
  const padding = opts.padding ?? CAMERA.framePadding
  const maxZoom = opts.maxZoom ?? CAMERA.frameMaxZoom
  const availW = Math.max(1, viewport.width - insets.left - insets.right - padding * 2)
  const availH = Math.max(1, viewport.height - insets.top - insets.bottom - padding * 2)
  const bw = Math.max(1, bounds.right - bounds.left)
  const bh = Math.max(1, bounds.bottom - bounds.top)
  const zoom = clamp(Math.min(availW / bw, availH / bh, maxZoom), CAMERA.minZoom, CAMERA.maxZoom)
  return centerCamera(
    { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 },
    zoom,
    viewport,
    insets,
  )
}

export function zoomAt(cam: Camera, zoom: number, screen: Point): Camera {
  const wx = cam.x + screen.x / cam.zoom
  const wy = cam.y + screen.y / cam.zoom
  return { x: wx - screen.x / zoom, y: wy - screen.y / zoom, zoom }
}

export function ensureVisible(
  cam: Camera,
  point: Point,
  viewport: Size,
  insets: Insets = NO_INSETS,
  margin = 0,
): Camera {
  const sx = (point.x - cam.x) * cam.zoom
  const sy = (point.y - cam.y) * cam.zoom
  const minX = insets.left + margin
  const maxX = viewport.width - insets.right - margin
  const minY = insets.top + margin
  const maxY = viewport.height - insets.bottom - margin
  let { x, y } = cam
  if (sx < minX) x = point.x - minX / cam.zoom
  else if (sx > maxX) x = point.x - maxX / cam.zoom
  if (sy < minY) y = point.y - minY / cam.zoom
  else if (sy > maxY) y = point.y - maxY / cam.zoom
  return { x, y, zoom: cam.zoom }
}

export function viewCenter(cam: Camera, viewport: Size, insets: Insets = NO_INSETS): Point {
  return {
    x: cam.x + (insets.left + (viewport.width - insets.right)) / 2 / cam.zoom,
    y: cam.y + (insets.top + (viewport.height - insets.bottom)) / 2 / cam.zoom,
  }
}

export const worldToScreen = (cam: Camera, p: Point): Point => ({
  x: (p.x - cam.x) * cam.zoom,
  y: (p.y - cam.y) * cam.zoom,
})

export const screenToWorld = (cam: Camera, p: Point): Point => ({
  x: cam.x + p.x / cam.zoom,
  y: cam.y + p.y / cam.zoom,
})