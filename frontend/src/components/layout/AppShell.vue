<template>
  <div class="app-shell">
    <header class="shell-toolbar">
      <slot name="toolbar" />
    </header>
    <main class="shell-main">
      <slot name="main" />
    </main>
    <aside class="shell-sidebar">
      <slot name="sidebar" />
    </aside>
  </div>
</template>

<style scoped>
.app-shell {
  display: grid;
  grid-template-areas:
    "toolbar toolbar"
    "main sidebar";
  grid-template-columns: 1fr 280px;
  grid-template-rows: 64px 1fr;
  height: 100vh;
  background: #f8fafc;
}

.shell-toolbar {
  grid-area: toolbar;
  border-bottom: 1px solid #e2e8f0;
  background: #ffffff;
}

.shell-main {
  grid-area: main;
  min-height: 0;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.shell-sidebar {
  grid-area: sidebar;
  border-left: 1px solid #e2e8f0;
  background: #ffffff;
}
</style>
