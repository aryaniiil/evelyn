'use client'

import { useState } from 'react'
import { API, type ProviderInfo } from '@/lib/api'

function initials(name: string): string {
  return name.split(/\s+/).map((word) => word[0]).join('').slice(0, 2).toUpperCase()
}

interface ProviderLogoProps {
  provider: ProviderInfo
  size?: number
}

export default function ProviderLogo({ provider, size = 24 }: ProviderLogoProps) {
  const [loaded, setLoaded] = useState(false)
  return (
    <span
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-md bg-white font-semibold text-black"
      style={{ width: size, height: size, fontSize: Math.max(8, Math.round(size * 0.36)) }}
    >
      {!loaded && <span>{initials(provider.name)}</span>}
      {provider.has_logo && (
        <img
          src={provider.logo_url.startsWith('http') ? provider.logo_url : `${API}${provider.logo_url}`}
          alt=""
          className="absolute inset-0 h-full w-full object-contain"
          onLoad={() => setLoaded(true)}
          onError={(event) => { event.currentTarget.style.display = 'none' }}
        />
      )}
    </span>
  )
}
