<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useVirtualizer } from '@tanstack/vue-virtual'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { colIndexToLetters } from '../utils/cellRef'
import {
  CELL_WIDTH,
  COL_COUNT,
  COL_HEADER_HEIGHT,
  ROW_COUNT,
  ROW_HEADER_WIDTH,
  ROW_HEIGHT,
  useSpreadsheetStore,
} from '../store/spreadsheetStore'
import { useCollaborationStore } from '../../collaboration/store/collaborationStore'

const route = useRoute()
const spreadsheetStore = useSpreadsheetStore()
const collaborationStore = useCollaborationStore()

const {
  activeSheetId,
  anchor,
  focus,
  isSelecting,
  isEditing,
  editDraft,
} = storeToRefs(spreadsheetStore)

const viewportRef = ref<HTMLElement | null>(null)
const editorInputRef = ref<HTMLInputElement | null>(null)
const scrollLeft = ref(0)
const scrollTop = ref(0)
const viewportWidth = ref(800)
/** Match body viewport: reserve vertical scrollbar so header clip aligns horizontally */
const scrollbarWidth = ref(0)

const totalInnerWidth = ROW_HEADER_WIDTH + COL_COUNT * CELL_WIDTH
const totalInnerHeight = ROW_COUNT * ROW_HEIGHT

const rowVirtualizer = useVirtualizer(
  computed(() => ({
    count: ROW_COUNT,
    getScrollElement: () => viewportRef.value,
    estimateSize: () => ROW_HEIGHT,
    overscan: 8,
  })),
)

const visibleColRange = computed(() => {
  const w = Math.max(0, viewportWidth.value - ROW_HEADER_WIDTH)
  let first = Math.max(0, Math.floor(scrollLeft.value / CELL_WIDTH) - 1)
  const visible = Math.ceil(w / CELL_WIDTH) + 3
  let last = Math.min(COL_COUNT - 1, first + visible)
  const b = spreadsheetStore.selectionBounds
  if (b) {
    first = Math.min(first, b.c1)
    last = Math.max(last, b.c2)
  }
  last = Math.min(COL_COUNT - 1, last)
  return { first, last }
})

const headerCols = computed(() => {
  const { first, last } = visibleColRange.value
  const cols: number[] = []
  for (let c = first; c <= last; c++) cols.push(c)
  return cols
})

const virtualRows = computed(() => {
  scrollLeft.value
  scrollTop.value
  return rowVirtualizer.value.getVirtualItems()
})

function onScroll() {
  const el = viewportRef.value
  if (!el) return
  scrollLeft.value = el.scrollLeft
  scrollTop.value = el.scrollTop
  viewportWidth.value = el.clientWidth
  scrollbarWidth.value = Math.max(0, el.offsetWidth - el.clientWidth)
}

function onResize() {
  const el = viewportRef.value
  if (el) {
    viewportWidth.value = el.clientWidth
    scrollbarWidth.value = Math.max(0, el.offsetWidth - el.clientWidth)
  }
}

function colLeft(col: number) {
  return ROW_HEADER_WIDTH + col * CELL_WIDTH
}

function isAnchor(row: number, col: number) {
  return (
    anchor.value?.row === row &&
    anchor.value?.col === col &&
    focus.value?.row === row &&
    focus.value?.col === col
  )
}

function isSelectedCell(row: number, col: number) {
  return spreadsheetStore.isInSelection(row, col)
}

function onCellMouseDown(row: number, col: number, e: MouseEvent) {
  if (e.button !== 0) return
  e.preventDefault()
  spreadsheetStore.selectCell(row, col, e.shiftKey)
  isSelecting.value = true
}

function onCellMouseEnter(row: number, col: number) {
  if (!isSelecting.value) return
  spreadsheetStore.selectCell(row, col, true)
}

function onCellDblClick(row: number, col: number) {
  spreadsheetStore.beginEdit(row, col)
}

function endSelect() {
  isSelecting.value = false
}

function commitAndBroadcast() {
  const result = spreadsheetStore.commitEdit()
  if (result) {
    collaborationStore.sendCellPatch(result.cellId, result.value, result.version)
  }
}

function onEditorKeydown(e: KeyboardEvent) {
  if (e.key === 'Enter') {
    e.preventDefault()
    commitAndBroadcast()
  }
  if (e.key === 'Escape') {
    e.preventDefault()
    spreadsheetStore.cancelEdit()
  }
}

