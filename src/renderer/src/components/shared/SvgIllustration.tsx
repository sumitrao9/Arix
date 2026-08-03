import React from 'react'

interface SvgIllustrationProps {
  type:
    | 'empty'
    | 'search'
    | 'error'
    | 'loading'
    | 'success'
    | 'empty-downloads'
    | 'empty-templates'
    | 'empty-history'
  size?: number
  style?: React.CSSProperties
}

const ILLUSTRATIONS: Record<string, (size: number) => React.ReactElement> = {
  empty: (s) => (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      opacity={0.3}
    >
      <path
        d="M21 6H3C1.89543 6 1 6.89543 1 8V16C1 17.1046 1.89543 18 3 18H21C22.1046 18 23 17.1046 23 16V8C23 6.89543 22.1046 6 21 6Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M1 8L12 15L23 8" stroke="currentColor" strokeWidth="1.5" fill="none" />
      <circle cx="8" cy="10" r="1" fill="currentColor" />
      <circle cx="16" cy="10" r="1" fill="currentColor" />
    </svg>
  ),

  search: (s) => (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      opacity={0.3}
    >
      <circle cx="10" cy="10" r="6" stroke="currentColor" strokeWidth="1.5" />
      <path d="M15 15L19 19" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="10" cy="10" r="2" fill="currentColor" />
    </svg>
  ),

  error: (s) => (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      opacity={0.3}
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M12 8V12M12 16H12.01"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  ),

  loading: (s) => (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      opacity={0.3}
    >
      <circle
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeDasharray="31.4"
        strokeLinecap="round"
      >
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0 12 12"
          to="360 12 12"
          dur="1s"
          repeatCount="indefinite"
        />
      </circle>
    </svg>
  ),

  success: (s) => (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      opacity={0.3}
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M8 12L10 14L16 10"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),

  'empty-downloads': (s) => (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      opacity={0.3}
    >
      <path
        d="M21.252 15.862C21.714 15.057 22 14.151 22 13.069V5C22 4.448 21.552 4 21 4H8C7.448 4 7 4.448 7 5V10C7 11.104 7.611 12.035 8.5 12.64L8.5 20C8.5 21.104 9.396 22 10.5 22H17.5C19.433 22 21.217 20.795 21.664 19L21.252 15.862Z"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M4.5 13C3.672 13 3 12.328 3 11.5C3 10.853 3.364 10.283 3.937 10.008C3.976 9.531 4.198 9.093 4.566 8.775C4.792 8.56 5.087 8.383 5.434 8.267C5.563 7.121 6.498 6.219 7.649 6.089C7.794 5.197 8.586 4.5 9.5 4.5C10.959 4.5 12.124 5.774 12.3 7.211C13.263 7.436 14 8.323 14 9.4C14 10.545 13.166 11.509 12.035 11.815C11.917 11.844 11.8 11.863 11.681 11.874V20C11.681 20.552 11.233 21 10.681 21L10.5 21"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path d="M15 16L15 10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M12 13L18 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),

  'empty-templates': (s) => (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      opacity={0.3}
    >
      <path
        d="M9 11H15M9 15H15M9 7H15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="7" y="7" width="10" height="10" rx="1" fill="currentColor" opacity={0.1} />
    </svg>
  ),

  'empty-history': (s) => (
    <svg
      width={s}
      height={s}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      opacity={0.3}
    >
      <path
        d="M2 12C2 7.58172 5.58172 4 10 4C13.3125 4 16.1458 6.1625 17.4179 9.52752C18.363 11.7125 18.363 14.2875 17.4179 16.4724C16.1458 19.8375 13.3125 22 10 22C5.58172 22 2 18.4183 2 14C2 13.3333 2.08172 12.6817 2.23627 12.0503"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M8 12L12 12M12 12L12 8M12 12V16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="8" r="2" fill="currentColor" />
    </svg>
  )
}

export const SvgIllustration: React.FC<SvgIllustrationProps> = ({ type, size = 48, style }) => {
  const render = ILLUSTRATIONS[type] || ILLUSTRATIONS.empty
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', ...style }}>
      {render(size)}
    </div>
  )
}
