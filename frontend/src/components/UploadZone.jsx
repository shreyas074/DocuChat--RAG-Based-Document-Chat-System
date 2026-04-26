import { useRef, useState } from 'react'
import { uploadDocument } from '../api'

export default function UploadZone({ onUploaded }) {
  const inputRef = useRef()
  const [dragging, setDragging] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleFile(file) {
    if (!file || !file.name.endsWith('.pdf')) {
      setError('Please upload a PDF file.')
      return
    }
    setError('')
    setLoading(true)
    try {
      const result = await uploadDocument(file)
      onUploaded(result)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  function onDrop(e) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    handleFile(file)
  }

  return (
    <div style={{ width: '100%' }}>
      <div
        onClick={() => !loading && inputRef.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        style={{
          border: `1.5px dashed ${dragging ? 'var(--accent)' : 'var(--border-strong)'}`,
          borderRadius: 'var(--radius-lg)',
          padding: '36px 24px',
          textAlign: 'center',
          cursor: loading ? 'not-allowed' : 'pointer',
          background: dragging ? 'var(--accent-dim)' : 'transparent',
          transition: 'all 0.2s ease',
          userSelect: 'none',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf"
          style={{ display: 'none' }}
          onChange={(e) => handleFile(e.target.files[0])}
        />

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 28, height: 28,
              border: '2px solid var(--border)',
              borderTopColor: 'var(--accent)',
              borderRadius: '50%',
              animation: 'spin 0.8s linear infinite',
            }} />
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--muted)' }}>
              Processing document…
            </p>
          </div>
        ) : (
          <>
            <div style={{ fontSize: 32, marginBottom: 8 }}>📄</div>
            <p style={{ fontFamily: 'var(--font-body)', fontWeight: 500, marginBottom: 4 }}>
              Drop a PDF here
            </p>
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>
              or click to browse
            </p>
          </>
        )}
      </div>

      {error && (
        <p style={{
          marginTop: 10, fontSize: 13,
          color: 'var(--accent)',
          fontFamily: 'var(--font-mono)',
        }}>
          ⚠ {error}
        </p>
      )}
    </div>
  )
}
