import { useState, useEffect } from 'react'
import { listDocuments } from './api'
import UploadZone from './components/UploadZone'
import DocumentList from './components/DocumentList'
import ChatPanel from './components/ChatPanel'
import { MessageSquare } from 'lucide-react'

export default function App() {
  const [docs, setDocs] = useState([])
  const [activeDoc, setActiveDoc] = useState(null)
  const [sidebarLoading, setSidebarLoading] = useState(true)

  useEffect(() => {
    listDocuments()
      .then(data => setDocs(data.documents || []))
      .catch(() => {})
      .finally(() => setSidebarLoading(false))
  }, [])

  function handleUploaded(result) {
    const newDoc = {
      doc_id: result.doc_id,
      filename: result.filename,
      chunks: result.chunks,
    }
    setDocs(prev => [newDoc, ...prev])
    setActiveDoc(newDoc)
  }

  function handleDeleted(docId) {
    setDocs(prev => prev.filter(d => d.doc_id !== docId))
    if (activeDoc?.doc_id === docId) setActiveDoc(null)
  }

  return (
    <div style={{
      display: 'flex',
      height: '100vh',
      overflow: 'hidden',
      fontFamily: 'var(--font-body)',
    }}>

      {/* ── Sidebar ── */}
      <aside style={{
        width: 280,
        flexShrink: 0,
        borderRight: '1px solid var(--border)',
        background: 'var(--paper-dark)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}>
        {/* Logo */}
        <div style={{
          padding: '24px 20px 20px',
          borderBottom: '1px solid var(--border)',
        }}>
          <h1 style={{
            fontFamily: 'var(--font-display)',
            fontSize: 26,
            fontWeight: 400,
            letterSpacing: '-0.5px',
            color: 'var(--ink)',
          }}>
            Docu<span style={{ color: 'var(--accent)' }}>Chat</span>
          </h1>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 2 }}>
            Talk to your documents
          </p>
        </div>

        {/* Upload */}
        <div style={{ padding: '20px' }}>
          <UploadZone onUploaded={handleUploaded} />
        </div>

        {/* Documents */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 20px 20px' }}>
          <p style={{
            fontSize: 10, fontFamily: 'var(--font-mono)',
            color: 'var(--muted)', letterSpacing: '0.08em',
            marginBottom: 10,
          }}>
            YOUR DOCUMENTS
          </p>
          {sidebarLoading ? (
            <p style={{ fontSize: 13, color: 'var(--muted)' }}>Loading…</p>
          ) : (
            <DocumentList
              docs={docs}
              activeDocId={activeDoc?.doc_id}
              onSelect={setActiveDoc}
              onDeleted={handleDeleted}
            />
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '14px 20px',
          borderTop: '1px solid var(--border)',
          fontSize: 11, color: 'var(--muted)',
          fontFamily: 'var(--font-mono)',
        }}>
          RAG · Llama 3.2 · ChromaDB
        </div>
      </aside>

      {/* ── Main ── */}
      <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        {activeDoc ? (
          <ChatPanel doc={activeDoc} />
        ) : (
          <div style={{
            flex: 1, display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center',
            gap: 16, color: 'var(--muted)',
            padding: 40,
          }}>
            <div style={{
              width: 64, height: 64, borderRadius: '50%',
              background: 'var(--paper-dark)',
              border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MessageSquare size={28} strokeWidth={1.2} />
            </div>
            <div style={{ textAlign: 'center' }}>
              <h2 style={{
                fontFamily: 'var(--font-display)',
                fontSize: 28, fontWeight: 400,
                color: 'var(--ink)', marginBottom: 8,
              }}>
                Select a document
              </h2>
              <p style={{ fontSize: 14, maxWidth: 320, lineHeight: 1.7 }}>
                Upload a PDF and select it from the sidebar to start asking questions. Answers are cited with the source pages.
              </p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
