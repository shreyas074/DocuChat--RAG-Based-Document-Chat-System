import { Trash2 } from 'lucide-react'
import { deleteDocument } from '../api'
import { useState } from 'react'

export default function DocumentList({ docs, activeDocId, onSelect, onDeleted }) {
  const [deletingId, setDeletingId] = useState(null)

  async function handleDelete(e, docId) {
    e.stopPropagation()
    setDeletingId(docId)
    try {
      await deleteDocument(docId)
      onDeleted(docId)
    } catch {}
    setDeletingId(null)
  }

  if (docs.length === 0) {
    return (
      <p style={{ fontSize: 13, color: 'var(--muted)', fontStyle: 'italic', padding: '8px 0' }}>
        No documents yet.
      </p>
    )
  }

  return (
    <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
      {docs.map((doc) => {
        const isActive = doc.doc_id === activeDocId
        return (
          <li
            key={doc.doc_id}
            onClick={() => onSelect(doc)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: '10px 12px',
              borderRadius: 'var(--radius)',
              cursor: 'pointer',
              background: isActive ? 'var(--accent-dim)' : 'transparent',
              border: isActive ? '1px solid var(--accent-light)' : '1px solid transparent',
              transition: 'all 0.15s ease',
            }}
            onMouseEnter={(e) => {
              if (!isActive) e.currentTarget.style.background = 'var(--paper-dark)'
            }}
            onMouseLeave={(e) => {
              if (!isActive) e.currentTarget.style.background = 'transparent'
            }}
          >
            <div style={{ minWidth: 0 }}>
              <p style={{
                fontSize: 13, fontWeight: 500,
                color: isActive ? 'var(--accent)' : 'var(--ink)',
                overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                maxWidth: 160,
              }}>
                {doc.filename}
              </p>
              <p style={{ fontSize: 11, color: 'var(--muted)', fontFamily: 'var(--font-mono)' }}>
                {doc.chunks} chunks · #{doc.doc_id}
              </p>
            </div>

            <button
              onClick={(e) => handleDelete(e, doc.doc_id)}
              disabled={deletingId === doc.doc_id}
              style={{
                background: 'none', border: 'none', cursor: 'pointer',
                color: 'var(--muted)', padding: 4, borderRadius: 4,
                display: 'flex', alignItems: 'center',
                opacity: deletingId === doc.doc_id ? 0.4 : 1,
                flexShrink: 0,
              }}
              title="Remove document"
            >
              <Trash2 size={14} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}
