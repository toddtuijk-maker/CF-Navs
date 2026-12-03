import { SITE_CANONICAL, SITE_DESCRIPTION, siteSeoTitle } from '../../shared/siteSeo'
import { getSiteConfig } from './db'
import verification from './siteVerification.json'

const sitemapUrl = new URL('sitemap.xml', SITE_CANONICAL).href

function htmlText(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[character] ?? character))
}

export function siteSeoHead(siteName: string): string {
  const title = htmlText(siteSeoTitle(siteName))
  const name = htmlText(siteName)
  const description = htmlText(SITE_DESCRIPTION)
  const schema = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: siteName,
    url: SITE_CANONICAL,
    description: SITE_DESCRIPTION,
    inLanguage: 'zh-CN',
  }).replace(/</g, '\\u003c')

  return [
    '<meta name="description" content="' + description + '">',
    '<link rel="canonical" href="' + SITE_CANONICAL + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:locale" content="zh_CN">',
    '<meta property="og:site_name" content="' + name + '">',
    '<meta property="og:url" content="' + SITE_CANONICAL + '">',
    '<meta property="og:title" content="' + title + '">',
    '<meta property="og:description" content="' + description + '">',
    '<meta name="google-site-verification" content="' + htmlText(verification.google) + '">',
    '<meta name="msvalidate.01" content="' + htmlText(verification.bing) + '">',
    '<script id="zero-protocol-website-schema" type="application/ld+json">' + schema + '</script>',
  ].join('\n')
}

export function siteRobots(): Response {
  return new Response('User-agent: *\nAllow: /\n\nSitemap: ' + sitemapUrl + '\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' },
  })
}

export async function siteSitemap(db: D1Database): Promise<Response> {
  if (!(await getSiteConfig(db)).public_mode) {
    return new Response('Not Found', { status: 404, headers: { 'Cache-Control': 'no-store' } })
  }
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    '<url><loc>' + SITE_CANONICAL + '</loc></url></urlset>\n',
    { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'no-cache' } },
  )
}

export function preventHtmlIndexing(response: Response): Response {
  if (!(response.headers.get('Content-Type') ?? '').includes('text/html')) return response

  const headers = new Headers(response.headers)
  headers.set('X-Robots-Tag', 'noindex')
  return new Response(response.body, {
    status: response.status, statusText: response.statusText, headers,
  })
}

export async function rewriteSiteHome(response: Response, db: D1Database): Promise<Response> {
  if (!response.ok || !(response.headers.get('Content-Type') ?? '').includes('text/html')) return response

  const site = await getSiteConfig(db).catch(() => null)
  if (!site?.public_mode) return preventHtmlIndexing(response)

  const siteName = site.site_title
  const intro = '<noscript><main><h1>' + htmlText(siteName) + '</h1><p>' + htmlText(SITE_DESCRIPTION) +
    '</p><p>启用 JavaScript 后即可按分类浏览书签和搜索。</p></main></noscript>'
  return new HTMLRewriter()
    .on('head > title', { element: (element) => { element.setInnerContent(siteSeoTitle(siteName)) } })
    .on('head', { element: (element) => { element.append(siteSeoHead(siteName), { html: true }) } })
    .on('body', { element: (element) => { element.prepend(intro, { html: true }) } })
    .transform(response)
}
