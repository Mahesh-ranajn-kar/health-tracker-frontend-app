import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/",
      name: "welcome",
      component: () => import("../pages/home/HomePage.vue")
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('../auth/LoginPage.vue')
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: () => import("../pages/dashboard/Dashboard.vue")
    },
    {
      path: '/tweets',
      name: 'tweets',
      component: () => import('../pages/tweets/Tweets.vue')
    },
    {
      path: '/users',
      name: 'users',
      component: () => import("../pages/user-management/Users.vue")
    },
    {
      path: '/activities',
      name: 'activities',
      component: () => import('../pages/activities/ActivityFeed.vue'),
    },
    {
      path: '/manage-activities',
      name: 'manage-activities',
      component: () => import('../pages/activities/ManageActivities.vue'),
    },
    {
      path:'/goals',
      name:'goals',
      component:()=>import('../pages/goals/Goals.vue')
    },
    {
      path: '/profile',
      name: 'profile',
      component: () => import("../pages/profile/Profile.vue")
    },
    {
      path: '/settings',
      name: 'settings',
      beforeEnter: () => localStorage.getItem('token') ? true : { name: 'login' },
      component: () => import('../pages/settings/Settings.vue')
    },
    {
      path: '/:pathMatch(.*)*',
      redirect: '/'
    }
  ],
})

// Do not display private pages when the user has no authenticated session.
router.beforeEach(to => {
  const token = localStorage.getItem('token')
  if (!['welcome', 'login'].includes(to.name) && !token) {
    return { name: 'login' }
  } else if (['welcome', 'login'].includes(to.name) && token) {
    return { name: 'dashboard' }
  } else if (['users'].includes(to.name) && token) {
    let user = {}
    try { user = JSON.parse(localStorage.getItem('user') || '{}') } catch { user = {} }
    const role = String(user.role?.name || user.roleName || user.role || '').toLowerCase()
    const isAdmin = role === 'admin'
    if(!isAdmin) 
      return { name: 'dashboard' }
  }
  return true
})

export default router
