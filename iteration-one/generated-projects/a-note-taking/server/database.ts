import { nanoid } from 'nanoid'
import * as path from 'path'
import * as fs from 'fs'
import { fileURLToPath } from 'url'
import { dirname } from 'path'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const dbPath = path.join(__dirname, '..', 'notes.json')

export interface Note {
  id: string
  title: string
  content: string
  createdAt: string
  updatedAt: string
}

interface Database {
  notes: Note[]
}

function readDatabase(): Database {
  try {
    if (fs.existsSync(dbPath)) {
      const data = fs.readFileSync(dbPath, 'utf-8')
      return JSON.parse(data)
    }
  } catch (error) {
    console.error('Error reading database:', error)
  }
  return { notes: [] }
}

function writeDatabase(db: Database): void {
  try {
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8')
  } catch (error) {
    console.error('Error writing database:', error)
  }
}

export function initDatabase(): void {
  if (!fs.existsSync(dbPath)) {
    writeDatabase({ notes: [] })
  }
}

export function getNotes(): Note[] {
  const db = readDatabase()
  return db.notes.sort((a, b) =>
    new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  )
}

export function getNote(id: string): Note | undefined {
  const db = readDatabase()
  return db.notes.find(note => note.id === id)
}

export function createNote(title: string, content: string): Note {
  const db = readDatabase()
  const id = nanoid()
  const now = new Date().toISOString()
  const note: Note = {
    id,
    title,
    content,
    createdAt: now,
    updatedAt: now,
  }

  db.notes.push(note)
  writeDatabase(db)

  return note
}

export function updateNote(id: string, title: string, content: string): Note | undefined {
  const db = readDatabase()
  const index = db.notes.findIndex(note => note.id === id)

  if (index === -1) return undefined

  const now = new Date().toISOString()
  db.notes[index] = {
    ...db.notes[index],
    title,
    content,
    updatedAt: now,
  }

  writeDatabase(db)
  return db.notes[index]
}

export function deleteNote(id: string): boolean {
  const db = readDatabase()
  const initialLength = db.notes.length
  db.notes = db.notes.filter(note => note.id !== id)

  if (db.notes.length < initialLength) {
    writeDatabase(db)
    return true
  }

  return false
}
