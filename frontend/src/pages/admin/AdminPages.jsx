// src/pages/admin/AdminPages.jsx — the studio's own words for the FAQ and the policies.
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Plus, Save, Trash2 } from 'lucide-react'
import { adminAPI, apiErrorMessage } from '../../lib/api'
import { savedItems, STUDIO_PAGES } from '../../lib/studioPages'
import ErrorState from '../../components/ui/ErrorState'
import PageMeta from '../../components/ui/PageMeta'
import Spinner, { PageLoader } from '../../components/ui/Spinner'

const PAGES = [
  ['faq', 'FAQ'],
  ['policies', 'Policies'],
]
const TO_FILL_IN = /\[[^\]]*\]/

function PageEditor({ page, saved }) {
  const { settingKey, items: defaults } = STUDIO_PAGES[page]
  const [items, setItems] = useState(
    () =>
      saved ??
      defaults.map(({ title, text, draft }) => ({
        title,
        text: [text, draft].filter(Boolean).join('\n\n'),
      })),
  )
  const [isDirty, setIsDirty] = useState(false)
  const queryClient = useQueryClient()

  const change = (next) => {
    setItems(next)
    setIsDirty(true)
  }
  const edit = (index, values) =>
    change(items.map((item, i) => (i === index ? { ...item, ...values } : item)))

  const unfinished = items.filter(({ text }) => TO_FILL_IN.test(text))

  const save = useMutation({
    mutationFn: () => adminAPI.updateSettings({ [settingKey]: JSON.stringify(items) }),
    onSuccess: () => {
      setIsDirty(false)
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] })
      queryClient.invalidateQueries({ queryKey: ['public-settings'] })
      toast.success('Saved. Visitors see it now.')
    },
    onError: (error) => toast.error(apiErrorMessage(error, 'Save failed')),
  })

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate()
      }}
      className="max-w-3xl"
    >
      <p className="mb-5 text-sm text-subtle">
        {saved
          ? 'Visitors see the text you saved.'
          : 'Visitors now see a short built-in version. Fill in the parts in [brackets], change anything you like, then save.'}
      </p>

      <ol className="grid gap-4">
        {items.map((item, index) => {
          const needsYou = TO_FILL_IN.test(item.text)
          return (
            // Nothing here can be reordered, so its place is a safe key.
            <li key={index} className={`panel p-5 ${needsYou ? '!border-gold/50' : ''}`}>
              <div className="mb-3 flex items-end gap-3">
                <div className="flex-1">
                  <label className="input-label" htmlFor={`${page}-title-${index}`}>
                    {page === 'faq' ? 'Question' : 'Heading'}
                  </label>
                  <input
                    id={`${page}-title-${index}`}
                    required
                    value={item.title}
                    onChange={(event) => edit(index, { title: event.target.value })}
                    className="input-field"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => change(items.filter((_, i) => i !== index))}
                  aria-label={`Remove “${item.title}”`}
                  className="flex size-12 shrink-0 items-center justify-center rounded-sm border border-danger/30 text-danger transition-colors hover:bg-danger/10"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <label className="input-label" htmlFor={`${page}-text-${index}`}>
                Text
              </label>
              <textarea
                id={`${page}-text-${index}`}
                required
                value={item.text}
                onChange={(event) => edit(index, { text: event.target.value })}
                aria-describedby={needsYou ? `${page}-todo-${index}` : undefined}
                className="input-field field-sizing-content min-h-28 resize-y"
              />
              {needsYou && (
                <p id={`${page}-todo-${index}`} className="mt-2 text-[13px] text-gold">
                  Still to fill in: {item.text.match(TO_FILL_IN)[0]}
                </p>
              )}
            </li>
          )
        })}
      </ol>

      <button
        type="button"
        onClick={() => change([...items, { title: '', text: '' }])}
        className="btn btn-outline btn-sm mt-4 min-h-11"
      >
        <Plus size={15} /> Add {page === 'faq' ? 'a question' : 'a section'}
      </button>

      <div className="sticky bottom-0 mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line bg-ink py-4">
        <p role="status" className="text-[13px] text-subtle">
          {unfinished.length > 0
            ? `${unfinished.length} still ${unfinished.length === 1 ? 'has' : 'have'} a [bracket] to fill in or remove.`
            : isDirty && 'You have unsaved changes.'}
        </p>
        <button
          type="submit"
          disabled={save.isPending || unfinished.length > 0 || items.length === 0}
          className="btn btn-gold btn-sm min-h-11"
        >
          {save.isPending ? (
            <Spinner />
          ) : (
            <>
              <Save size={15} /> Save and publish
            </>
          )}
        </button>
      </div>
    </form>
  )
}

export default function AdminPages() {
  const [page, setPage] = useState('faq')
  const { data, isPending, error, refetch } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: adminAPI.getSettings,
  })

  return (
    <div>
      <PageMeta title="FAQ & policies — Admin" />

      <header className="mb-6">
        <h1 className="font-display text-3xl">FAQ &amp; Policies</h1>
        <p className="mt-1 text-[13px] text-subtle">
          Your own words for these two pages. Both are linked at the bottom of the site.
        </p>
      </header>

      <div role="group" aria-label="Page to edit" className="mb-6 flex gap-2">
        {PAGES.map(([key, name]) => (
          <button
            key={key}
            type="button"
            aria-pressed={page === key}
            onClick={() => setPage(key)}
            className={`btn btn-sm min-h-11 ${page === key ? 'btn-outline' : 'btn-ghost'}`}
          >
            {name}
          </button>
        ))}
      </div>

      {isPending ? (
        <PageLoader label="Loading…" />
      ) : error ? (
        <ErrorState message={apiErrorMessage(error)} onRetry={refetch} />
      ) : (
        // Both stay mounted, so looking at one page never throws away edits to the other.
        PAGES.map(([key]) => (
          <div key={key} hidden={page !== key}>
            <PageEditor page={key} saved={savedItems(data.settings[STUDIO_PAGES[key].settingKey])} />
          </div>
        ))
      )}
    </div>
  )
}
