import { MOOD_STYLES } from '../../lib/utils'

export default function MoodTag({ mood }) {
  if (!mood) return null
  const style = MOOD_STYLES[mood] || MOOD_STYLES.PLANNED
  return (
    <span
      className="inline-flex items-center rounded-full font-medium"
      style={{ background: style.bg, color: style.text, padding: '1px 8px', fontSize: '11px' }}
    >
      {style.label}
    </span>
  )
}
