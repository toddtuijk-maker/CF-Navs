export const SITE_CANONICAL = 'https://dh.1hxy.cc.cd/'
export const SITE_DESCRIPTION =
  '零号协议是中文科技网址导航，按分类整理 AI 工具、VPS 与云服务器、海外号码与 eSIM、网络工具、跨境支付、效率工具和隐私资源。'

export function isSiteSeoHost(hostname: string): boolean {
  return hostname === 'dh.1hxy.cc.cd' || hostname === 'cf-navs.toddtuijk.workers.dev'
}

export function siteSeoTitle(siteName: string): string {
  return siteName + '｜AI 工具、VPS 与海外号码'
}
