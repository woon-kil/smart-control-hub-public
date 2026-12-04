import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'console',
      component: () => import('@/views/ConsoleView.vue'),
    },
    {
      path: '/devices',
      name: 'devices',
      component: () => import('@/views/DeviceListView.vue'),
    },
    {
      path: '/devices/:deviceKey',
      name: 'device-detail',
      component: () => import('@/views/DeviceDetailView.vue'),
      props: true,
    },
    {
      path: '/alarms',
      name: 'alarms',
      component: () => import('@/views/AlarmFeedView.vue'),
    },
    {
      path: '/audit',
      name: 'audit',
      component: () => import('@/views/AuditLogView.vue'),
    },
    {
      path: '/map',
      name: 'map',
      component: () => import('@/views/MapView.vue'),
    },
    {
      path: '/video',
      name: 'video-wall',
      component: () => import('@/views/VideoWallView.vue'),
    },
    {
      path: '/tech',
      name: 'tech',
      component: () => import('@/views/TechCenterView.vue'),
    },
    {
      path: '/harness/sse-recovery',
      name: 'sse-harness',
      component: () => import('@/views/SseRecoveryHarness.vue'),
    },
  ],
})

export default router
