import {
  InventoryProductArt,
  inventoryArtKind,
  inventoryArtTone,
} from './inventoryProductArt'

export function InventoryProductMark({
  name,
  category,
  size = 'md',
}: {
  name: string
  category?: string | null
  size?: 'sm' | 'md' | 'lg'
}) {
  const kind = inventoryArtKind(name, category)
  const tone = inventoryArtTone(kind, category)
  return (
    <span
      className={`inv-mark inv-mark--${size} inv-mark--${tone}`}
      aria-hidden="true"
    >
      <InventoryProductArt kind={kind} />
    </span>
  )
}
