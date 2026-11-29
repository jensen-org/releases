import 'vanilla-cookieconsent/dist/cookieconsent.css'
import * as CookieConsent from 'vanilla-cookieconsent'
import { inject } from '@vercel/analytics'
import { trackDownloads } from './analytics'

const PRIVACY_URL = 'https://docs.jensen-ide.com/safety/privacy/'

let analyticsStarted = false

function startAnalytics(root: Document): void {
  if (analyticsStarted) return
  analyticsStarted = true
  inject()
  trackDownloads(root)
}

export function startConsent(root: Document): void {
  CookieConsent.run({
    guiOptions: {
      consentModal: { layout: 'box', position: 'bottom right', equalWeightButtons: true, flipButtons: false },
    },
    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: {},
    },
    onConsent: () => {
      if (CookieConsent.acceptedCategory('analytics')) startAnalytics(root)
    },
    onChange: ({ changedCategories }) => {
      if (!changedCategories.includes('analytics')) return
      if (CookieConsent.acceptedCategory('analytics')) startAnalytics(root)
      else location.reload()
    },
    language: {
      default: 'en',
      translations: {
        en: {
          consentModal: {
            title: 'Your choice on measurement',
            description: `We would like to count visits and downloads with Vercel Analytics. Nothing is measured unless you accept. <a href="${PRIVACY_URL}">Read the privacy notice</a>.`,
            acceptAllBtn: 'Accept all',
            acceptNecessaryBtn: 'Reject all',
            showPreferencesBtn: 'Manage preferences',
          },
          preferencesModal: {
            title: 'Cookie settings',
            acceptAllBtn: 'Accept all',
            acceptNecessaryBtn: 'Reject all',
            savePreferencesBtn: 'Save my choice',
            closeIconLabel: 'Close',
            sections: [
              {
                title: 'Strictly necessary',
                description: 'One cookie remembers your choice on this page. It cannot be turned off.',
                linkedCategory: 'necessary',
              },
              {
                title: 'Analytics',
                description: `Counts page views and download clicks with Vercel Analytics. <a href="${PRIVACY_URL}">What is measured</a>.`,
                linkedCategory: 'analytics',
              },
            ],
          },
        },
      },
    },
  }).catch((error: unknown) => {
    console.error('The consent banner failed to start, so analytics stay off', error)
  })
}
