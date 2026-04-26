import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    name: 'home',
    redirect: '/workspace/default-sheet',
  },
  {
    path: '/workspace/:sheetId',
    name: 'workspace',
    component: () => import('../views/WorkspaceView.vue'),
    props: true,
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

export default router
