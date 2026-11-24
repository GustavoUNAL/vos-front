declare module '@narino/App' {
  import type { FC } from 'react'
  const App: FC
  export default App
}

declare module '@narino/context/CartContext' {
  import type { FC, ReactNode } from 'react'
  export const CartProvider: FC<{ children: ReactNode }>
}

declare module '@narino/styles.css' {
  const styles: string
  export default styles
}
