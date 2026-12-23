import { useEffect, useState, type FormEvent } from 'react'
import {
  createPersonalRelation,
  deletePersonalRelation,
  fetchPersonalRelations,
  updatePersonalRelation,
  type PersonalRelation,
} from '../api'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { Label } from './ui/label'
import { ViewBootSplash } from './DataLoadingSplash'
import './PersonalModule.css'

const KINDS = [
  { id: 'familia', label: 'Familia' },
  { id: 'pareja', label: 'Pareja' },
  { id: 'amistad', label: 'Amistad' },
  { id: 'trabajo', label: 'Trabajo' },
  { id: 'otro', label: 'Otro' },
]

const emptyForm = {
  name: '',
  kind: 'amistad',
  phone: '',
  email: '',
  lastContactOn: '',
  notes: '',
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export function PersonalRelationsView({ baseUrl }: { baseUrl: string }) {
  const [relations, setRelations] = useState<PersonalRelation[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function load() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchPersonalRelations(baseUrl)
      setRelations(res.relations)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudieron cargar las relaciones')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [baseUrl])

  function startEdit(row: PersonalRelation) {
    setEditingId(row.id)
    setForm({
      name: row.name,
      kind: row.kind,
      phone: row.phone ?? '',
      email: row.email ?? '',
      lastContactOn: row.lastContactOn ?? '',
      notes: row.notes ?? '',
    })
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) {
      setError('El nombre es obligatorio.')
      return
    }
    setSaving(true)
    setError(null)
    const payload = {
      name: form.name.trim(),
      kind: form.kind,
      phone: form.phone.trim() || undefined,
      email: form.email.trim() || undefined,
      lastContactOn: form.lastContactOn || undefined,
      notes: form.notes.trim() || undefined,
    }
    try {
      if (editingId) await updatePersonalRelation(baseUrl, editingId, payload)
      else await createPersonalRelation(baseUrl, payload)
      setForm(emptyForm)
      setEditingId(null)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar')
    } finally {
      setSaving(false)
    }
  }

  if (loading && relations.length === 0) {
    return <ViewBootSplash ready={false} label="Cargando tus relaciones…" />
  }

  return (
    <div className="personal-module">
      <header className="personal-module__hero">
        <p className="personal-module__kicker">07 · Relaciones</p>
        <h1 className="personal-module__title">Relaciones</h1>
        <p className="personal-module__lead">
          Familia, pareja, amistades y gente cercana. Este espacio es solo tuyo.
        </p>
      </header>

      {error ? (
        <div className="vos-alert vos-alert--error" role="alert">
          {error}
        </div>
      ) : null}

      <form className="personal-module__form" onSubmit={handleSubmit}>
        <Label>
          <span>Nombre</span>
          <Input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />
        </Label>
        <div className="personal-module__row">
          <Label>
            <span>Vínculo</span>
            <select
              className="personal-module__select"
              value={form.kind}
              onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value }))}
            >
              {KINDS.map((kind) => (
                <option key={kind.id} value={kind.id}>
                  {kind.label}
                </option>
              ))}
            </select>
          </Label>
          <Label>
            <span>Último contacto</span>
            <Input
              type="date"
              value={form.lastContactOn}
              onChange={(e) => setForm((f) => ({ ...f, lastContactOn: e.target.value }))}
            />
          </Label>
        </div>
        <div className="personal-module__row">
          <Label>
            <span>Teléfono</span>
            <Input
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </Label>
          <Label>
            <span>Correo</span>
            <Input
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </Label>
        </div>
        <Label>
          <span>Notas</span>
          <Input
            value={form.notes}
            onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
            placeholder="Cómo está, qué hablaron, qué recordar"
          />
        </Label>
        <div className="personal-module__actions">
          <Button type="submit" disabled={saving}>
            {saving ? 'Guardando…' : editingId ? 'Actualizar' : 'Agregar'}
          </Button>
          {editingId ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setEditingId(null)
                setForm(emptyForm)
              }}
            >
              Cancelar
            </Button>
          ) : null}
        </div>
      </form>

      {relations.length === 0 ? (
        <p className="muted">Todavía no hay personas en tu lista.</p>
      ) : (
        <ul className="personal-module__list">
          {relations.map((row) => (
            <li key={row.id} className="personal-module__card">
              <div className="personal-module__card-top">
                <div>
                  <h3>{row.name}</h3>
                  <p className="personal-module__meta">
                    {KINDS.find((k) => k.id === row.kind)?.label ?? row.kind}
                    {row.lastContactOn ? ` · último contacto ${row.lastContactOn}` : ''}
                    {row.phone ? ` · ${row.phone}` : ''}
                  </p>
                  {row.notes ? <p className="personal-module__meta">{row.notes}</p> : null}
                </div>
              </div>
              <div className="personal-module__actions">
                <Button type="button" variant="secondary" onClick={() => startEdit(row)}>
                  Editar
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    void updatePersonalRelation(baseUrl, row.id, {
                      name: row.name,
                      kind: row.kind,
                      phone: row.phone ?? undefined,
                      email: row.email ?? undefined,
                      lastContactOn: today(),
                      notes: row.notes ?? undefined,
                    })
                      .then(() => load())
                      .catch((err) =>
                        setError(err instanceof Error ? err.message : 'No se pudo marcar'),
                      )
                  }}
                >
                  Hablé hoy
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    void deletePersonalRelation(baseUrl, row.id)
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
