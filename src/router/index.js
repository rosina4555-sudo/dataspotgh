import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { getSession, isAdmin } from '../lib/auth'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../views/LoginView.vue'),
    },
    {
      path: '/signup',
      name: 'signup',
      component: () => import('../views/SignupView.vue'),
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
    },
    {
      path: '/store/:slug',
      name: 'store',
      component: () => import('../views/StoreView.vue'),
      meta: { bareLayout: true, title: 'Store' },
    },
    {
      path: '/dashboard',
      component: () => import('../views/dashboard/DashboardLayout.vue'),
      meta: { requiresAuth: true, appLayout: true },
      children: [
        {
          path: '',
          name: 'dashboard',
          component: () => import('../views/dashboard/OverviewView.vue'),
          meta: { requiresAuth: true, title: 'Overview' },
        },
        {
          path: 'buy-data',
          name: 'dashboard-buy',
          component: () => import('../views/dashboard/BuyDataView.vue'),
          meta: { requiresAuth: true, title: 'Buy data' },
        },
        {
          path: 'orders',
          name: 'dashboard-orders',
          component: () => import('../views/dashboard/OrdersView.vue'),
          meta: { requiresAuth: true, title: 'Orders' },
        },
        {
          path: 'afa-orders',
          name: 'dashboard-afa-orders',
          component: () => import('../views/dashboard/AfaOrdersView.vue'),
          meta: { requiresAuth: true, title: 'AFA orders' },
        },
        {
          path: 'transactions',
          name: 'dashboard-transactions',
          component: () => import('../views/dashboard/TransactionsView.vue'),
          meta: { requiresAuth: true, title: 'Transactions' },
        },
        {
          path: 'wallet',
          name: 'dashboard-wallet',
          component: () => import('../views/dashboard/WalletView.vue'),
          meta: { requiresAuth: true, title: 'Wallet' },
        },
        {
          path: 'profile',
          name: 'dashboard-profile',
          component: () => import('../views/dashboard/ProfileView.vue'),
          meta: { requiresAuth: true, title: 'Profile' },
        },
        {
          path: 'agent/store',
          name: 'dashboard-agent-store',
          component: () => import('../views/dashboard/AgentStoreView.vue'),
          meta: { requiresAuth: true, title: 'My store', agentOnly: true },
        },
        {
          path: 'agent/orders',
          name: 'dashboard-agent-orders',
          component: () => import('../views/dashboard/AgentStoreOrdersView.vue'),
          meta: { requiresAuth: true, title: 'Store orders', agentOnly: true },
        },
        {
          path: 'agent/afa-orders',
          name: 'dashboard-agent-afa-orders',
          component: () => import('../views/dashboard/AgentAfaOrdersView.vue'),
          meta: { requiresAuth: true, title: 'AFA orders', agentOnly: true },
        },
        {
          path: 'agent/earnings',
          name: 'dashboard-agent-earnings',
          component: () => import('../views/dashboard/AgentEarningsView.vue'),
          meta: { requiresAuth: true, title: 'Earnings', agentOnly: true },
        },
      ],
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('../views/AdminView.vue'),
      meta: { appLayout: true },
    },
  ],
})

router.beforeEach((to) => {
  if (to.matched.some((record) => record.meta.requiresAuth) && !getSession()) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  if (to.name === 'admin' && !isAdmin()) {
    return { name: 'login', query: { redirect: '/admin' } }
  }
  if (to.matched.some((record) => record.meta.agentOnly) && getSession()?.user?.role !== 'agent') {
    return { name: 'dashboard' }
  }
})

export default router
