export function PublicShopDisabled() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: '2rem',
        fontFamily: 'system-ui, sans-serif',
        background: '#f6f1e6',
        color: '#241910',
        textAlign: 'center',
      }}
    >
      <div>
        <p style={{ letterSpacing: '0.12em', textTransform: 'uppercase', fontSize: 12 }}>
          VOS IA
        </p>
        <h1 style={{ margin: '0.4rem 0 0.8rem' }}>Tienda en línea deshabilitada</h1>
        <p style={{ maxWidth: 420, margin: '0 auto 1.2rem' }}>
          Por ahora los pedidos se manejan en el punto de venta de Arándano Café Bar.
        </p>
        <a href="/" style={{ color: '#1b3a2f', fontWeight: 600 }}>
          Ir a VOS IA
        </a>
      </div>
    </main>
  )
}
