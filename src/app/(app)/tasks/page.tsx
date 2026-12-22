import type { Metadata } from 'next'
import { io } from 'next/cache'
import { Suspense } from 'react'
import { TasksScene } from '@/components/tasks/TasksScene'
import { getMockSkyGraph } from '@/lib/mock/sky-tasks'
import { sanitizeTasks } from '@/lib/tasks/sanitize'

export const metadata: Metadata = { title: 'Seu céu — Constellar' }

export default function TasksPage() {
  return (
    <Suspense fallback={<main className="h-dvh w-full" />}>
      <TasksContent />
    </Suspense>
  )
}

async function TasksContent() {
  await io()
  // eslint-disable-next-line react-hooks/purity -- io() excludes this read from prerendering
  const now = Date.now()
  const { tasks, links } = getMockSkyGraph(now)
  return <TasksScene initialTasks={sanitizeTasks(tasks)} links={links} now={now} />
}
