import { useState, type ReactNode } from 'react'
import {
  Apple,
  CalendarDays,
  CircleCheckBig,
  Clapperboard,
  Dumbbell,
  FolderHeart,
  House,
  NotebookText,
  Settings,
  Shirt,
  ShoppingBag,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { motion as m, useSpring, useReducedMotion } from 'motion/react'
import type { Page } from '../contract'

export const icons: Record<Page, LucideIcon> = {
  Home: House,
  Planner: CircleCheckBig,
  Calendar: CalendarDays,
  Notes: NotebookText,
  Fitness: Dumbbell,
  Nutrition: Apple,
  Wardrobe: Shirt,
  Shopping: ShoppingBag,
  Finance: Wallet,
  Entertainment: Clapperboard,
  Collections: FolderHeart,
  Settings,
}

export function Brand() {
  return (
    <span className="brand">
      <img src="/icon.svg" width="38" height="38" alt="" />
      YourVerse
    </span>
  )
}

export function DepthCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  const rx = useSpring(0, { stiffness: 230, damping: 25 })
  const ry = useSpring(0, { stiffness: 230, damping: 25 })
  const reduce = useReducedMotion()
  return (
    <m.div
      className={'depth card ' + className}
      style={{ transformPerspective: 1100, rotateX: rx, rotateY: ry }}
      onPointerMove={(event) => {
        if (
          event.pointerType !== 'mouse' ||
          reduce ||
          ['reduced', 'subtle'].includes(document.documentElement.dataset.motion ?? '')
        )
          return
        const r = event.currentTarget.getBoundingClientRect()
        rx.set(-8 * ((event.clientY - r.top) / r.height - 0.5))
        ry.set(8 * ((event.clientX - r.left) / r.width - 0.5))
      }}
      onPointerLeave={() => {
        rx.set(0)
        ry.set(0)
      }}
    >
      {children}
    </m.div>
  )
}

export function PhotoStack({ photos }: { photos: { src: string; title: string }[] }) {
  const [current, change] = useState(-1)
  return (
    <div className="photo-stack" data-count={photos.length}>
      {photos.map(({ src, title }, index) => (
        <m.button
          layout
          key={title + '-' + index}
          type="button"
          aria-pressed={current === index}
          initial={false}
          transition={{ type: 'spring', damping: 25, stiffness: 260 }}
          onClick={() => change(index === current ? -1 : index)}
        >
          <img src={src} alt={title} />
        </m.button>
      ))}
    </div>
  )
}
