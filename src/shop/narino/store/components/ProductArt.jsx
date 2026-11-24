function CherryPair({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M14 8c6-12 16-10 16 0" fill="none" stroke="#2f6b45" strokeWidth="2" />
      <circle cx="8" cy="16" r="7" fill="#a33b32" />
      <circle cx="20" cy="14" r="7" fill="#c4503f" />
    </g>
  );
}

function BagShape({ product }) {
  const fontSize = product.shortName.length > 14 ? 16 : 22;
  return (
    <g>
      <path d="M92 78h136l10 18c8 16 18 48 18 92 0 70-18 150-28 176-6 16-22 24-40 24H118c-18 0-34-8-40-24-10-26-28-106-28-176 0-44 10-76 18-92l10-18Z" fill="#f7f1e4" stroke={product.accent} strokeWidth="3" />
      <path d="M104 78c8 22 104 22 112 0" fill="none" stroke={product.accent} strokeWidth="3" />
      <rect x="108" y="168" width="104" height="92" rx="8" fill="#fffaf3" />
      <text x="160" y="206" textAnchor="middle" fontFamily="Georgia, serif" fontSize={fontSize} fill="#1c1915">{product.shortName}</text>
      <text x="160" y="232" textAnchor="middle" fontFamily="Georgia, serif" fontSize="13" fill="#6b6458">{product.sizeLabel}</text>
    </g>
  );
}

function GiftShape({ product }) {
  return (
    <g>
      <rect x="78" y="150" width="164" height="130" rx="8" fill="#fffaf3" stroke={product.accent} strokeWidth="3" />
      <path d="M78 186h164" stroke={product.accent} strokeWidth="10" />
      <path d="M160 150v130" stroke={product.accent} strokeWidth="10" />
      <path d="M160 150c-18-28-48-20-36 2 14 4 28 8 36 12 8-4 22-8 36-12 12-22-18-30-36-2Z" fill={product.accent} />
      <text x="160" y="318" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#1c1915">{product.shortName}</text>
    </g>
  );
}

function CapsuleShape({ product }) {
  return (
    <g>
      {[0, 1, 2].map((index) => (
        <g key={index} transform={`translate(${92 + index * 42} ${150 + (index === 1 ? -16 : 0)}) rotate(${index === 1 ? -8 : 6})`}>
          <rect x="0" y="0" width="36" height="78" rx="18" fill="#fffaf3" stroke={product.accent} strokeWidth="3" />
          <rect x="3" y="36" width="30" height="39" rx="15" fill={product.accent} />
        </g>
      ))}
      <text x="160" y="318" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#1c1915">{product.shortName}</text>
    </g>
  );
}

function BrewerShape({ product }) {
  return (
    <g>
      <path d="M118 150h84l-14 92c-4 22-16 36-28 36s-24-14-28-36l-14-92Z" fill="#f7f1e4" stroke={product.accent} strokeWidth="3" />
      <path d="M126 168h68" stroke={product.accent} strokeWidth="2" />
      <rect x="146" y="278" width="28" height="16" rx="3" fill={product.accent} />
      <text x="160" y="330" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#1c1915">{product.shortName}</text>
    </g>
  );
}

function MachineShape({ product }) {
  return (
    <g>
      <rect x="96" y="132" width="128" height="150" rx="12" fill="#2a2a2a" />
      <rect x="112" y="148" width="64" height="28" rx="4" fill="#d7c4a3" />
      <circle cx="196" cy="162" r="6" fill="#a33b32" />
      <rect x="122" y="196" width="76" height="48" rx="6" fill="#f4efe4" />
      <rect x="146" y="282" width="28" height="12" fill="#1c1915" />
      <text x="160" y="328" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#1c1915">{product.shortName}</text>
    </g>
  );
}

function SweetShape({ product }) {
  if (product.sweet === 'meringue') {
    return (
      <g>
        <ellipse cx="160" cy="230" rx="70" ry="16" fill="#e7dcc4" />
        <path d="M118 214c8-48 28-78 42-78s34 30 42 78" fill="#fffaf3" stroke="#c8a56a" strokeWidth="3" />
        <text x="160" y="300" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#1c1915">{product.shortName}</text>
      </g>
    );
  }
  if (product.sweet === 'candy') {
    return (
      <g>
        <path d="M70 196l36-16 8 28-36 16-8-28Z" fill={product.accent} />
        <rect x="112" y="176" width="96" height="48" rx="24" fill="#fffaf3" stroke={product.accent} strokeWidth="3" />
        <path d="M214 188l36 16-8 28-36-16 8-28Z" fill={product.accent} />
        <text x="160" y="286" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#1c1915">{product.shortName}</text>
      </g>
    );
  }
  return (
    <g>
      <ellipse cx="160" cy="230" rx="78" ry="18" fill="#e7dcc4" />
      <circle cx="128" cy="196" r="28" fill="#d7a15a" stroke="#8a6232" strokeWidth="3" />
      <circle cx="168" cy="188" r="32" fill="#e0b36e" stroke="#8a6232" strokeWidth="3" />
      <circle cx="196" cy="206" r="24" fill="#c4893a" stroke="#8a6232" strokeWidth="3" />
      <text x="160" y="292" textAnchor="middle" fontFamily="Georgia, serif" fontSize="18" fill="#1c1915">{product.shortName}</text>
    </g>
  );
}

function Scene({ product }) {
  if (product.art === 'gift') return <GiftShape product={product} />;
  if (product.art === 'capsules') return <CapsuleShape product={product} />;
  if (product.art === 'brewer') return <BrewerShape product={product} />;
  if (product.art === 'machine') return <MachineShape product={product} />;
  if (product.art === 'sweet') return <SweetShape product={product} />;
  return <BagShape product={product} />;
}

export function ProductArt({ product, alt = '' }) {
  if (product.photo) {
    return (
      <div className={`art art--photo${product.photoWide ? ' art--wide' : ''}${product.tone ? ` art--tone-${product.tone}` : ''}`}>
        <img src={product.photo} alt={alt} width="1024" height="682" />
        {product.styleLabel && <span className="art__ribbon">{product.styleLabel}</span>}
      </div>
    );
  }

  return (
    <div className={`art art--${product.art || 'bag'}`} style={{ '--accent': product.accent }}>
      <svg viewBox="0 0 320 380" role="img" aria-label={alt || product.name}>
        <rect width="320" height="380" fill="#f3eee4" />
        <circle cx="46" cy="48" r="70" fill={product.accent} opacity="0.14" />
        <circle cx="286" cy="300" r="88" fill={product.accent} opacity="0.12" />
        <CherryPair x="28" y="36" />
        <CherryPair x="230" y="286" />
        <Scene product={product} />
      </svg>
    </div>
  );
}
