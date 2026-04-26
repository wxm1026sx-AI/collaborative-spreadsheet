import { ref } from 'vue'
import { defineStore } from 'pinia'
import { RealtimeClient } from '../services/realtimeClient'
import { useSpreadsheetStore } from '../../spreadsheet/store/spreadsheetStore'
import type { CollaborationUser, InboundRealtimeMessage, RealtimeStatus } from '../types'

const realtimeClient = new RealtimeClient()

export const useCollaborationStore = defineStore('collaboration', () => {
  const connectionStatus = ref<RealtimeStatus>('disconnected')
  const participants = ref<CollaborationUser[]>([])
  const activeSheetId = ref<string | null>(null)
  const lastError = ref<string | null>(null)
  const websocketUrl =
    import.meta.env.VITE_WS_URL ?? 'ws://localhost:8080/ws/collaboration'

  const handleInboundMessage = (message: InboundRealtimeMessage) => {
    if (message.type === 'presence_update') {
      participants.value = message.payload.users
      return
    }

    if (message.type === 'cell_patch') {
      const sheet = useSpreadsheetStore()
      sheet.applyRemoteCellPatch(message.payload.cellId, message.payload.value)
    }
  }

  const connect = (sheetId: string) => {
    if (activeSheetId.value === sheetId && realtimeClient.isConnected()) {
      return
    }

    activeSheetId.value = sheetId
    connectionStatus.value = 'connecting'
    lastError.value = null

    realtimeClient.connect(websocketUrl, {
      onOpen: () => {
        connectionStatus.value = 'connected'
        realtimeClient.send({
          type: 'join_sheet',
          payload: { sheetId },
        })
      },
      onClose: () => {
        connectionStatus.value = 'disconnected'
        participants.value = []
      },
      onError: () => {
        connectionStatus.value = 'error'
        lastError.value = 'WebSocket connection failed'
      },
      onMessage: handleInboundMessage,
    })
  }

  const disconnect = () => {
    if (activeSheetId.value) {
      realtimeClient.send({
        type: 'leave_sheet',
        payload: { sheetId: activeSheetId.value },
      })
    }
    realtimeClient.disconnect()
    activeSheetId.value = null
    connectionStatus.value = 'disconnected'
    participants.value = []
  }

  const sendCellPatch = (cellId: string, value: string, version: number) => {
    if (!activeSheetId.value) {
      return
    }

    realtimeClient.send({
      type: 'cell_patch',
      payload: {
        sheetId: activeSheetId.value,
        cellId,
        value,
        version,
      },
    })
  }

  const reset = () => {
    disconnect()
    lastError.value = null
  }

  return {
    connectionStatus,
    participants,
    activeSheetId,
    lastError,
    connect,
    disconnect,
    sendCellPatch,
    reset,
  }
})
