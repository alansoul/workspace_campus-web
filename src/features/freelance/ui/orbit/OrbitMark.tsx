'use client';

import React from 'react';

interface OrbitMarkProps {
  size?: number;
  className?: string;
}

/**
 * Original Northstar Orbit emblem — orbital trajectory ring + precision directional star.
 */
export function OrbitMark({ size = 32, className = '' }: OrbitMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <rect width="36" height="36" rx="10" fill="var(--orbit-primary, #6558F5)" />
      <ellipse
        cx="18"
        cy="18"
        rx="12.5"
        ry="6.5"
        transform="rotate(-28 18 18)"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <circle cx="27.2" cy="11.6" r="2.2" fill="var(--orbit-citrus, #D2F36B)" />
      <path
        d="M18 8.5L20.3 15.7L27.5 18L20.3 20.3L18 27.5L15.7 20.3L8.5 18L15.7 15.7L18 8.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}
