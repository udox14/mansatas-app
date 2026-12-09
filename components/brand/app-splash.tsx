// Splash screen saat aplikasi pertama dibuka (sekali per sesi browser/WebView).
//
// Cara kerja (tanpa React state, supaya tampil sebelum JS bundle dimuat):
// 1. SPLASH_HEAD_SCRIPT (di <head>) menambah class `splash-active` pada <html>
//    jika splash belum pernah tampil di sesi ini. Tanpa class itu splash tersembunyi,
//    jadi pengguna tanpa JavaScript / browser otomatis tidak pernah melihatnya.
// 2. <AppSplash /> dirender di server sebagai elemen pertama <body>; animasinya CSS murni
//    (lihat bagian "Splash screen" di app/globals.css).
// 3. SPLASH_DISMISS_SCRIPT menunggu animasi selesai + halaman `load` (maks ±4 detik),
//    lalu menambah `splash-leaving` → `splash-done`. Elemen tidak dihapus dari DOM
//    agar tidak bentrok dengan hydration React.

import { MansatasWordmark } from './mansatas-wordmark'

const SESSION_KEY = 'mansatas_splash_seen'

export const SPLASH_HEAD_SCRIPT = `(function(){var d=document.documentElement;try{if(navigator.webdriver||sessionStorage.getItem('${SESSION_KEY}')==='1')return;sessionStorage.setItem('${SESSION_KEY}','1');d.classList.add('splash-active');window.__mansatasSplashStart=Date.now()}catch(e){}})()`

export const SPLASH_DISMISS_SCRIPT = `(function(){var d=document.documentElement;if(!d.classList.contains('splash-active'))return;var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;var minMs=reduce?400:1800;var start=window.__mansatasSplashStart||Date.now();var started=false;function hide(){if(started)return;started=true;setTimeout(function(){d.classList.add('splash-leaving');setTimeout(function(){d.classList.add('splash-done');d.classList.remove('splash-active','splash-leaving')},450)},Math.max(0,minMs-(Date.now()-start)))}if(document.readyState==='complete')hide();else window.addEventListener('load',hide,{once:true});setTimeout(hide,4000)})()`

export function AppSplash() {
  return (
    <div id="mansatas-splash" aria-hidden="true" suppressHydrationWarning>
      <MansatasWordmark className="splash-mark" />
    </div>
  )
}
