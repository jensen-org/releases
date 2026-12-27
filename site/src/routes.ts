import type { RouteRecordRaw } from 'vue-router'

const LegalPage = () => import('./pages/LegalPage.vue')

export const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: () => import('./pages/Landing.vue') },
  { path: '/demo', name: 'demo', component: () => import('./pages/Demo.vue') },
  { path: '/manifesto', name: 'manifesto', component: () => import('./pages/Manifesto.vue') },
  { path: '/blog', name: 'blog', component: () => import('./pages/Blog.vue') },
  { path: '/blog/:slug', name: 'article', component: () => import('./pages/Article.vue'), props: true },
  { path: '/privacy', component: LegalPage, children: [{ path: '', name: 'privacy', component: () => import('../../docs/legal/privacy.md') }] },
  { path: '/terms', component: LegalPage, children: [{ path: '', name: 'terms', component: () => import('../../docs/legal/terms.md') }] },
  { path: '/license', component: LegalPage, children: [{ path: '', name: 'license', component: () => import('../../LICENSE.md') }] },
  { path: '/legal', component: LegalPage, children: [{ path: '', name: 'legal', component: () => import('../../docs/legal/legal-notice.md') }] },
  { path: '/accessibility', component: LegalPage, children: [{ path: '', name: 'accessibility', component: () => import('../../docs/legal/accessibility.md') }] },
  { path: '/404', name: 'not-found', component: () => import('./pages/NotFound.vue') },
  { path: '/:pathMatch(.*)*', component: () => import('./pages/NotFound.vue') },
]
