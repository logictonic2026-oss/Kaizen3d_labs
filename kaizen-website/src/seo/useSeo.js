import { useEffect } from 'react'
import { seoFor, structuredDataFor } from './config.js'
import { headTagList } from './head.js'

// Keeps <head> in step with the current route after client-side navigation.
export function useSeo(pathname) {
  useEffect(() => {
    const meta = seoFor(pathname)
    document.title = meta.title
    for (const [tag, attrs] of headTagList(meta)) {
      const [key, value] = attrs.rel ? ['rel', attrs.rel] : attrs.property ? ['property', attrs.property] : ['name', attrs.name]
      let el = document.head.querySelector(`${tag}[${key}="${value}"]`)
      if (!el) {
        el = document.createElement(tag)
        el.setAttribute('data-seo', '')
        document.head.appendChild(el)
      }
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
    }
    let ld = document.head.querySelector('script[type="application/ld+json"][data-seo]')
    if (!ld) {
      ld = document.createElement('script')
      ld.type = 'application/ld+json'
      ld.setAttribute('data-seo', '')
      document.head.appendChild(ld)
    }
    ld.textContent = JSON.stringify(structuredDataFor(meta.path))
  }, [pathname])
}
