<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { useSpreadsheetStore } from '../store/spreadsheetStore'

const spreadsheetStore = useSpreadsheetStore()
const { selectionBounds } = storeToRefs(spreadsheetStore)

const hasSelection = () => !!selectionBounds.value

const onClear = () => {
  if (!hasSelection()) return
  spreadsheetStore.clearSelection()
}

const onFill = () => {
  if (!hasSelection()) return
  const raw = window.prompt('将选中区域全部填充为：', '')
  if (raw === null) return
  spreadsheetStore.fillSelection(raw)
}
</script>

<template>
  <div class="sheet-toolbar">
    <h1>多人实时协同表格系统</h1>
    <div class="toolbar-actions">
      <button type="button" :disabled="!hasSelection()" @click="onClear">清空选中</button>
      <button type="button" :disabled="!hasSelection()" @click="onFill">填充选中</button>
      <button type="button" disabled>撤销</button>
      <button type="button" disabled>重做</button>
      <button type="button" disabled>分享</button>
    </div>
  </div>
</template>

<style scoped>
.sheet-toolbar {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

h1 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
}

.toolbar-actions {
  display: flex;
  gap: 8px;
}

button {
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  padding: 6px 10px;
  background: #f8fafc;
  color: #334155;
}

button:disabled {
  color: #94a3b8;
  cursor: not-allowed;
}
</style>
