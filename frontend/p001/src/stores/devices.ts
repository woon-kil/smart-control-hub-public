import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getDevice, listDevices, registerDevice } from '@/lib/api'
import type { Device, DeviceCreateRequest } from '@/types/devices'

export const useDevicesStore = defineStore('devices', () => {
  const devices = ref<Device[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchList(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      devices.value = await listDevices()
    } catch (e) {
      error.value = String(e)
    } finally {
      loading.value = false
    }
  }

  async function fetchOne(deviceKey: string): Promise<Device | null> {
    try {
      return await getDevice(deviceKey)
    } catch (e) {
      error.value = String(e)
      return null
    }
  }

  async function create(body: DeviceCreateRequest): Promise<Device | null> {
    error.value = null
    try {
      const created = await registerDevice(body)
      await fetchList()
      return created
    } catch (e) {
      error.value = String(e)
      return null
    }
  }

  return {
    devices,
    loading,
    error,
    fetchList,
    fetchOne,
    create,
  }
})