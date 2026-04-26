export type RealtimeStatus =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'error'

export interface CollaborationUser {
  id: string
  name: string
}

export interface CellPatchMessage {
  sheetId: string
  cellId: string
  value: string
  version: number
}

export interface PresenceMessage {
  sheetId: string
  users: CollaborationUser[]
}

export interface RealtimeEnvelope<TType extends string, TPayload> {
  type: TType
  payload: TPayload
}

export type OutboundRealtimeMessage =
  | RealtimeEnvelope<'join_sheet', { sheetId: string }>
  | RealtimeEnvelope<'leave_sheet', { sheetId: string }>
  | RealtimeEnvelope<'cell_patch', CellPatchMessage>

export type InboundRealtimeMessage =
  | RealtimeEnvelope<'presence_update', PresenceMessage>
  | RealtimeEnvelope<'cell_patch', CellPatchMessage>
