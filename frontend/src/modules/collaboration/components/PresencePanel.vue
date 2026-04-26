<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useCollaborationStore } from '../store/collaborationStore'

const collaborationStore = useCollaborationStore()
const { participants, connectionStatus, activeSheetId, lastError } =
  storeToRefs(collaborationStore)
</script>

<template>
  <section class="presence-panel">
    <h3>协作状态</h3>
    <p class="status">
      WebSocket: <strong>{{ connectionStatus }}</strong>
    </p>
    <p v-if="activeSheetId" class="status">Sheet Channel: {{ activeSheetId }}</p>
    <p v-if="lastError" class="error">{{ lastError }}</p>
    <p v-if="participants.length === 0" class="empty">暂无在线成员</p>
    <ul>
      <li v-for="user in participants" :key="user.id">{{ user.name }}</li>
    </ul>
  </section>
</template>

<style scoped>
.presence-panel {
  padding: 20px;
}

.status {
  margin-bottom: 8px;
}

.error {
  margin: 0 0 8px;
  color: #dc2626;
}

.empty {
  margin: 0 0 8px;
  color: #64748b;
}

ul {
  margin: 0;
  padding-left: 18px;
}
</style>
