import express, { Request, Response } from 'express'
import cors from 'cors'
import { initDatabase, getNotes, getNote, createNote, updateNote, deleteNote } from './database.js'

const app = express()
const PORT = 3000

app.use(cors())
app.use(express.json())

// Initialize database
initDatabase()

// Get all notes
app.get('/api/notes', (_req: Request, res: Response) => {
  try {
    const notes = getNotes()
    res.json(notes)
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch notes' })
  }
})

// Get single note
app.get('/api/notes/:id', (req: Request, res: Response) => {
  try {
    const note = getNote(req.params.id)
    if (!note) {
      res.status(404).json({ error: 'Note not found' })
      return
    }
    res.json(note)
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch note' })
  }
})

// Create note
app.post('/api/notes', (req: Request, res: Response) => {
  try {
    const { title, content } = req.body
    if (!title || !content) {
      res.status(400).json({ error: 'Title and content are required' })
      return
    }
    const note = createNote(title, content)
    res.status(201).json(note)
  } catch (error) {
    res.status(500).json({ error: 'Failed to create note' })
  }
})

// Update note
app.put('/api/notes/:id', (req: Request, res: Response) => {
  try {
    const { title, content } = req.body
    if (!title || !content) {
      res.status(400).json({ error: 'Title and content are required' })
      return
    }
    const note = updateNote(req.params.id, title, content)
    if (!note) {
      res.status(404).json({ error: 'Note not found' })
      return
    }
    res.json(note)
  } catch (error) {
    res.status(500).json({ error: 'Failed to update note' })
  }
})

// Delete note
app.delete('/api/notes/:id', (req: Request, res: Response) => {
  try {
    const success = deleteNote(req.params.id)
    if (!success) {
      res.status(404).json({ error: 'Note not found' })
      return
    }
    res.status(204).send()
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete note' })
  }
})

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`)
})
