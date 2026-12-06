import markUrl from './assets/evelyn-mark.png'
import wordmarkUrl from './assets/evelyn-wordmark.png'
import type { SidebarBrandMarkOwnerProps } from '@deepseek-ai/dsh-client-ui-sidebar/client'

/**
 * Render the Evelyn mark with the presentation requested by its host surface.
 * @param props - Host-supplied mark presentation.
 * @returns the Evelyn mark image.
 */
export function OfficialBrandMark({ size }: SidebarBrandMarkOwnerProps) {
  return <img src={markUrl} width={size} height={size} alt="" aria-hidden="true" />
}

/**
 * Render the Evelyn name artwork without the independently slotted mark.
 * @returns the Evelyn wordmark image.
 */
export function OfficialBrandName() {
  return <img src={wordmarkUrl} height={24} alt="Evelyn" />
}
