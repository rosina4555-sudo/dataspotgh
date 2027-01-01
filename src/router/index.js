import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import { getSession, isAdmin } from '../lib/auth'
import { applyRouteSeo } from '../lib/seo'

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
      meta: {
        noindex: true,
        seo: {
          title: 'Sign In | DataSpot GH – Cheap Data Bundles in Ghana',
          description:
            'Sign in to your DataSpot GH account to buy cheap MTN, Telecel, AirtelTigo and MashUp data bundles, track orders and manage your account.',
        },
      },
    },
    {
      path: '/signup',
      name: 'signup',
      component: () => import('../views/SignupView.vue'),
      meta: {
        seo: {
          title: 'Create a Free Account or Become a Data Agent in Ghana | DataSpot GH',
          description:
            'Create a free DataSpot GH account to buy cheap data bundles in Ghana for MTN, Telecel, AirtelTigo and MashUp. Save numbers, track orders, or become a data agent and open your own store.',
        },
      },
    },
    {
      path: '/about',
      name: 'about',
      component: () => import('../views/AboutView.vue'),
      meta: {
        seo: {
          title: 'About DataSpot GH | Cheap Data Bundles in Ghana',
          description:
            'Learn about DataSpot GH, the online shop for cheap MTN, Telecel, AirtelTigo and MashUp data bundles and MTN AFA registrations in Ghana.',
        },
      },
    },
    {
      path: '/store/:slug',
      name: 'store',
      component: () => import('../views/StoreView.vue'),
      meta: {
        bareLayout: true,
        title: 'Store',
        seo: {
          title: 'Buy Data Bundles Online in Ghana | DataSpot GH',
          description:
            'Buy cheap data bundles in Ghana from a DataSpot GH agent store. Get MTN, Telecel, AirtelTigo and MashUp data with Mobile Money payment.',
          image: 'https://dataspotgh.online/og-store.jpg',
          imageAlt: 'DataSpot GH agent store – buy data bundles in Ghana',
        },
      },
    },
    {
      path: '/dashboard',
      component: () => import('../views/dashboard/DashboardLayout.vue'),
      meta: {
        requiresAuth: true,
        appLayout: true,
        noindex: true,
        seo: { title: 'Dashboard | DataSpot GH' },
      },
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
      meta: { appLayout: true, noindex: true, seo: { title: 'Admin | DataSpot GH' } },
    },
  ],
})

router.afterEach((to) => {
  applyRouteSeo(to)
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
