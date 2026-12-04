export interface Device {
  id: number
  deviceKey: string
  name: string
  streamPath: string
  latitude: number | null
  longitude: number | null
  hasCoordinates?: boolean
  status: string
}

export interface DeviceCreateRequest {
  deviceKey: string
  name: string
  streamPath?: string
  latitude?: number
  longitude?: number
}