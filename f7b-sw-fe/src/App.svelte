<script lang="ts">
  import HomePage from "./lib/HomePage.svelte";
  import AboutPage from "./lib/AboutPage.svelte";

  type Route = "home" | "about";

  let route = $state<Route>("home");
  let online = $state(true);
  let reconnecting = $state(false);

  $effect(() => {
    if (!("serviceWorker" in navigator)) return;

    const handler = (event: MessageEvent) => {
      if (event.data?.type === "NETWORK_STATUS") {
        online = event.data.online;
        reconnecting = false;
      }
    };

    navigator.serviceWorker.addEventListener("message", handler);

    navigator.serviceWorker.ready.then((reg) => {
      reg.active?.postMessage({ type: "GET_STATUS" });
    });

    return () =>
      navigator.serviceWorker.removeEventListener("message", handler);
  });

  async function reconnect() {
    reconnecting = true;
    const reg = await navigator.serviceWorker.getRegistration();
    reg?.active?.postMessage({ type: "CHECK_NETWORK" });
    setTimeout(() => {
      reconnecting = false;
    }, 4000);
  }
</script>

<div class="shell">
  <header class="shell-header">
    <div class="header-inner">
      <div class="brand">
        <img src="/icons/icon-72.png" alt="logo" class="brand-logo" />
        <span class="brand-name">Notes</span>
      </div>

      <nav class="nav">
        <button
          class="nav-link"
          class:active={route === "home"}
          onclick={() => (route = "home")}
        >
          Заметки
        </button>
        <button
          class="nav-link"
          class:active={route === "about"}
          onclick={() => (route = "about")}
        >
          О нас
        </button>
      </nav>

      <div class="status-group">
        <div class="status" class:offline={!online}>
          <span class="status-dot"></span>
          <span class="status-label">{online ? "Online" : "Offline"}</span>
        </div>

        {#if !online}
          <button class="reconnect-btn" onclick={reconnect} disabled={reconnecting}>
            {reconnecting ? "…" : "Переподключиться"}
          </button>
        {/if}
      </div>
    </div>
  </header>

  <main class="shell-content">
    <h1 class="page-title">{route === "home" ? "Мои заметки" : "О приложении"}</h1>

    {#if route === "home"}
      <HomePage />
    {:else}
      <AboutPage />
    {/if}
  </main>
</div>

<style>
  .shell {
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
  }

  .shell-header {
    position: sticky;
    top: 0;
    z-index: 100;
    background: var(--header-bg);
    border-bottom: 1px solid var(--border);
    backdrop-filter: blur(10px);
  }

  .header-inner {
    max-width: 680px;
    margin: 0 auto;
    padding: 0.7rem 1.25rem;
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-right: auto;
  }

  .brand-logo {
    width: 26px;
    height: 26px;
    border-radius: 6px;
  }

  .brand-name {
    font-weight: 800;
    font-size: 1rem;
    color: var(--ink);
    letter-spacing: -0.02em;
  }

  .nav {
    display: flex;
    gap: 0.125rem;
  }

  .nav-link {
    background: none;
    border: none;
    padding: 0.35rem 0.8rem;
    border-radius: 6px;
    font-size: 0.875rem;
    font-weight: 500;
    color: var(--ink-muted);
    cursor: pointer;
    transition: color 0.15s, background 0.15s;
  }

  .nav-link:hover {
    color: var(--ink);
    background: var(--hover-bg);
  }

  .nav-link.active {
    color: var(--accent);
    background: var(--accent-soft);
    font-weight: 600;
  }

  .status-group {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .status {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    font-size: 0.7rem;
    font-weight: 600;
    color: var(--online-color);
    letter-spacing: 0.03em;
  }

  .status.offline {
    color: var(--offline-color);
  }

  .status-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
    flex-shrink: 0;
  }

  .status-label {
    text-transform: uppercase;
    font-size: 0.68rem;
  }

  .reconnect-btn {
    background: var(--ink);
    color: #fff;
    border: none;
    padding: 0.3rem 0.7rem;
    border-radius: 6px;
    font-size: 0.72rem;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
    transition: opacity 0.15s;
  }

  .reconnect-btn:hover:not(:disabled) {
    opacity: 0.8;
  }

  .reconnect-btn:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .shell-content {
    flex: 1;
    max-width: 680px;
    width: 100%;
    margin: 0 auto;
    padding: 2rem 1.25rem 4rem;
    box-sizing: border-box;
  }

  .page-title {
    margin: 0 0 1.5rem;
    font-size: 1.75rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: var(--ink);
  }
</style>
