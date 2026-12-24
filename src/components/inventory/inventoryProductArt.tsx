import type { ReactNode } from 'react'

export type InventoryArtKind =
  | 'coffee'
  | 'milk'
  | 'sugar'
  | 'chocolate'
  | 'citrus'
  | 'passion'
  | 'herb'
  | 'spice'
  | 'bread'
  | 'sausage'
  | 'ham'
  | 'cheese'
  | 'onion'
  | 'tomato'
  | 'lettuce'
  | 'egg'
  | 'butter'
  | 'sauce'
  | 'honey'
  | 'chips'
  | 'ice'
  | 'olive'
  | 'cherry'
  | 'paper'
  | 'box'
  | 'napkin'
  | 'cup'
  | 'water'
  | 'soda'
  | 'juice'
  | 'beer'
  | 'cigarette'
  | 'liquor'
  | 'wine'
  | 'cocktail'
  | 'shot'
  | 'syrup'
  | 'trash'
  | 'soap'
  | 'sponge'
  | 'generic'

export type InventoryArtTone =
  | 'kitchen'
  | 'fresh'
  | 'drink'
  | 'spirit'
  | 'supply'
  | 'neutral'

function normalizeArtName(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function has(hay: string, ...needles: string[]): boolean {
  return needles.some((needle) => hay.includes(needle))
}

export function inventoryArtKind(
  name: string,
  category?: string | null,
): InventoryArtKind {
  const hay = normalizeArtName(name)
  const cat = normalizeArtName(category ?? '')

  if (has(hay, 'cigarrill')) return 'cigarette'
  if (has(hay, 'cerveza', 'poker', 'aguila', 'corona', 'club colombia', 'michelob', 'stella', 'budweiser', 'coronita')) {
    return 'beer'
  }
  if (has(hay, 'vino')) return 'wine'
  if (has(hay, 'coctel', 'cocktail')) return 'cocktail'
  if (has(hay, 'shot', 'porcion')) return 'shot'
  if (
    has(
      hay,
      'aguardiente',
      'ginebra',
      'tequila',
      'ron',
      'vodka',
      'whisky',
      'brandy',
      'campari',
      'licor',
      'bacardi',
      'beefeater',
      'duggans',
      'cuervo',
      'tappan',
      'triple sec',
      'old parr',
      'olmeca',
      'gordon',
      'smirnoff',
      'domecq',
      'narino',
      'amarillo',
      'heretic',
    )
  ) {
    return 'liquor'
  }
  if (has(hay, 'cafe')) return 'coffee'
  if (has(hay, 'leche')) return 'milk'
  if (has(hay, 'azucar')) return 'sugar'
  if (has(hay, 'chocolate')) return 'chocolate'
  if (has(hay, 'hierbabuena', 'menta', 'albahaca')) return 'herb'
  if (has(hay, 'clavo', 'canela', 'pimienta')) return 'spice'
  if (has(hay, 'pan', 'tostada', 'bimbo')) return 'bread'
  if (has(hay, 'salchicha')) return 'sausage'
  if (has(hay, 'jamon')) return 'ham'
  if (has(hay, 'loncha', 'queso')) return 'cheese'
  if (has(hay, 'cebolla')) return 'onion'
  if (has(hay, 'salsa de tomate')) return 'sauce'
  if (has(hay, 'tomate')) return 'tomato'
  if (has(hay, 'lechuga')) return 'lettuce'
  if (has(hay, 'huevo')) return 'egg'
  if (has(hay, 'mantequilla', 'margarina')) return 'butter'
  if (has(hay, 'miel')) return 'honey'
  if (has(hay, 'mayonesa', 'mostaza', 'salsa', 'aderezo')) return 'sauce'
  if (has(hay, 'papa', 'jalap', 'snack')) return 'chips'
  if (has(hay, 'hielo')) return 'ice'
  if (has(hay, 'aceituna')) return 'olive'
  if (has(hay, 'cereza')) return 'cherry'
  if (has(hay, 'maracuya')) return 'passion'
  if (has(hay, 'lulo', 'limon', 'naranja')) return 'citrus'
  if (has(hay, 'sirope')) return 'syrup'
  if (has(hay, 'agua')) return 'water'
  if (has(hay, 'jugo', 'tropicana')) return 'juice'
  if (has(hay, 'coca', 'quatro', 'h2oh', 'malta', 'gaseosa', 'soda')) return 'soda'
  if (has(hay, 'servilleta')) return 'napkin'
  if (has(hay, 'vaso')) return 'cup'
  if (has(hay, 'caja', 'carton')) return 'box'
  if (has(hay, 'papel', 'parafin')) return 'paper'
  if (has(hay, 'bolsa', 'basura')) return 'trash'
  if (has(hay, 'jabon')) return 'soap'
  if (has(hay, 'esponja')) return 'sponge'

  if (cat.includes('licor')) return 'liquor'
  if (cat.includes('bebida')) return 'soda'
  if (cat.includes('varios')) return 'box'
  if (cat.includes('insumo')) return 'generic'
  return 'generic'
}

export function inventoryArtTone(
  kind: InventoryArtKind,
  category?: string | null,
): InventoryArtTone {
  const cat = normalizeArtName(category ?? '')
  if (cat.includes('licor') || ['liquor', 'wine', 'cocktail', 'shot'].includes(kind)) {
    return 'spirit'
  }
  if (
    cat.includes('bebida') ||
    ['beer', 'soda', 'water', 'juice', 'cigarette'].includes(kind)
  ) {
    return 'drink'
  }
  if (['trash', 'soap', 'sponge', 'paper', 'box', 'napkin', 'cup'].includes(kind)) {
    return 'supply'
  }
  if (
    ['citrus', 'passion', 'herb', 'onion', 'tomato', 'lettuce', 'olive', 'cherry', 'egg'].includes(
      kind,
    )
  ) {
    return 'fresh'
  }
  if (cat.includes('insumo')) return 'kitchen'
  return 'neutral'
}

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden>
      {children}
    </svg>
  )
}

