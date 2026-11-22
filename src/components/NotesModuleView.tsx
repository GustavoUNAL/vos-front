import { CompanyJournal } from './CompanyJournal'
import './NotesModuleView.css'

type Props = {
  baseUrl: string
}

/** Módulo de notas / diario (Main y empresas). */
export function NotesModuleView({ baseUrl }: Props) {
  return (
    <div className="notes-module">
      <header className="notes-module__hero">
        <p className="notes-module__kicker">02 · Notas</p>
        <h1 className="notes-module__title">Notas</h1>
        <p className="notes-module__lead">
          Escribí lo que quieras recordar. Se guarda solo en tu espacio.
        </p>
      </header>
      <CompanyJournal baseUrl={baseUrl} variant="module" />
    </div>
  )
}
