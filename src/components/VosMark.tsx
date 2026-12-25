export function VosMark({
  size = 'lg',
  className = '',
}: {
  size?: 'sm' | 'lg'
  className?: string
}) {
  return (
    <span
      className={`vos-mark vos-mark--${size}${className ? ` ${className}` : ''}`}
      aria-hidden
    >
      <span className="vos-mark__ring" />
      <span className="vos-mark__ring vos-mark__ring--b" />
      <span className="vos-mark__core">V</span>
    </span>
  )
}
