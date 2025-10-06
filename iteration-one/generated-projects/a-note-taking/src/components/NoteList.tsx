import { format } from 'date-fns'
import { Note } from '../api/notes'

interface NoteListProps {
  notes: Note[]
  selectedNote: Note | null
  onSelectNote: (note: Note) => void
  onDeleteNote: (id: string) => void
}

function NoteList({ notes, selectedNote, onSelectNote, onDeleteNote }: NoteListProps) {
  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    if (confirm('Are you sure you want to delete this note?')) {
      onDeleteNote(id)
    }
  }

  if (notes.length === 0) {
    return (
      <div className="p-4 text-center text-base-content/60">
        No notes yet. Create your first note!
      </div>
    )
  }

  return (
    <div className="overflow-y-auto flex-1">
      {notes.map((note) => (
        <div
          key={note.id}
          onClick={() => onSelectNote(note)}
          className={`p-4 cursor-pointer border-b border-base-300 hover:bg-base-200 transition-colors ${
            selectedNote?.id === note.id ? 'bg-base-200' : ''
          }`}
        >
          <div className="flex justify-between items-start mb-1">
            <h3 className="font-semibold text-base-content line-clamp-1">
              {note.title}
            </h3>
            <button
              onClick={(e) => handleDelete(e, note.id)}
              className="btn btn-ghost btn-xs text-error"
              aria-label="Delete note"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          </div>
          <p className="text-sm text-base-content/60 line-clamp-2 mb-1">
            {note.content}
          </p>
          <p className="text-xs text-base-content/50">
            {format(new Date(note.updatedAt), 'MMM d, yyyy h:mm a')}
          </p>
        </div>
      ))}
    </div>
  )
}

export default NoteList
