// Lokasi: app/layout.tsx
import type { Metadata, Viewport } from "next"
import "./globals.css"
import { GlobalAlertProvider } from '@/components/ui/global-alert'
import { MobileRuntime } from '@/components/native/mobile-runtime'
import { headers } from 'next/headers'
import { getSystemSettingBoolean, SYSTEM_SETTING_KEYS } from '@/lib/system-settings'
import { AppSplash, SPLASH_DISMISS_SCRIPT, SPLASH_HEAD_SCRIPT } from '@/components/brand/app-splash'

export const metadata: Metadata = {
  title: "MANSATAS App",
  description: "MANSATAS App - MAN 1 Tasikmalaya Management Application",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/icon-192x192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png"
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "MANSATAS",
  },
  formatDetection: {
    telephone: false,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#020617" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: 'cover',
  maximumScale: 1,
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const requestHeaders = await headers()
  const nonce = requestHeaders.get('x-nonce') || undefined
  const userAgent = requestHeaders.get('user-agent') || ''
  const isNativeApp = /MANSATAS_APP_NATIVE/i.test(userAgent)
  const isAndroidRequest = !isNativeApp && /android/i.test(userAgent)
  const androidPlayStoreRequired = await getSystemSettingBoolean(
    SYSTEM_SETTING_KEYS.androidPlayStoreRequired,
    false
  ).catch(() => false)
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        {/* Anti-flicker: baca localStorage SEBELUM React hydration */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var d=localStorage.getItem('mansatas_dark');if(d==='true')document.documentElement.classList.add('dark')}catch(e){}})()`,
          }}
        />
        {/* Splash: tandai <html> sebelum <body> dirender agar splash langsung tampil (sekali per sesi) */}
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: SPLASH_HEAD_SCRIPT }} />
        {/* PWA: Apple touch icon */}
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        {/* PWA: Register service worker */}
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `
              window.__MANSATAS_DEFERRED_PWA_PROMPT = null;
              window.addEventListener('beforeinstallprompt', function(event) {
                event.preventDefault();
                window.__MANSATAS_DEFERRED_PWA_PROMPT = event;
                window.dispatchEvent(new Event('mansatas-pwa-install-ready'));
              });
              window.addEventListener('appinstalled', function() {
                window.__MANSATAS_DEFERRED_PWA_PROMPT = null;
              });
              if ('serviceWorker' in navigator) {
                var hadServiceWorkerController = !!navigator.serviceWorker.controller;
                var serviceWorkerReloading = false;
                navigator.serviceWorker.addEventListener('controllerchange', function() {
                  if (!hadServiceWorkerController || serviceWorkerReloading) return;
                  var isNativeApp = !!(window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform());
                  if (isNativeApp || document.visibilityState !== 'visible' || !navigator.onLine) {
                    window.dispatchEvent(new Event('mansatas-sw-update-available'));
                    return;
                  }
                  serviceWorkerReloading = true;
                  window.location.reload();
                });
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(function(registration) {
                    registration.update().catch(function() {});
                    registration.onupdatefound = function() {
                      var installingWorker = registration.installing;
                      if (installingWorker == null) return;
                      installingWorker.onstatechange = function() {
                        if (installingWorker.state === 'installed') {
                          if (navigator.serviceWorker.controller) {
                            window.dispatchEvent(new Event('mansatas-sw-update-available'));
                          }
                        }
                      };
                    };
                  }).catch(function() {});
                });
              }
            `,
          }}
        />
      </head>
      <body style={{ fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, sans-serif" }}>
        <AppSplash />
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: SPLASH_DISMISS_SCRIPT }} />
        <GlobalAlertProvider />
        <MobileRuntime
          androidPlayStoreRequired={androidPlayStoreRequired}
          isAndroidRequest={isAndroidRequest}
        />
        {children}
      </body>
    </html>
  )
}
