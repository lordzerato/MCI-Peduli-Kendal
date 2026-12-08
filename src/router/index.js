import { createRouter, createWebHistory } from 'vue-router'
import HomeView from '../views/HomeView.vue'
import TentangView from '../views/TentangView.vue'
import KontakView from '../views/KontakView.vue'
import CabangView from '../views/CabangView.vue'
import RekeningView from '../views/RekeningView.vue'
import DonasiView from '../views/DonasiView.vue'
import SyahadatView from '../views/SyahadatView.vue'
import { bagianDari } from '../contentModel'
import { ensureSession, internalEnabled, pathMatches } from '../internal'

const routes = [
  { path: '/', name: 'home', component: HomeView, meta: { title: 'Mualaf Center Indonesia Peduli Kendal' } },
  { path: '/tentang', name: 'tentang', component: TentangView, meta: { title: 'Tentang Kami | Mualaf Center Indonesia Peduli Kendal' } },
  { path: '/kontak', name: 'kontak', component: KontakView, meta: { title: 'Kontak Kami | Mualaf Center Indonesia Peduli Kendal' } },
  // { path: '/cabang', name: 'cabang', component: CabangView, meta: { title: 'Pengurus/Relawan Daerah | Mualaf Center Indonesia Peduli Kendal' } },
  { path: '/rekening', name: 'rekening', component: RekeningView, meta: { title: 'Rekening Donasi | Mualaf Center Indonesia Peduli Kendal' } },
  { path: '/donasi', name: 'donasi', component: DonasiView, meta: { title: 'Donasi | Mualaf Center Indonesia Peduli Kendal' } },
  { path: '/syahadat', name: 'syahadat', component: SyahadatView, meta: { title: 'Syahadat | Mualaf Center Indonesia Peduli Kendal' } },
]

if (internalEnabled()) {
  routes.push(
    {
      path: '/:internalKey',
      name: 'internal-login',
      component: () => import('../views/InternalLoginView.vue'),
      beforeEnter: guardInternal,
      meta: { title: 'Masuk | Mualaf Center Indonesia Peduli Kendal', internalArea: true },
    },
    {
      path: '/:internalKey/ruang',
      name: 'internal-admin',
      component: () => import('../views/InternalAdminView.vue'),
      beforeEnter: guardInternal,
      meta: { title: 'Ruang Internal | Mualaf Center Indonesia Peduli Kendal', internalArea: true, requiresInternalAuth: true },
    },
    {
      path: '/:internalKey/ruang/:bagian',
      name: 'internal-bagian',
      component: () => import('../views/InternalBagianView.vue'),
      beforeEnter: guardInternal,
      meta: { title: 'Kelola Konten | Mualaf Center Indonesia Peduli Kendal', internalArea: true, requiresInternalAuth: true },
    },
  )
}

async function guardInternal(to) {
  if (!(await pathMatches(to.params.internalKey))) return { name: 'home', replace: true }
  if (to.meta.requiresInternalAuth) {
    const session = await ensureSession()
    if (!session) return { name: 'internal-login', params: { internalKey: to.params.internalKey }, replace: true }
  }
  if (to.name === 'internal-login') {
    const session = await ensureSession()
    if (session) return { name: 'internal-admin', params: { internalKey: to.params.internalKey }, replace: true }
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to) {
    if (to.hash) return { el: to.hash, top: 96, behavior: 'smooth' }
    return { top: 0 }
  },
  routes,
})

router.afterEach((to) => {
  const bagian = bagianDari(to.params.bagian)
  document.title = bagian
    ? `${bagian.judul} | Mualaf Center Indonesia Peduli Kendal`
    : (to.meta.title || 'Mualaf Center Indonesia Peduli Kendal')
  let robots = document.head.querySelector('meta[name="robots"]')
  let referrer = document.head.querySelector('meta[name="referrer"]')
  if (to.meta.internalArea) {
    if (!robots) {
      robots = document.createElement('meta')
      robots.setAttribute('name', 'robots')
      document.head.appendChild(robots)
    }
    robots.setAttribute('content', 'noindex, nofollow')
    if (!referrer) {
      referrer = document.createElement('meta')
      referrer.setAttribute('name', 'referrer')
      document.head.appendChild(referrer)
    }
    referrer.setAttribute('content', 'no-referrer')
  } else {
    robots?.remove()
    referrer?.remove()
  }
})

export default router
