import React from 'react'
import { cn } from '@/lib/utils'

interface WalrusLogoProps extends React.SVGProps<SVGSVGElement> {
  className?: string
  /** 'mascot' renders the full-color illustrated sticker walrus; 'mono' inherits currentColor. */
  variant?: 'mascot' | 'mono'
}

/**
 * Walrus wearing his jaunty Tam o' Shanter beret.
 * In 'mascot' mode, renders as a crisp flat-vector collector sticker with navy ink outlines.
 */
export function WalrusLogo({ className, variant = 'mascot', ...props }: WalrusLogoProps) {
  if (variant === 'mono') {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className={className}
        {...props}
      >
        <circle cx="12.5" cy="2.75" r="1.2" fill="currentColor" />
        <path
          d="M5.2 8.2C4.0 6.8 4.7 4.4 9.0 3.6C13.6 2.8 18.8 4.0 19.9 6.0C20.5 7.1 19.6 8.1 18.6 8.2Q12 7.1 5.2 8.2Z"
          fill="currentColor"
        />
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M6.3 9.3Q12 8.3 17.7 9.3L18.4 12.2C19.8 13.0 20.1 15.6 18.2 16.9C16.6 17.9 13.8 17.5 12.0 16.0C10.2 17.5 7.4 17.9 5.8 16.9C3.9 15.6 4.2 13.0 5.6 12.2L6.3 9.3ZM10.15 11.7a1.05 1.05 0 1 0 -2.1 0a1.05 1.05 0 1 0 2.1 0ZM15.95 11.7a1.05 1.05 0 1 0 -2.1 0a1.05 1.05 0 1 0 2.1 0ZM13.25 13.55a1.25 0.8 0 1 0 -2.5 0a1.25 0.8 0 1 0 2.5 0Z"
          fill="currentColor"
        />
        <path
          d="M7.2 17.9C7.1 19.9 7.6 21.6 8.3 22.4C9.1 21.5 9.6 19.8 9.6 17.8C8.8 18.1 8.0 18.1 7.2 17.9Z"
          fill="currentColor"
        />
        <path
          d="M16.8 17.9C16.9 19.9 16.4 21.6 15.7 22.4C14.9 21.5 14.4 19.8 14.4 17.8C15.2 18.1 16.0 18.1 16.8 17.9Z"
          fill="currentColor"
        />
      </svg>
    )
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={cn('dark:drop-shadow-[0_0_2px_rgba(255,247,234,0.45)]', className)}
      {...props}
    >
      {/* Plump caramel walrus shoulders & head */}
      <path
        d="M8.5 34.5C8.5 24 11.5 14.5 20 14.5C28.5 14.5 31.5 24 31.5 34.5C28 36.2 24.2 37 20 37C15.8 37 12 36.2 8.5 34.5Z"
        fill="#D69C72"
        stroke="#2A2F5A"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Soft cream belly highlight */}
      <path d="M14 35.8C14.5 31.6 16.8 29.5 20 29.5C23.2 29.5 25.5 31.6 26 35.8" fill="#F2D7B9" />
      {/* Jaunty navy Scottish beret */}
      <circle cx="21" cy="5.5" r="2.2" fill="#FF6BA7" stroke="#2A2F5A" strokeWidth="1.75" />
      <path
        d="M9.5 15.2C7.8 12.6 9.5 8.2 16.5 7.2C23.6 6.2 30.8 8.3 32.1 11.8C32.8 13.7 31.2 15.3 29.5 15.6C23.2 14.1 15.8 14.1 9.5 15.2Z"
        fill="#2A2F5A"
        stroke="#2A2F5A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Beret highlight band */}
      <path d="M12.2 13.9C17.2 12.8 22.8 12.8 28.4 13.9" stroke="#7E86C7" strokeWidth="1.5" strokeLinecap="round" />
      {/* Rosy cheek dots */}
      <circle cx="13.2" cy="22.8" r="2" fill="#FF9EBC" opacity="0.72" />
      <circle cx="26.8" cy="22.8" r="2" fill="#FF9EBC" opacity="0.72" />
      {/* Friendly eyes */}
      <circle cx="15.8" cy="19.8" r="1.6" fill="#2A2F5A" />
      <circle cx="16.3" cy="19.3" r="0.55" fill="#FFFFFF" />
      <circle cx="24.2" cy="19.8" r="1.6" fill="#2A2F5A" />
      <circle cx="24.7" cy="19.3" r="0.55" fill="#FFFFFF" />
      {/* Twin ivory tusks */}
      <path
        d="M14.2 27.6C14 30.8 14.6 33.1 15.6 34C16.7 33 17.3 30.7 17.2 27.7Z"
        fill="#FFF9EE"
        stroke="#2A2F5A"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M25.8 27.6C26 30.8 25.4 33.1 24.4 34C23.3 33 22.7 30.7 22.8 27.7Z"
        fill="#FFF9EE"
        stroke="#2A2F5A"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Plump whisker snout */}
      <path
        d="M20 22.4C17.6 21.8 13 22.7 13 25.6C13 27.8 15.4 29.1 17.8 28.6C18.9 28.4 19.6 27.7 20 27C20.4 27.7 21.1 28.4 22.2 28.6C24.6 29.1 27 27.8 27 25.6C27 22.7 22.4 21.8 20 22.4Z"
        fill="#F2D7B9"
        stroke="#2A2F5A"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Cute nose */}
      <ellipse cx="20" cy="23.2" rx="2.2" ry="1.4" fill="#2A2F5A" />
      {/* Tiny whisker dots */}
      <circle cx="15.8" cy="25.6" r="0.7" fill="#2A2F5A" />
      <circle cx="17.7" cy="26.4" r="0.7" fill="#2A2F5A" />
      <circle cx="24.2" cy="25.6" r="0.7" fill="#2A2F5A" />
      <circle cx="22.3" cy="26.4" r="0.7" fill="#2A2F5A" />
    </svg>
  )
}
