<script lang="ts">
  import type { Note } from './notes.svelte.ts'
  import { notes } from './notes.svelte.ts'

  let { note }: { note: Note } = $props()

  const date = $derived(
    new Date(note.createdAt).toLocaleString('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  )

  const reminderDate = $derived(
    note.reminder
      ? new Date(note.reminder).toLocaleString('ru-RU', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : null
  )
</script>

<li class="note-item">
  <p class="note-text">{note.text}</p>
  {#if reminderDate}
    <p class="reminder-badge">[!] Напоминание: {reminderDate}</p>
  {/if}
  <div class="note-footer">
    <span class="note-date">{date}</span>
    <button class="delete-btn" onclick={() => notes.remove(note.id)} aria-label="Удалить">x</button>
  </div>
</li>

<style>
  .note-item {
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 0.875rem 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    transition: border-color 0.15s;
  }

  .note-item:hover {
    border-color: #d4d0c8;
  }

  .note-text {
    margin: 0;
    font-size: 0.9rem;
    line-height: 1.55;
    word-break: break-word;
    color: var(--ink);
  }

  .reminder-badge {
    margin: 0;
    font-size: 0.72rem;
    color: #7c3aed;
    font-weight: 600;
  }

  .note-footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  .note-date {
    font-size: 0.7rem;
    color: var(--ink-muted);
  }

  .delete-btn {
    background: none;
    border: none;
    color: var(--ink-muted);
    cursor: pointer;
    font-size: 0.75rem;
    padding: 0.2rem 0.4rem;
    border-radius: 4px;
    line-height: 1;
    transition: color 0.15s, background 0.15s;
  }

  .delete-btn:hover {
    color: var(--offline-color);
    background: #fef2f2;
  }
</style>
