<script lang="ts">
  import { notes } from "./notes.svelte.ts";
</script>

<section class="page">
  <div class="hero">
    <img src="/icons/icon-192.png" alt="Notes logo" class="hero-icon" />
    <div>
      <h2 class="hero-title">Notes</h2>
      <p class="hero-sub">Офлайн-приложение для заметок · v1.0.0</p>
    </div>
  </div>

  <div class="cards">
    <div class="card">
      <h3>О приложении</h3>
      <p>
        Приложение для заметок с полной офлайн-поддержкой через SW. Данные
        хранятся в localStorage.
      </p>
    </div>

    <div class="card">
      <h3>Статистика</h3>
      <div class="stat">
        <span class="stat-num">{notes.items.length}</span>
        <span class="stat-label">заметок</span>
      </div>
    </div>

    <div class="card wide">
      <h3>Технологии</h3>
      <div class="tags">
        <span class="tag">Svelte 5</span>
        <span class="tag">Vite 8</span>
        <span class="tag">Service Worker</span>
        <span class="tag">localStorage</span>
        <span class="tag">PWA</span>
      </div>
    </div>
  </div>
</section>

<style>
  .page {
    display: flex;
    flex-direction: column;
    gap: 1.5rem;
  }

  .hero {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 1.25rem;
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 12px;
  }

  .hero-icon {
    width: 56px;
    height: 56px;
    border-radius: 12px;
    flex-shrink: 0;
  }

  .hero-title {
    margin: 0 0 0.2rem;
    font-size: 1.4rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: var(--ink);
  }

  .hero-sub {
    margin: 0;
    font-size: 0.825rem;
    color: var(--ink-muted);
  }

  .cards {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }

  @media (max-width: 520px) {
    .cards {
      grid-template-columns: 1fr;
    }
  }

  .card {
    background: var(--card-bg);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 1.1rem 1.25rem;
  }

  .card.wide {
    grid-column: 1 / -1;
  }

  .card h3 {
    margin: 0 0 0.625rem;
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--ink-muted);
  }

  .card p {
    margin: 0;
    font-size: 0.875rem;
    line-height: 1.65;
    color: var(--ink);
  }

  .stat {
    display: flex;
    align-items: baseline;
    gap: 0.4rem;
    margin-top: 0.25rem;
  }

  .stat-num {
    font-size: 3rem;
    font-weight: 800;
    color: var(--accent);
    letter-spacing: -0.05em;
    line-height: 1;
  }

  .stat-label {
    font-size: 0.875rem;
    color: var(--ink-muted);
    font-weight: 500;
  }

  .tags {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .tag {
    background: var(--hover-bg);
    color: var(--ink-muted);
    border: 1px solid var(--border);
    border-radius: 100px;
    padding: 0.2rem 0.65rem;
    font-size: 0.78rem;
    font-weight: 500;
  }
</style>
