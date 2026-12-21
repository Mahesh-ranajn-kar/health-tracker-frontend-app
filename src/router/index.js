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
      beforeEnter: () => localStorage.getItem('token') ? true : { name: 'login' },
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
      component:()=>import('../pages/goals/Goals.vue'),
      meta: { requiresAuth: true } 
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

export default router
