<script setup lang="ts">
import { onUnmounted, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppShell from '../components/layout/AppShell.vue'
import SheetToolbar from '../modules/spreadsheet/components/SheetToolbar.vue'
import SpreadsheetGrid from '../modules/spreadsheet/components/SpreadsheetGrid.vue'
import PresencePanel from '../modules/collaboration/components/PresencePanel.vue'
import { useCollaborationStore } from '../modules/collaboration/store/collaborationStore'

const route = useRoute()
const collaborationStore = useCollaborationStore()

watch(
  () => route.params.sheetId,
  (sheetId) => {
    collaborationStore.connect(String(sheetId ?? 'default-sheet'))
  },
  { immediate: true },
)

onUnmounted(() => {
  collaborationStore.disconnect()
})
</script>

<template>
  <AppShell>
    <template #toolbar>
      <SheetToolbar />
    </template>

    <template #main>
      <SpreadsheetGrid />
    </template>

    <template #sidebar>
      <PresencePanel />
    </template>
  </AppShell>
</template>
