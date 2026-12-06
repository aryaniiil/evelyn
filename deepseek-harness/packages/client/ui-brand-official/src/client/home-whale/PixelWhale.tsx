/** Home frame layer: a decorative Evelyn mark below the Conversation content. */
import type { ReactNode } from 'react'
import type { GlobalStandardProps } from '@deepseek-ai/dsh-client-ui-slots/client'
import type { HeroFrameOwnerProps } from '@deepseek-ai/dsh-client-ui-conversation/client'
// Type-only: the `useTheme` standard prop merge.
import type {} from '@deepseek-ai/dsh-client-ui-theme/client'
import markUrl from '../assets/evelyn-mark.png'
import css from './PixelWhale.module.css'

/** Frame owner state, the theme standard prop, and the wrapped content. */
export type PixelWhaleProps = HeroFrameOwnerProps & Pick<GlobalStandardProps, 'useTheme'> & { children: ReactNode }

/**
 * Wrap the Conversation scroll body; while the home is shown, paint the Evelyn mark below the Conversation content.
 * @param props - the home state, the theme hook, and the wrapped scroll body.
 * @returns a layout-neutral frame around the children.
 */
export function PixelWhale({ hero, children }: PixelWhaleProps) {
  return (
    <div className={css.layer}>
      {hero && <img src={markUrl} className={css.canvas} aria-hidden="true" alt="" />}
      {children}
    </div>
  )
}