const stroke = {
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export function InventoryProductArt({ kind }: { kind: InventoryArtKind }) {
  switch (kind) {
    case 'coffee':
      return (
        <Svg>
          <path d="M14 20h16v11a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6V20Z" {...stroke} />
          <path d="M30 23h3.5a3.5 3.5 0 0 1 0 7H30" {...stroke} />
          <path d="M18 14c.6 1.4.6 2.6 0 4M23 13c.6 1.5.6 2.8 0 4.2M28 14c.6 1.4.6 2.6 0 4" {...stroke} />
        </Svg>
      )
    case 'milk':
      return (
        <Svg>
          <path d="M18 10h12l2 6v20a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V16l2-6Z" {...stroke} />
          <path d="M16 18h16M21 10V8h6v2" {...stroke} />
        </Svg>
      )
    case 'sugar':
      return (
        <Svg>
          <path d="M12 30c0-6 5-10 12-10s12 4 12 10v4H12v-4Z" {...stroke} />
          <path d="M18 20.5 20 16h8l2 4.5" {...stroke} />
          <path d="M20 26h8" {...stroke} />
        </Svg>
      )
    case 'chocolate':
      return (
        <Svg>
          <rect x="13" y="12" width="22" height="24" rx="2.5" {...stroke} />
          <path d="M13 20h22M13 28h22M24 12v24" {...stroke} />
        </Svg>
      )
    case 'citrus':
      return (
        <Svg>
          <circle cx="24" cy="25" r="11" {...stroke} />
          <path d="M24 14c1.5-3 4-4.5 7-5" {...stroke} />
          <path d="M24 16v18M16.5 20.5 31.5 29.5M16.5 29.5 31.5 20.5" {...stroke} />
        </Svg>
      )
    case 'passion':
      return (
        <Svg>
          <ellipse cx="24" cy="25" rx="10" ry="12" {...stroke} />
          <path d="M24 13c2-3 5-4 8-3.5" {...stroke} />
          <circle cx="21" cy="23" r="1.1" fill="currentColor" />
          <circle cx="26.5" cy="26" r="1.1" fill="currentColor" />
          <circle cx="22.5" cy="29" r="1.1" fill="currentColor" />
        </Svg>
      )
    case 'herb':
      return (
        <Svg>
          <path d="M24 36V18" {...stroke} />
          <path d="M24 22c-6-1-9-5-9-9 5 0 8 3 9 7Z" {...stroke} />
          <path d="M24 26c6-1 9-5 9-9-5 0-8 3-9 7Z" {...stroke} />
          <path d="M24 18c-3-4-3-8 0-11 3 3 3 7 0 11Z" {...stroke} />
        </Svg>
      )
    case 'spice':
      return (
        <Svg>
          <path d="M20 12h8v5l3 4v15a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3V21l3-4v-5Z" {...stroke} />
          <path d="M20 17h8M18 28h12" {...stroke} />
        </Svg>
      )
    case 'bread':
      return (
        <Svg>
          <path d="M10 28c0-8 6-14 14-14s14 6 14 14v6H10v-6Z" {...stroke} />
          <path d="M16 22c1.5-2 3.5-3 6-3M26 20c2 .4 3.6 1.5 5 3.2" {...stroke} />
        </Svg>
      )
    case 'sausage':
      return (
        <Svg>
          <path d="M12 28c0-6 4-12 12-12s12 6 12 12-4 8-12 8-12-2-12-8Z" {...stroke} />
          <path d="M16 24c2 1.5 4 1.5 6 0M26 24c2 1.5 4 1.5 6 0" {...stroke} />
        </Svg>
      )
    case 'ham':
      return (
        <Svg>
          <path d="M14 18h16l4 6v12H14V18Z" {...stroke} />
          <path d="M18 24h12M18 29h9" {...stroke} />
          <path d="M30 18c3-4 6-5 8-4" {...stroke} />
        </Svg>
      )
    case 'cheese':
      return (
        <Svg>
          <path d="M10 30 24 12l14 8v10H10Z" {...stroke} />
          <circle cx="20" cy="26" r="1.4" fill="currentColor" />
          <circle cx="28" cy="28" r="1.2" fill="currentColor" />
        </Svg>
      )
    case 'onion':
      return (
        <Svg>
          <path d="M24 12c7 4 11 10 11 16a11 11 0 1 1-22 0c0-6 4-12 11-16Z" {...stroke} />
          <path d="M24 12c-2 5-2 10 0 16M24 12c2 5 2 10 0 16" {...stroke} />
        </Svg>
      )
    case 'tomato':
      return (
        <Svg>
          <circle cx="24" cy="27" r="11" {...stroke} />
          <path d="M24 16c-2-3-5-4-8-3 2 2 4 3 6 3M24 16c2-3 5-4 8-3-2 2-4 3-6 3" {...stroke} />
        </Svg>
      )
    case 'lettuce':
      return (
        <Svg>
          <path d="M24 36c-8-2-13-8-12-15 4 1 7 0 9-3 2 4 5 5 9 4 2 6-1 12-6 14Z" {...stroke} />
          <path d="M24 22v12M18 26c2 2 4 3 6 3M30 26c-2 2-4 3-6 3" {...stroke} />
        </Svg>
      )
    case 'egg':
      return (
        <Svg>
          <path d="M24 10c6 0 11 9 11 16a11 11 0 1 1-22 0c0-7 5-16 11-16Z" {...stroke} />
        </Svg>
      )
    case 'butter':
      return (
        <Svg>
          <path d="M11 22h26v12H11V22Z" {...stroke} />
          <path d="M14 22v-5h20v5M18 28h12" {...stroke} />
        </Svg>
      )
    case 'sauce':
      return (
        <Svg>
          <path d="M19 11h10v5l3 4v16a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V20l3-4v-5Z" {...stroke} />
          <path d="M19 16h10M17 27h14" {...stroke} />
        </Svg>
      )
    case 'honey':
      return (
        <Svg>
          <path d="M18 14h12l2 5v16a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4V19l2-5Z" {...stroke} />
          <path d="M18 20h12M21 14V11h6v3" {...stroke} />
        </Svg>
      )
    case 'chips':
      return (
        <Svg>
          <path d="M16 12h16l2 24H14L16 12Z" {...stroke} />
          <path d="M18 20h12M17 27h14" {...stroke} />
        </Svg>
      )
    case 'ice':
      return (
        <Svg>
          <path d="M16 18h10v10H16V18Zm10 6h10v10H26V24Z" {...stroke} />
          <path d="M19 21h4M29 27h4" {...stroke} />
        </Svg>
      )
    case 'olive':
      return (
        <Svg>
          <ellipse cx="22" cy="26" rx="8" ry="11" transform="rotate(-18 22 26)" {...stroke} />
          <path d="M28 16c3-3 6-4 9-3" {...stroke} />
          <circle cx="20" cy="24" r="1.2" fill="currentColor" />
        </Svg>
      )
    case 'cherry':
      return (
        <Svg>
          <circle cx="18" cy="30" r="6" {...stroke} />
          <circle cx="30" cy="31" r="6" {...stroke} />
          <path d="M18 24c2-8 8-12 14-13M30 25c-1-6-4-10-8-12" {...stroke} />
        </Svg>
      )
    case 'paper':
      return (
        <Svg>
          <path d="M15 10h13l7 7v21H15V10Z" {...stroke} />
          <path d="M28 10v7h7M19 24h12M19 29h9" {...stroke} />
        </Svg>
      )
    case 'box':
      return (
        <Svg>
          <path d="M10 18 24 11l14 7v16l-14 7-14-7V18Z" {...stroke} />
          <path d="M10 18l14 7 14-7M24 25v16" {...stroke} />
        </Svg>
      )
    case 'napkin':
      return (
        <Svg>
          <path d="M14 12h20v24H14V12Z" {...stroke} />
          <path d="M14 20h20M20 12v24" {...stroke} />
        </Svg>
      )
    case 'cup':
      return (
        <Svg>
          <path d="M16 14h16l-2 22H18L16 14Z" {...stroke} />
          <path d="M15 14h18" {...stroke} />
        </Svg>
      )
    case 'water':
      return (
        <Svg>
          <path d="M20 10h8v5l3 5v16a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4V20l3-5v-5Z" {...stroke} />
          <path d="M18 26c2 2 4 2 6 0s4-2 6 0" {...stroke} />
        </Svg>
      )
    case 'soda':
      return (
        <Svg>
          <path d="M17 12h14l1 24H16L17 12Z" {...stroke} />
          <path d="M16 18h16M20 12V9h8v3" {...stroke} />
        </Svg>
      )
    case 'juice':
      return (
        <Svg>
          <path d="M16 16h16v18a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V16Z" {...stroke} />
          <path d="M16 16c0-3 3.5-6 8-6s8 3 8 6M24 10V8" {...stroke} />
        </Svg>
      )
    case 'beer':
      return (
        <Svg>
          <path d="M15 16h14v20H15V16Z" {...stroke} />
          <path d="M29 20h4a3 3 0 0 1 0 10h-4" {...stroke} />
          <path d="M18 16c0-3 2.5-5 6-5s6 2 6 5" {...stroke} />
        </Svg>
      )
    case 'cigarette':
      return (
        <Svg>
          <rect x="10" y="21" width="24" height="6" rx="1.5" {...stroke} />
          <path d="M34 21h4v6h-4M14 21v6" {...stroke} />
        </Svg>
      )
    case 'liquor':
      return (
        <Svg>
          <path d="M20 8h8v7l4 6v17a3 3 0 0 1-3 3h-10a3 3 0 0 1-3-3V21l4-6V8Z" {...stroke} />
          <path d="M20 15h8M17 28h14" {...stroke} />
        </Svg>
      )
    case 'wine':
      return (
        <Svg>
          <path d="M17 10h14c0 8-3 13-7 15-4-2-7-7-7-15Z" {...stroke} />
          <path d="M24 25v9M18 36h12" {...stroke} />
        </Svg>
      )
    case 'cocktail':
      return (
        <Svg>
          <path d="M12 12h24L24 26 12 12Z" {...stroke} />
          <path d="M24 26v8M18 36h12" {...stroke} />
          <path d="M30 12c2-3 5-4 7-3" {...stroke} />
        </Svg>
      )
    case 'shot':
      return (
        <Svg>
          <path d="M16 14h16l-2 20H18L16 14Z" {...stroke} />
          <path d="M18 22h12" {...stroke} />
        </Svg>
      )
    case 'syrup':
      return (
        <Svg>
          <path d="M19 10h10v6l3 4v16a3 3 0 0 1-3 3H19a3 3 0 0 1-3-3V20l3-4v-6Z" {...stroke} />
          <path d="M22 10V8h4v2M18 26c2 1.5 4 1.5 6 0s4-1.5 6 0" {...stroke} />
        </Svg>
      )
    case 'trash':
      return (
        <Svg>
          <path d="M16 16h16l-1.5 20h-13L16 16Z" {...stroke} />
          <path d="M14 16h20M20 16v-3h8v3M21 22v10M27 22v10" {...stroke} />
        </Svg>
      )
    case 'soap':
      return (
        <Svg>
          <rect x="13" y="20" width="22" height="14" rx="4" {...stroke} />
          <path d="M20 20v-4h8v4M18 14c1-2 3-3 5-2" {...stroke} />
        </Svg>
      )
    case 'sponge':
      return (
        <Svg>
          <rect x="12" y="16" width="24" height="16" rx="4" {...stroke} />
          <path d="M18 22h.1M24 20h.1M30 23h.1M20 27h.1M27 28h.1" {...stroke} />
        </Svg>
      )
    default:
      return (
        <Svg>
          <path d="M12 18 24 12l12 6v16l-12 6-12-6V18Z" {...stroke} />
          <path d="M12 18l12 6 12-6M24 24v16" {...stroke} />
        </Svg>
      )
  }
}
