import { resourceNavigationLinks } from '~/data/resource-navigation'
import type { AppLink } from '~/types/links'

// Keep the spacing of the existing footer link text nodes.
export const footerNavigationColumns = [
  {
    title: 'For couples',
    links: [
      { label: ' How It Works ', to: '/#how-it-works' },
      { label: ' Quiz: Will it Work for us? ', to: '/quiz' },
      { label: ' Pricing ', to: '/#pricing' },
      { label: 'Military', to: '/military-divorce' },
      { label: 'Special Needs', to: '/divorce-special-needs-children' },
      { label: ' FAQs ', to: '/faq' }
    ]
  },
  {
    title: 'For professionals',
    links: [
      { label: ' Attorneys ', to: '/attorneys' },
      { label: ' CDFAs® & Advisors ', to: '/cdfa' },
      { label: ' Join the Network ', action: 'network' }
    ]
  },
  {
    title: 'Resources',
    links: resourceNavigationLinks
  },
  {
    title: 'Company',
    links: [
      { label: ' About Us ', to: '/about-us' },
      { label: ' FAQ ', to: '/faq' },
      { label: ' Contact Us ', to: '/contact' },
      { label: ' Account Login ', action: 'login' }
    ]
  }
] as const satisfies readonly {
  title: string
  links: readonly (AppLink & { action?: 'login' | 'network' })[]
}[]
