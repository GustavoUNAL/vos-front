import { useEffect, useState, type FormEvent } from 'react'
import {
  deletePersonalTime,
  fetchPersonalTime,
  startPersonalTime,
  stopPersonalTime,
  type PersonalTimeEntry,
} from '../api'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { ViewBootSplash } from './DataLoadingSplash'
import './PersonalModule.css'

function formatDuration(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':')
}

export function PersonalTimeView({ baseUrl }: { baseUrl: string }) {
  const [entries, setEntries] = useState<PersonalTimeEntry[]>([])
  const [running, setRunning] = useState<PersonalTimeEntry | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [label, setLabel] = useState('')
  const [projectName, setProjectName] = useState('')
  const [tick, setTick] = useState(0)
  const [saving, setSaving] = useState(false)

  async function load() {
    setError(null)
    try {
      const res = await fetchPersonalTime(baseUrl)
      setEntries(res.entries)
      setRunning(res.running)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el tiempo')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [baseUrl])

  useEffect(() => {
    if (!running) return
    const id = window.setInterval(() => setTick((n) => n + 1), 1000)
    return () => window.clearInterval(id)
  }, [running])

  const liveSeconds = running
    ? Math.max(
        0,
        Math.round((Date.now() - new Date(running.startedAt).getTime()) / 1000),
      )
    : 0
  const today = new Date().toISOString().slice(0, 10)
  const todaySeconds =
    entries
      .filter((e) => !e.running && e.startedAt.slice(0, 10) === today)
      .reduce((sum, e) => sum + e.durationSeconds, 0) + liveSeconds
  void tick

  async function handleStart(e: FormEvent) {
    e.preventDefault()
    if (!label.trim()) {
      setError('Decí en qué vas a usar el tiempo.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await startPersonalTime(baseUrl, {
        label: label.trim(),
        projectName: projectName.trim() || undefined,
      })
      setLabel('')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar')
    } finally {
      setSaving(false)
    }
  }

  async function handleStop() {
    setSaving(true)
    setError(null)
    try {
      await stopPersonalTime(baseUrl)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo detener')
    } finally {
      setSaving(false)
    }
  }

  if (loading && entries.length === 0 && !running) {
    return <ViewBootSplash ready={false} label="Cargando tu tiempo…" />
  }

  return (
    <div className="personal-module">
      <header className="personal-module__hero">
        <p className="personal-module__kicker">08 · Tiempo</p>
        <h1 className="personal-module__title">Tiempo</h1>
        <p className="personal-module__lead">
          Llevá el tracking de tu tiempo: proyectos propios, foco y lo que hiciste hoy.
        </p>
      </header>

      <div className="personal-module__kpis">
        <div className="personal-module__kpi">
          <strong>{formatDuration(todaySeconds)}</strong>
          <span>Hoy</span>
        </div>
        <div className="personal-module__kpi">
          <strong>{running ? 'En curso' : 'Libre'}</strong>
          <span>Estado</span>
        </div>
        <div className="personal-module__kpi">
          <strong>{entries.filter((e) => !e.running).length}</strong>
          <span>Registros</span>
        </div>
      </div>

      {error ? (
        <div className="vos-alert vos-alert--error" role="alert">
          {error}
        </div>
      ) : null}

      {running ? (
        <div className="personal-module__card">
          <p className="personal-module__timer">{formatDuration(liveSeconds)}</p>
          <h3>{running.label}</h3>
          {running.projectName ? (
            <p className="personal-module__meta">{running.projectName}</p>
          ) : null}
          <div className="personal-module__actions">
            <Button type="button" onClick={() => void handleStop()} disabled={saving}>
              Detener
            </Button>
          </div>
        </div>
      ) : (
        <form className="personal-module__form" onSubmit={handleStart}>
          <Label>
            <span>Qué estás haciendo</span>
            <Input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Escribir, entrenar, proyecto personal"
              required
            />
          </Label>
          <Label>
            <span>Proyecto (opcional)</span>
            <Input
              value={projectName}
              onChange={(e) => setProjectName(e.target.value)}
              placeholder="Nombre de tu proyecto"
            />
          </Label>
          <div className="personal-module__actions">
            <Button type="submit" disabled={saving}>
              {saving ? 'Iniciando…' : 'Empezar'}
            </Button>
          </div>
        </form>
      )}

      {entries.filter((e) => !e.running).length === 0 ? (
        <p className="muted">Todavía no hay bloques de tiempo cerrados.</p>
      ) : (
        <ul className="personal-module__list">
          {entries
            .filter((e) => !e.running)
            .map((entry) => (
              <li key={entry.id} className="personal-module__card">
                <div className="personal-module__card-top">
                  <div>
                    <h3>{entry.label}</h3>
                    <p className="personal-module__meta">
                      {formatDuration(entry.durationSeconds)}
                      {entry.projectName ? ` · ${entry.projectName}` : ''}
                      {` · ${entry.startedAt.slice(0, 16).replace('T', ' ')}`}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      void deletePersonalTime(baseUrl, entry.id)
                        .then(() => load())
                        .catch((err) =>
                          setError(err instanceof Error ? err.message : 'No se pudo borrar'),
                        )
                    }}
                  >
                    Borrar
                  </Button>
                </div>
              </li>
            ))}
        </ul>
      )}
    </div>
  )
}
