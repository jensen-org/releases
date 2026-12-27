import { useHead } from '@unhead/vue'
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { posts } from '@/content/posts'
import release from '../../data/release.json'
import { AUTHOR_URL, REPO_URL, SITE_URL } from './links'

interface PageSeo { title: string; description: string; image: string; noindex?: boolean }

const PAGES: Record<string, PageSeo> = {
  home: { title: 'Jensen: the AI IDE for large, complex codebases', description: 'Jensen is a free AI IDE for large codebases. See which files a change reaches, and have coding agents plan before they build. macOS and Linux.', image: 'home' },
  demo: { title: 'Try Jensen in your browser | Jensen AI IDE', description: 'Try the Jensen AI IDE in your browser. Run a scripted agent, see which files import money.ts and edit the code. Nothing to install.', image: 'demo' },
  manifesto: { title: 'Never guess: the Jensen manifesto', description: 'Why we built Jensen to map your imports, say what it doesn’t know and ask coding agents to plan first.', image: 'manifesto' },
  blog: { title: 'Notes on building Jensen | Jensen blog', description: 'Engineering posts on building an AI IDE for large codebases: code maps, import resolution and git guards for coding agents.', image: 'blog' },
  privacy: { title: 'Privacy notice | Jensen', description: 'What jensen-ide.com and the Jensen app collect: no cookies, no account, cookieless visit counts and your rights.', image: 'home' },
  terms: { title: 'Website terms of use | Jensen', description: 'The terms for using jensen-ide.com, its demo and its articles.', image: 'home' },
  license: { title: 'License agreement | Jensen', description: 'The Jensen End User License Agreement: free for business and professional use.', image: 'home' },
  legal: { title: 'Legal notice | Jensen', description: 'Who publishes Jensen, who hosts the site and where its open source licences are.', image: 'home' },
  accessibility: { title: 'Accessibility statement | Jensen', description: 'How jensen-ide.com approaches accessibility, its known limits and how to report a problem.', image: 'home' },
  'not-found': { title: 'Page not found | Jensen', description: 'This page does not exist on jensen-ide.com.', image: 'home', noindex: true },
}

export function seoFor(name: string, slug?: string): PageSeo & { path: string } {
  if (name === 'article') {
    const post = posts.find((entry) => entry.slug === slug)
    if (!post) return { ...PAGES['not-found']!, path: '/404' }
    return { title: `${post.title} | Jensen`, description: post.summary, image: 'blog', noindex: !post.ready, path: `/blog/${post.slug}` }
  }
  const page = PAGES[name] ?? PAGES['not-found']!
  return { ...page, path: name === 'home' ? '/' : name === 'not-found' || !PAGES[name] ? '/404' : `/${name}` }
}

function structuredData(name: string, seo: PageSeo & { path: string }) {
  const url = `${SITE_URL}${seo.path}`
  const publisher = { '@type': 'Organization', '@id': `${SITE_URL}/#org`, name: 'Jensen', url: `${SITE_URL}/`, logo: `${SITE_URL}/pwa-512x512.png`, sameAs: [REPO_URL, AUTHOR_URL] }
  const graph: object[] = [publisher, { '@type': 'WebSite', '@id': `${SITE_URL}/#site`, name: 'Jensen', url: `${SITE_URL}/`, publisher: { '@id': publisher['@id'] } }]
  if (name === 'home') {
    graph.push({ '@type': 'SoftwareApplication', name: 'Jensen', description: seo.description, applicationCategory: 'DeveloperApplication', operatingSystem: 'macOS, Linux', softwareVersion: release.version, downloadUrl: release.url, url, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' }, publisher: { '@id': publisher['@id'] } })
  } else {
    const crumbs = [{ name: 'Home', item: `${SITE_URL}/` }, ...(name === 'article' ? [{ name: 'Blog', item: `${SITE_URL}/blog` }] : []), { name: seo.title.split(' | ')[0]!, item: url }]
    graph.push({ '@type': 'BreadcrumbList', itemListElement: crumbs.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, ...crumb })) })
  }
  if (name === 'article' && !seo.noindex) graph.push({ '@type': 'BlogPosting', headline: seo.title.split(' | ')[0], description: seo.description, mainEntityOfPage: url, author: { '@type': 'Person', name: 'pallandir', url: AUTHOR_URL }, publisher: { '@id': publisher['@id'] } })
  return { '@context': 'https://schema.org', '@graph': graph }
}

export function usePageSeo() {
  const route = useRoute()
  const current = computed(() => {
    const name = String(route.name ?? 'not-found')
    const seo = seoFor(name, route.params.slug as string | undefined)
    return { name, seo }
  })
  useHead(computed(() => {
    const { name, seo } = current.value
    const url = `${SITE_URL}${seo.path}`
    const image = `${SITE_URL}/og/${seo.image}.png`
    return {
      htmlAttrs: { lang: 'en' },
      title: seo.title,
      meta: [
        { name: 'description', content: seo.description },
        { name: 'robots', content: seo.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large' },
        { property: 'og:type', content: name === 'article' ? 'article' : 'website' },
        { property: 'og:site_name', content: 'Jensen' },
        { property: 'og:locale', content: 'en_US' },
        { property: 'og:title', content: seo.title },
        { property: 'og:description', content: seo.description },
        { property: 'og:url', content: url },
        { property: 'og:image', content: image },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: seo.title },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: seo.title },
        { name: 'twitter:description', content: seo.description },
        { name: 'twitter:image', content: image },
      ],
      link: seo.noindex ? [] : [{ rel: 'canonical', href: url }],
      script: [{ type: 'application/ld+json', innerHTML: JSON.stringify(structuredData(name, seo)) }],
    }
  }))
}