function onGridKeydown(e: KeyboardEvent) {
  if (isEditing.value) return

  const extend = e.shiftKey

  if (e.key === 'Enter' || e.key === 'F2') {
    e.preventDefault()
    if (anchor.value) spreadsheetStore.beginEdit(anchor.value.row, anchor.value.col)
    return
  }

  if (e.key === 'Escape') {
    spreadsheetStore.cancelEdit()
    return
  }

  const step = e.ctrlKey || e.metaKey ? 10 : 1

  if (e.key === 'ArrowDown') {
    e.preventDefault()
    spreadsheetStore.moveActive(step, 0, extend)
  } else if (e.key === 'ArrowUp') {
    e.preventDefault()
    spreadsheetStore.moveActive(-step, 0, extend)
  } else if (e.key === 'ArrowRight') {
    e.preventDefault()
    spreadsheetStore.moveActive(0, step, extend)
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault()
    spreadsheetStore.moveActive(0, -step, extend)
  } else if (e.key === 'Tab') {
    e.preventDefault()
    spreadsheetStore.moveActive(0, e.shiftKey ? -1 : 1, false)
  }
}

watch(isEditing, async (editing) => {
  if (editing) {
    await nextTick()
    editorInputRef.value?.focus()
    editorInputRef.value?.select()
  }
})

watch(
  () => [anchor.value?.row, anchor.value?.col, focus.value?.row, focus.value?.col],
  () => {
    const f = focus.value ?? anchor.value
    if (!f || !viewportRef.value) return
    const { row, col } = f
    const el = viewportRef.value
    const cellTop = row * ROW_HEIGHT
    const cellBottom = cellTop + ROW_HEIGHT
    const cellLeft = colLeft(col)
    const cellRight = cellLeft + CELL_WIDTH

    if (cellTop < el.scrollTop) el.scrollTop = cellTop
    else if (cellBottom > el.scrollTop + el.clientHeight) el.scrollTop = cellBottom - el.clientHeight

    if (cellLeft < el.scrollLeft) el.scrollLeft = cellLeft
    else if (cellRight > el.scrollLeft + el.clientWidth) el.scrollLeft = cellRight - el.clientWidth
  },
)

onMounted(() => {
  spreadsheetStore.setActiveSheet(String(route.params.sheetId ?? 'default-sheet'))
  document.addEventListener('mouseup', endSelect)
  window.addEventListener('resize', onResize)
  nextTick(() => {
    onScroll()
    onResize()
    viewportRef.value?.focus({ preventScroll: true })
  })
})

onUnmounted(() => {
  document.removeEventListener('mouseup', endSelect)
  window.removeEventListener('resize', onResize)
})
</script>

