import { useEffect, useRef, useState } from 'react'
import { apiFetch, parseJsonError } from '../api'

type JournalEntry = {
  id: string
  body: string
  createdAt: string
  updatedAt: string
  authorId: string
  authorName: string
}

const bogota = new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota',
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function CompanyJournal({
  baseUrl,
  variant = 'home',
}: {
  baseUrl: string
  variant?: 'home' | 'module'
}) {
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [draftId, setDraftId] = useState<string | null>(null)
  const [body, setBody] = useState('')
  const [status, setStatus] = useState('Listo para escribir')
  const [error, setError] = useState<string | null>(null)
  const draftRef = useRef<string | null>(null)
  const savedRef = useRef('')
  const queueRef = useRef(Promise.resolve())
  const epochRef = useRef(0)
  const isModule = variant === 'module'

  useEffect(() => {
    let cancelled = false
    void apiFetch(`${baseUrl}/journal`)
      .then(async (res) => {
        if (!res.ok) throw new Error(await parseJsonError(res))
        return (await res.json()) as { entries: JournalEntry[] }
      })
      .then((data) => {
        if (!cancelled) setEntries(data.entries ?? [])
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'No se pudo abrir el diario')
        }
      })
    return () => {
      cancelled = true
    }
  }, [baseUrl])

  useEffect(() => {
    const text = body.trim()
    if (!text || text === savedRef.current) return
    const generation = epochRef.current
    const handle = window.setTimeout(() => {
      queueRef.current = queueRef.current.then(async () => {
        if (generation !== epochRef.current) return
        setStatus('Guardando…')
        setError(null)
        const id = draftRef.current
        try {
          const res = await apiFetch(id ? `${baseUrl}/journal/${id}` : `${baseUrl}/journal`, {
            method: id ? 'PATCH' : 'POST',
            body: JSON.stringify({ body: text }),
          })
          if (!res.ok) throw new Error(await parseJsonError(res))
          const saved = (await res.json()) as JournalEntry
          setEntries((current) => [saved, ...current.filter((entry) => entry.id !== saved.id)])
          if (generation !== epochRef.current) return
          draftRef.current = saved.id
          savedRef.current = saved.body
          setDraftId(saved.id)
          setStatus(isModule ? 'Guardado' : 'Guardado en esta empresa')
        } catch (err) {
          if (generation !== epochRef.current) return
          setStatus('Sin guardar')
          setError(err instanceof Error ? err.message : 'No se pudo guardar la nota')
        }
      }).catch(() => undefined)
    }, 900)
    return () => window.clearTimeout(handle)
  }, [body, baseUrl, isModule])

  function remember(id: string | null, text: string) {
    epochRef.current += 1
    draftRef.current = id
    savedRef.current = text
    setDraftId(id)
    setBody(text)
  }

  function startNew() {
    remember(null, '')
    setStatus('Nueva nota')
    setError(null)
  }

  function openEntry(entry: JournalEntry) {
    remember(entry.id, entry.body)
    setStatus(`Nota de ${entry.authorName}`)
    setError(null)
  }

  async function removeEntry(entry: JournalEntry) {
    setError(null)
    const res = await apiFetch(`${baseUrl}/journal/${entry.id}`, { method: 'DELETE' })
    if (!res.ok) {
      setError(await parseJsonError(res))
      return
    }
    setEntries((current) => current.filter((item) => item.id !== entry.id))
    if (draftRef.current === entry.id) startNew()
  }

  const history = entries.filter((entry) => entry.id !== draftId)

  return (
    <section
      className={`company-journal${isModule ? ' company-journal--module' : ''}`}
      aria-label="Notas"
    >
      <header className="company-journal__head">
        <div>
          {!isModule ? <p className="company-journal__kicker">Diario</p> : null}
          <h2>{isModule ? '1 · Escribir' : 'Notas'}</h2>
        </div>
        <button type="button" className="company-journal__new" onClick={startNew}>
          Nueva
        </button>
      </header>
      <textarea
        className="company-journal__input"
        value={body}
        placeholder="Escribí lo que quieras recordar. Se guarda solo."
        maxLength={8000}
        rows={isModule ? 10 : 7}
        onChange={(event) => {
          setBody(event.target.value)
          setStatus('Escribiendo…')
        }}
      />
      <p className={`company-journal__status${error ? ' is-error' : ''}`} role="status">
        {error ?? status}
      </p>
      {isModule ? <h3 className="company-journal__history-title">2 · Anteriores</h3> : null}
      {history.length ? (
        <ol className="company-journal__list">
          {history.map((entry) => (
            <li key={entry.id}>
              <button type="button" className="company-journal__item" onClick={() => openEntry(entry)}>
                <span>{bogota.format(new Date(entry.updatedAt))}</span>
                <strong>{entry.authorName}</strong>
                <p>{entry.body}</p>
              </button>
              <button
                type="button"
                className="company-journal__delete"
                onClick={() => void removeEntry(entry)}
              >
                Borrar
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <p className="company-journal__empty">Todavía no hay notas anteriores.</p>
      )}
    </section>
  )
}
