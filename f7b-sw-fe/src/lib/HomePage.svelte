<script lang="ts">
  import { onMount, onDestroy } from 'svelte'
  import { notes } from './notes.svelte.ts'
  import NoteItem from './NoteItem.svelte'
  import { socket } from './socket'
  import { isPushSubscribed, subscribeToPush, unsubscribeFromPush } from './push'

  let draft = $state('')
  let reminderText = $state('')
  let reminderTime = $state('')
  let pushEnabled = $state(false)
  let toast = $state<string | null>(null)
  let toastTimer: ReturnType<typeof setTimeout> | null = null

  function showToast(text: string) {
    toast = text
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => (toast = null), 3000)
  }

  function submit(e: Event) {
    e.preventDefault()
    notes.add(draft)
    draft = ''
  }

  function submitReminder(e: Event) {
    e.preventDefault()
    const ts = new Date(reminderTime).getTime()
    if (ts <= Date.now()) {
      alert('Дата напоминания должна быть в будущем')
      return
    }
    notes.addWithReminder(reminderText, ts)
    reminderText = ''
    reminderTime = ''
  }

  async function enablePush() {
    if (Notification.permission === 'denied') {
      alert('Уведомления запрещены. Разрешите их в настройках браузера.')
      return
    }
    if (Notification.permission === 'default') {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') {
        alert('Необходимо разрешить уведомления.')
        return
      }
    }
    await subscribeToPush()
    pushEnabled = true
  }

  async function disablePush() {
    await unsubscribeFromPush()
    pushEnabled = false
  }

  onMount(async () => {
    pushEnabled = await isPushSubscribed()

    socket.on('taskAdded', (task: { text: string }) => {
      showToast(`Новая задача: ${task.text}`)
    })
  })

  onDestroy(() => {
    socket.off('taskAdded')
    if (toastTimer) clearTimeout(toastTimer)
  })
</script>

{#if toast}
  <div class="toast">{toast}</div>
{/if}

<section class="page">
  <!-- Обычная заметка -->
  <form class="add-form" onsubmit={submit}>
    <textarea
      class="add-input"
      bind:value={draft}
      placeholder="Новая заметка… (Ctrl+Enter — добавить)"
      rows="3"
      onkeydown={(e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) submit(e)
      }}
    ></textarea>
    <div class="form-footer">
      <button class="add-btn" type="submit" disabled={!draft.trim()}>
        Добавить
      </button>
    </div>
  </form>

  <!-- Заметка с напоминанием -->
  <form class="reminder-form" onsubmit={submitReminder}>
    <p class="reminder-label">Заметка с напоминанием</p>
    <div class="reminder-inputs">
      <input
        class="reminder-text-input"
        type="text"
        bind:value={reminderText}
        placeholder="Текст напоминания"
        required
      />
      <input
        class="reminder-dt-input"
        type="datetime-local"
        bind:value={reminderTime}
        required
      />
    </div>
    <div class="form-footer">
      <button class="add-btn add-btn--reminder" type="submit" disabled={!reminderText.trim() || !reminderTime}>
        Добавить с напоминанием
      </button>
    </div>
  </form>

  {#if notes.items.length === 0}
    <p class="empty">Заметок пока нет. Добавьте первую!</p>
  {:else}
    <ul class="notes-list">
      {#each notes.items as note (note.id)}
        <NoteItem {note} />
      {/each}
    </ul>
  {/if}

  <footer class="push-footer">
    {#if !pushEnabled}
      <button class="push-btn push-btn--enable" onclick={enablePush}>
        Включить уведомления
      </button>
    {:else}
      <button class="push-btn push-btn--disable" onclick={disablePush}>
        Отключить уведомления
      </button>
    {/if}
  </footer>
</section>

<style>
  .toast {
    position: fixed;
    top: 1rem;
    right: 1rem;
    background: #4285f4;
    color: #fff;
    padding: 0.75rem 1rem;
    border-radius: 8px;
    font-size: 0.875rem;
    font-weight: 500;
    z-index: 1000;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    animation: slide-in 0.2s ease;
  }

  @keyframes slide-in {
    from { transform: translateX(110%); opacity: 0; }
    to   { transform: translateX(0);    opacity: 1; }
  }

  .page {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .add-form,
  .reminder-form {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .reminder-form {
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 1rem;
    border-left: 3px solid #7c3aed;
  }

  .reminder-label {
    margin: 0;
    font-size: 0.78rem;
    font-weight: 700;
    color: #7c3aed;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .reminder-inputs {
    display: flex;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .reminder-text-input {
    flex: 1 1 180px;
    padding: 0.55rem 0.85rem;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    color: var(--ink);
    font-size: 0.875rem;
    font-family: inherit;
    transition: border-color 0.15s;
  }

  .reminder-dt-input {
    flex: 0 1 200px;
    padding: 0.55rem 0.85rem;
    background: var(--bg);
    border: 1px solid var(--border);
    border-radius: 8px;
    color: var(--ink);
    font-size: 0.875rem;
    font-family: inherit;
    transition: border-color 0.15s;
  }

  .reminder-text-input:focus,
  .reminder-dt-input:focus {
    outline: none;
    border-color: #7c3aed;
  }

  .add-input {
    width: 100%;
    padding: 0.75rem 1rem;
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    color: var(--ink);
    font-size: 0.9rem;
    font-family: inherit;
    resize: vertical;
    transition: border-color 0.15s, box-shadow 0.15s;
    line-height: 1.5;
  }

  .add-input:focus {
    outline: none;
    border-color: var(--border-focus);
    box-shadow: 0 0 0 3px var(--accent-soft);
  }

  .add-input::placeholder {
    color: var(--ink-muted);
  }

  .form-footer {
    display: flex;
    justify-content: flex-end;
  }

  .add-btn {
    padding: 0.5rem 1.25rem;
    background: var(--accent);
    color: #fff;
    border: none;
    border-radius: 8px;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
    transition: opacity 0.15s;
  }

  .add-btn--reminder {
    background: #7c3aed;
  }

  .add-btn:hover:not(:disabled) {
    opacity: 0.85;
  }

  .add-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .notes-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }

  .empty {
    text-align: center;
    color: var(--ink-muted);
    margin: 2.5rem 0;
    font-size: 0.9rem;
  }

  .push-footer {
    display: flex;
    justify-content: center;
    padding-top: 0.5rem;
    border-top: 1px solid var(--border);
  }

  .push-btn {
    padding: 0.45rem 1.1rem;
    border: none;
    border-radius: 8px;
    font-size: 0.825rem;
    font-weight: 600;
    cursor: pointer;
    transition: opacity 0.15s;
  }

  .push-btn--enable {
    background: var(--online-color);
    color: #fff;
  }

  .push-btn--disable {
    background: var(--offline-color);
    color: #fff;
  }

  .push-btn:hover {
    opacity: 0.82;
  }
</style>
