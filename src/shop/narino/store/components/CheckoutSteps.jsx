const STEPS = ['Carrito', 'Datos de envío', 'Pedido recibido'];

export function CheckoutSteps({ current }) {
  return (
    <ol className="steps" aria-label="Proceso de compra">
      {STEPS.map((label, index) => {
        const state = index === current ? 'is-on' : index < current ? 'is-done' : '';
        return (
          <li key={label} className={state} aria-current={index === current ? 'step' : undefined}>
            <span>{index + 1}</span>
            {label}
          </li>
        );
      })}
    </ol>
  );
}
