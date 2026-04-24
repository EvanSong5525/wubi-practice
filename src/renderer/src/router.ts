import { createRouter, createMemoryHistory, type RouteRecordRaw } from 'vue-router'
import LessonView from './views/LessonView.vue'
import NoteView from './views/NoteView.vue'
import ErrorsView from './views/ErrorsView.vue'
import ChaiziView from './views/ChaiziView.vue'

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/lesson' },
  { path: '/lesson', component: LessonView },
  { path: '/lesson/:id', component: LessonView, props: true },
  { path: '/errors', component: ErrorsView },
  { path: '/chaizi', component: ChaiziView },
  { path: '/note', component: NoteView }
]

export const router = createRouter({
  history: createMemoryHistory(),
  routes
})
