// Wordmark "MAN SATAS App" versi vektor (tanpa bingkai ikon).
// Dipakai di splash screen (components/brand/app-splash.tsx).
// Huruf memakai `currentColor`; aksen segitiga dan kata "App" memakai warna emas brand.

import type { SVGProps } from 'react'

export const MANSATAS_BRAND = {
  green: '#0F4F4B',
  cream: '#FBF7EE',
  gold: '#E3A93B',
} as const

const A_SHAPE = '0,60 27,0 54,60 40.8,60 27,29.3 13.2,60'
const A_ACCENT = '27,42.2 19,60 35,60'
const S_PATH = 'M38 14 C34 8 28 6 21 6 C12 6 6 11 6 18 C6 27 14 29 21 30.5 C30 32.5 36 36 36 43 C36 50 30 54 21 54 C13 54 7 51 4 46'

type WordmarkProps = Omit<SVGProps<SVGSVGElement>, 'viewBox'> & {
  /** Tampilkan kata "App" di bawah wordmark. */
  showApp?: boolean
  /** Warna aksen (segitiga & "App"). */
  accent?: string
  title?: string
}

export function MansatasWordmark({
  showApp = true,
  accent = MANSATAS_BRAND.gold,
  title = 'MANSATAS App',
  ...props
}: WordmarkProps) {
  return (
    <svg
      viewBox={showApp ? '0 0 268 178' : '0 0 268 134'}
      fill="currentColor"
      role="img"
      aria-label={title}
      {...props}
    >
      {/* Baris 1: MAN */}
      <g transform="translate(46 0)" data-wordmark-row="1">
        <polygon pathLength={1} data-letter="0" points="0,60 0,0 12,0 29,34 46,0 58,0 58,60 46,60 46,26 33,52 25,52 12,26 12,60" />
        <g transform="translate(65 0)">
          <polygon pathLength={1} data-letter="1" points={A_SHAPE} />
          <polygon data-accent="0" points={A_ACCENT} fill={accent} />
        </g>
        <polygon pathLength={1} data-letter="2" transform="translate(126 0)" points="0,60 0,0 12,0 38,40 38,0 50,0 50,60 38,60 12,20 12,60" />
      </g>

      {/* Baris 2: SATAS */}
      <g transform="translate(0 74)" data-wordmark-row="2">
        <path pathLength={1} data-letter="3" d={S_PATH} fill="none" stroke="currentColor" strokeWidth="12" />
        <g transform="translate(49 0)">
          <polygon pathLength={1} data-letter="4" points={A_SHAPE} />
          <polygon data-accent="1" points={A_ACCENT} fill={accent} />
        </g>
        <polygon pathLength={1} data-letter="5" transform="translate(110 0)" points="0,0 48,0 48,12 30,12 30,60 18,60 18,12 0,12" />
        <g transform="translate(165 0)">
          <polygon pathLength={1} data-letter="6" points={A_SHAPE} />
          <polygon data-accent="2" points={A_ACCENT} fill={accent} />
        </g>
        <path pathLength={1} data-letter="7" transform="translate(226 0)" d={S_PATH} fill="none" stroke="currentColor" strokeWidth="12" />
      </g>

      {showApp ? (
        <text
          data-wordmark-app
          x="139"
          y="172"
          textAnchor="middle"
          fill={accent}
          fontFamily="Inter, ui-sans-serif, system-ui, sans-serif"
          fontWeight={500}
          fontSize="26"
          letterSpacing="10"
        >
          App
        </text>
      ) : null}
    </svg>
  )
}
