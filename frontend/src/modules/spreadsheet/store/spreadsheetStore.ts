import { computed, ref, shallowReactive } from 'vue'
import { defineStore } from 'pinia'
import { cellKey, parseCellId, rowColToCellId } from '../utils/cellRef'

export const ROW_COUNT = 10_000
export const COL_COUNT = 400
export const CELL_WIDTH = 96
export const ROW_HEIGHT = 28
export const ROW_HEADER_WIDTH = 48
export const COL_HEADER_HEIGHT = 28

export interface CellAddress {
  row: number
  col: number
}

function boundsFromSelection(
  anchor: CellAddress | null,
  focus: CellAddress | null,
): { r1: number; r2: number; c1: number; c2: number } | null {
  if (!anchor || !focus) return null
  const r1 = Math.min(anchor.row, focus.row)
  const r2 = Math.max(anchor.row, focus.row)
  const c1 = Math.min(anchor.col, focus.col)
  const c2 = Math.max(anchor.col, focus.col)
  return { r1, r2, c1, c2 }
}

export const useSpreadsheetStore = defineStore('spreadsheet', () => {
  const activeSheetId = ref('default-sheet')
  /** Sparse cell values */
  const cells = shallowReactive(new Map<string, string>())
  const anchor = ref<CellAddress | null>({ row: 0, col: 0 })
  const focus = ref<CellAddress | null>({ row: 0, col: 0 })
  const isSelecting = ref(false)
  const editDraft = ref('')
  const isEditing = ref(false)
  const localRevision = ref(0)

  const selectionBounds = computed(() => boundsFromSelection(anchor.value, focus.value))

  const setActiveSheet = (sheetId: string) => {
    activeSheetId.value = sheetId
  }

  const getCellValue = (row: number, col: number) => cells.get(cellKey(row, col)) ?? ''

  const setCellValue = (row: number, col: number, value: string) => {
    const key = cellKey(row, col)
    if (value === '') cells.delete(key)
    else cells.set(key, value)
  }

  const beginEdit = (row: number, col: number) => {
    anchor.value = { row, col }
    focus.value = { row, col }
    editDraft.value = getCellValue(row, col)
    isEditing.value = true
  }

  const cancelEdit = () => {
    isEditing.value = false
    editDraft.value = ''
  }

  const commitEdit = () => {
    if (!isEditing.value || !anchor.value) return
    const { row, col } = anchor.value
    setCellValue(row, col, editDraft.value)
    isEditing.value = false
    editDraft.value = ''
    localRevision.value += 1
    return {
      cellId: rowColToCellId(row, col),
      value: getCellValue(row, col),
      version: localRevision.value,
    }
  }

  const selectCell = (row: number, col: number, extend = false) => {
    if (extend && anchor.value) {
      focus.value = { row, col }
    } else {
      anchor.value = { row, col }
      focus.value = { row, col }
    }
  }

  const moveActive = (dRow: number, dCol: number, extend: boolean) => {
    const base = extend ? focus.value ?? anchor.value : anchor.value
    if (!base) return
    const row = Math.max(0, Math.min(ROW_COUNT - 1, base.row + dRow))
    const col = Math.max(0, Math.min(COL_COUNT - 1, base.col + dCol))
    if (extend) {
      if (!anchor.value) anchor.value = { ...base }
      focus.value = { row, col }
    } else {
      anchor.value = { row, col }
      focus.value = { row, col }
    }
  }

  const clearSelection = () => {
    const b = selectionBounds.value
    if (!b) return
    for (let r = b.r1; r <= b.r2; r++) {
      for (let c = b.c1; c <= b.c2; c++) {
        setCellValue(r, c, '')
      }
    }
    localRevision.value += 1
  }

  const fillSelection = (value: string) => {
    const b = selectionBounds.value
    if (!b) return
    for (let r = b.r1; r <= b.r2; r++) {
      for (let c = b.c1; c <= b.c2; c++) {
        setCellValue(r, c, value)
      }
    }
    localRevision.value += 1
  }

  const applyRemoteCellPatch = (cellId: string, value: string) => {
    const pos = parseCellId(cellId)
    if (!pos) return
    setCellValue(pos.row, pos.col, value)
  }

  const isInSelection = (row: number, col: number) => {
    const b = selectionBounds.value
    if (!b) return false
    return row >= b.r1 && row <= b.r2 && col >= b.c1 && col <= b.c2
  }

  return {
    activeSheetId,
    cells,
    anchor,
    focus,
    isSelecting,
    isEditing,
    editDraft,
    localRevision,
    selectionBounds,
    ROW_COUNT,
    COL_COUNT,
    setActiveSheet,
    getCellValue,
    setCellValue,
    beginEdit,
    cancelEdit,
    commitEdit,
    selectCell,
    moveActive,
    clearSelection,
    fillSelection,
    applyRemoteCellPatch,
    isInSelection,
  }
})
