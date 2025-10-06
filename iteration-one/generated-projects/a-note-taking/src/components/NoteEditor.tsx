import { useState, useEffect } from 'react'
import { Note } from '../api/notes'

interface NoteEditorProps {
  note: Note | null
  onSave: (title: string, content: string) => void
  onCancel?: () => void
}

function NoteEditor({ note, onSave, onCancel }: NoteEditorProps) {
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (note) {
      setTitle(note.title)
      setContent(note.content)
    } else {
      setTitle('')
      setContent('')
    }
  }, [note])

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      alert('Please enter both title and content')
      return
    }

    setIsSaving(true)
    try {
      await onSave(title.trim(), content.trim())
    } finally {
      setIsSaving(false)
    }
  }

  const hasChanges = note
    ? title !== note.title || content !== note.content
    : title.trim() !== '' || content.trim() !== ''

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-base-300 flex justify-between items-center bg-base-100">
        <div className="flex-1">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Note title..."
            className="input input-ghost text-2xl font-bold w-full focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          {onCancel && (
            <button
              onClick={onCancel}
              className="btn btn-ghost"
            >
              Cancel
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={!hasChanges || isSaving}
            className="btn btn-primary"
          >
            {isSaving ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                Saving...
              </>
            ) : (
              'Save'
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto bg-base-100">
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Start writing your note..."
          className="textarea textarea-ghost w-full h-full text-base resize-none focus:outline-none"
          style={{ minHeight: '100%' }}
        />
      </div>

      {note && (
        <div className="p-4 border-t border-base-300 bg-base-100 text-sm text-base-content/60">
          Last updated: {new Date(note.updatedAt).toLocaleString()}
        </div>
      )}
    </div>
  )
}

export default NoteEditor