<template>
  <section class="spreadsheet-grid" tabindex="0" @keydown="onGridKeydown">
    <p class="meta">工作表: {{ activeSheetId }} · 虚拟行 {{ ROW_COUNT.toLocaleString() }} × 列 {{ COL_COUNT }}</p>

    <div class="sheet">
      <!-- 与表体共用 inner 坐标：角标在可横向平移层内，避免列标题整体偏移 -->
      <div
        class="col-header-row"
        :style="{
          height: `${COL_HEADER_HEIGHT}px`,
          paddingRight: `${scrollbarWidth}px`,
        }"
      >
        <div class="col-header-scroll">
          <div
            class="col-header-inner"
            :style="{
              width: `${totalInnerWidth}px`,
              transform: `translateX(-${scrollLeft}px)`,
            }"
          >
            <div
              class="corner-abs"
              :style="{
                position: 'absolute',
                left: 0,
                top: 0,
                width: `${ROW_HEADER_WIDTH}px`,
                height: `${COL_HEADER_HEIGHT}px`,
              }"
            />
            <span
              v-for="c in headerCols"
              :key="c"
              class="col-head-cell"
              :style="{
                position: 'absolute',
                left: `${colLeft(c)}px`,
                width: `${CELL_WIDTH}px`,
                height: `${COL_HEADER_HEIGHT}px`,
              }"
            >
              {{ colIndexToLetters(c) }}
            </span>
          </div>
        </div>
      </div>

      <div ref="viewportRef" class="viewport" @scroll="onScroll">
        <div
          class="inner"
          :style="{
            width: `${totalInnerWidth}px`,
            height: `${totalInnerHeight}px`,
            position: 'relative',
          }"
        >
          <div
            v-for="vRow in virtualRows"
            :key="vRow.index"
            class="virtual-row"
            :data-index="vRow.index"
            :style="{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: `${vRow.size}px`,
              transform: `translateY(${vRow.start}px)`,
            }"
          >
            <div
              class="row-gutter"
              :style="{
                width: `${ROW_HEADER_WIDTH}px`,
                height: `${ROW_HEIGHT}px`,
              }"
              @mousedown="onCellMouseDown(vRow.index, 0, $event)"
              @mouseenter="onCellMouseEnter(vRow.index, 0)"
            >
              {{ vRow.index + 1 }}
            </div>
            <div
              class="col-offset-spacer"
              :style="{
                width: `${visibleColRange.first * CELL_WIDTH}px`,
                height: `${ROW_HEIGHT}px`,
              }"
              aria-hidden="true"
            />
            <div
              v-for="col in headerCols"
              :key="col"
              class="cell"
              :class="{
                selected: isSelectedCell(vRow.index, col),
                active: isAnchor(vRow.index, col),
              }"
              :style="{
                width: `${CELL_WIDTH}px`,
                height: `${ROW_HEIGHT}px`,
              }"
              @mousedown="onCellMouseDown(vRow.index, col, $event)"
              @mouseenter="onCellMouseEnter(vRow.index, col)"
              @dblclick="onCellDblClick(vRow.index, col)"
            >
              <input
                v-if="
                  isEditing &&
                  anchor?.row === vRow.index &&
                  anchor?.col === col
                "
                ref="editorInputRef"
                v-model="editDraft"
                class="cell-editor"
                @keydown="onEditorKeydown"
                @blur="commitAndBroadcast"
              />
              <span v-else class="cell-text">{{ spreadsheetStore.getCellValue(vRow.index, col) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <p class="hint">单击选择 · 拖选范围 · Shift+方向键扩展 · Enter/F2 编辑 · Tab 横向移动</p>
  </section>
</template>

<style scoped>
.spreadsheet-grid {
  margin: 12px 16px 16px;
  outline: none;
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
}

.meta {
  margin: 0 0 8px;
  font-size: 12px;
  color: #64748b;
}

.hint {
  margin: 8px 0 0;
  font-size: 12px;
  color: #94a3b8;
}

.sheet {
  display: flex;
  flex-direction: column;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  overflow: hidden;
  background: #fff;
  min-height: 360px;
  flex: 1;
}

.col-header-row {
  flex-shrink: 0;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
  box-sizing: border-box;
}

.col-header-scroll {
  width: 100%;
  overflow: hidden;
  position: relative;
}

.corner-abs {
  box-sizing: border-box;
  border-right: 1px solid #e2e8f0;
  background: #f8fafc;
}

.col-offset-spacer {
  flex-shrink: 0;
  flex-grow: 0;
}

.col-header-inner {
  position: relative;
  height: 100%;
}

.col-head-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 600;
  color: #64748b;
  border-right: 1px solid #e2e8f0;
  box-sizing: border-box;
}

.viewport {
  flex: 1;
  overflow: auto;
  min-height: 280px;
}

.inner {
  background: #fff;
}

.virtual-row {
  display: flex;
  flex-direction: row;
  align-items: stretch;
}

.row-gutter {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  color: #94a3b8;
  background: #f8fafc;
  border-right: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
  box-sizing: border-box;
  user-select: none;
}

.cell {
  flex-shrink: 0;
  border-right: 1px solid #e2e8f0;
  border-bottom: 1px solid #e2e8f0;
  box-sizing: border-box;
  font-size: 12px;
  padding: 2px 6px;
  display: flex;
  align-items: center;
  overflow: hidden;
  cursor: cell;
  user-select: none;
}

.cell.selected {
  background: rgba(59, 130, 246, 0.12);
}

.cell.active {
  outline: 2px solid #3b82f6;
  outline-offset: -2px;
  z-index: 1;
}

.cell-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  width: 100%;
}

.cell-editor {
  width: 100%;
  height: 100%;
  border: none;
  outline: none;
  font: inherit;
  padding: 0 2px;
  background: #fff;
}
</style>
