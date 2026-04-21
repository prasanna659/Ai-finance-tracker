import { getCategoryStyle } from '../../lib/utils'

export default function CategoryPill({ category, size = 'sm' }) {
  const style = getCategoryStyle(category)
  const padding = size === 'xs' ? '1px 7px' : '2px 10px'
  const fontSize = size === 'xs' ? '11px' : '12px'
  return (
    <span
      className="inline-flex items-center rounded-full font-medium whitespace-nowrap"
      style={{ background: style.bg, color: style.text, padding, fontSize }}
    >
      {category || 'Uncategorized'}
    </span>
  )
}
