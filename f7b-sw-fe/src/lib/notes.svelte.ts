import { socket } from './socket'

export interface Note {
  id: string
  text: string
  createdAt: number
  reminder?: number
}

const STORAGE_KEY = 'notes-app-data'

function loadNotes(): Note[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function createNotesStore() {
  let items = $state<Note[]>(loadNotes())

  $effect.root(() => {
    $effect(() => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    })
  })

  return {
    get items() {
      return items
    },
    add(text: string) {
      const trimmed = text.trim()
      if (!trimmed) return
      items = [{ id: crypto.randomUUID(), text: trimmed, createdAt: Date.now() }, ...items]
      socket.emit('newTask', { text: trimmed, timestamp: Date.now() })
    },
    addWithReminder(text: string, reminderTimestamp: number) {
      const trimmed = text.trim()
      if (!trimmed) return
      const note: Note = {
        id: crypto.randomUUID(),
        text: trimmed,
        createdAt: Date.now(),
        reminder: reminderTimestamp,
      }
      items = [note, ...items]
      socket.emit('newReminder', { id: note.id, text: trimmed, reminderTime: reminderTimestamp })
    },
    remove(id: string) {
      items = items.filter((n) => n.id !== id)
    },
  }
}

export const notes = createNotesStore()
