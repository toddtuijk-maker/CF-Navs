import { describe, expect, it, vi } from 'vitest'
import { JSDOM } from 'jsdom'
import { SITE_CANONICAL } from '../../shared/siteSeo'
import { getSiteConfig } from '../../worker/lib/db'
import { preventHtmlIndexing, rewriteSiteHome, siteRobots, siteSeoHead, siteSitemap } from '../../worker/lib/siteSeo'

vi.mock('../../worker/lib/db', () => ({ getSiteConfig: vi.fn() }))

const db = {} as D1Database
const config = vi.mocked(getSiteConfig)

describe('production SEO', () => {
  it('publishes one canonical URL and safely escapes a configurable site name', () => {
    const name = 'A & B "</script><script>alert(1)</script>'
    const document = new JSDOM('<!doctype html><head>' + siteSeoHead(name) + '</head>').window.document

    expect(document.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe(SITE_CANONICAL)
    expect(document.querySelector('meta[property="og:site_name"]')?.getAttribute('content')).toBe(name)
    expect(document.scripts).toHaveLength(1)
    expect(JSON.parse(document.scripts[0].textContent)).toMatchObject({ name, url: SITE_CANONICAL })
    expect(document.querySelector('meta[name="google-site-verification"]')).not.toBeNull()
    expect(document.querySelector('meta[name="msvalidate.01"]')).not.toBeNull()
  })

  it('uses the canonical URL in the sitemap and robots file', async () => {
    config.mockResolvedValueOnce({ public_mode: true, site_title: '零号协议' })
    const sitemap = await siteSitemap(db)
    expect(sitemap.status).toBe(200)
    expect(await sitemap.text()).toContain('<loc>' + SITE_CANONICAL + '</loc>')
    expect(await siteRobots().text()).toContain('Sitemap: ' + SITE_CANONICAL + 'sitemap.xml')
  })

  it('keeps private or unavailable site data out of the search index', async () => {
    config.mockResolvedValueOnce({ public_mode: false, site_title: '私密站点' })
    expect((await siteSitemap(db)).status).toBe(404)
    config.mockRejectedValueOnce(new Error('database unavailable'))
    const response = new Response('<title>CF-Navs</title>', { headers: { 'Content-Type': 'text/html' } })
    const home = await rewriteSiteHome(response, db)
    expect(home.headers.get('X-Robots-Tag')).toBe('noindex')
    expect(await home.text()).toBe('<title>CF-Navs</title>')
    expect(preventHtmlIndexing(new Response('body')).headers.get('X-Robots-Tag')).toBeNull()
  })
})
