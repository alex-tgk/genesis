import { useState, useEffect } from 'react'
import NoteList from './components/NoteList'
import NoteEditor from './components/NoteEditor'
import { Note, fetchNotes, createNote, updateNote, deleteNote } from './api/notes'

function App() {
  const [notes, setNotes] = useState<Note[]>([])
  const [selectedNote, setSelectedNote] = useState<Note | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadNotes()
  }, [])

  const loadNotes = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await fetchNotes()
      setNotes(data)
    } catch (err) {
      setError('Failed to load notes. Please check if the server is running.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateNote = () => {
    setSelectedNote(null)
    setIsCreating(true)
  }

  const handleSelectNote = (note: Note) => {
    setSelectedNote(note)
    setIsCreating(false)
  }

  const handleSaveNote = async (title: string, content: string) => {
    try {
      if (isCreating) {
        const newNote = await createNote(title, content)
        setNotes([newNote, ...notes])
        setSelectedNote(newNote)
        setIsCreating(false)
      } else if (selectedNote) {
        const updatedNote = await updateNote(selectedNote.id, title, content)
        setNotes(notes.map(n => n.id === updatedNote.id ? updatedNote : n))
        setSelectedNote(updatedNote)
      }
    } catch (err) {
      setError('Failed to save note')
      console.error(err)
    }
  }

  const handleDeleteNote = async (id: string) => {
    try {
      await deleteNote(id)
      setNotes(notes.filter(n => n.id !== id))
      if (selectedNote?.id === id) {
        setSelectedNote(null)
      }
    } catch (err) {
      setError('Failed to delete note')
      console.error(err)
    }
  }

  const handleCancelCreate = () => {
    setIsCreating(false)
    if (notes.length > 0) {
      setSelectedNote(notes[0])
    }
  }

  return (
    <div className="flex h-screen bg-base-200">
      {/* Sidebar */}
      <div className="w-80 bg-base-100 border-r border-base-300 flex flex-col">
        <div className="p-4 border-b border-base-300">
          <h1 className="text-2xl font-bold mb-4">Notes</h1>
          <button
            onClick={handleCreateNote}
            className="btn btn-primary w-full"
          >
            + New Note
          </button>
        </div>

        {error && (
          <div className="alert alert-error m-4">
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex justify-center items-center p-8">
            <span className="loading loading-spinner loading-lg"></span>
          </div>
        ) : (
          <NoteList
            notes={notes}
            selectedNote={selectedNote}
            onSelectNote={handleSelectNote}
            onDeleteNote={handleDeleteNote}
          />
        )}
      </div>

      {/* Main Content */}
      <div className="flex-1">
        {(selectedNote || isCreating) ? (
          <NoteEditor
            note={selectedNote}
            onSave={handleSaveNote}
            onCancel={isCreating ? handleCancelCreate : undefined}
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-24 w-24 mx-auto mb-4 text-base-300"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              <p className="text-xl text-base-content/60">
                Select a note or create a new one
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
