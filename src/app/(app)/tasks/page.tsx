import type { Metadata } from 'next'
import { TasksScene } from '@/components/tasks/TasksScene'
import { getMockSkyGraph } from '@/lib/mock/sky-tasks'

export const metadata: Metadata = { title: 'Seu céu — Constellar' }


export default function TasksPage() {
  const { tasks, links } = getMockSkyGraph()
  return <TasksScene initialTasks={tasks} links={links} />
}
