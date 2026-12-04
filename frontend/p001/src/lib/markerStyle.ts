/**
 * Shared OpenLayers marker styles for MapView + ConsoleView.
 * Active (cyan ring) is independent of alarm/status fill color.
 */
import type { Device } from '@/types/devices'
import { Circle as CircleStyle, Fill, Stroke, Style, Text } from 'ol/style'

export type MarkerVisual = 'UNACKED' | 'STATUS_ALARM' | 'ONLINE' | 'REGISTERED' | 'OFFLINE'

export function markerVisual(status: string, hasUnacked: boolean): MarkerVisual {
  if (hasUnacked) return 'UNACKED'
  const s = (status || '').toUpperCase()
  if (s === 'OFFLINE' || s === 'ERROR') return 'OFFLINE'
  if (s === 'ONLINE') return 'ONLINE'
  if (s === 'ALARM' || s === 'ALERT' || s === 'STATUS_ALARM') return 'STATUS_ALARM'
  return 'REGISTERED'
}

export function visualColor(v: MarkerVisual): string {
  if (v === 'UNACKED') return '#e11d48'
  if (v === 'STATUS_ALARM') return '#f97316'
  if (v === 'OFFLINE') return '#a1a1aa'
  if (v === 'ONLINE') return '#16a34a'
  return '#3b82f6'
}

export function cameraIdFromDevice(d: Pick<Device, 'streamPath'>): string {
  const path = (d.streamPath || '').trim()
  return path || 'cam 미설정'
}

/** Active selection: cyan ring + larger fill + camera label. No blink. */
export function buildMarkerStyles(opts: {
  visual: MarkerVisual
  active: boolean
  cameraId: string
}): Style[] {
  const { visual, active, cameraId } = opts
  const styles: Style[] = []
  if (active) {
    styles.push(
      new Style({
        image: new CircleStyle({
          radius: 15,
          fill: new Fill({ color: 'rgba(34, 211, 238, 0.18)' }),
          stroke: new Stroke({ color: '#22d3ee', width: 3 }),
        }),
        zIndex: 20,
      }),
    )
  }
  styles.push(
    new Style({
      image: new CircleStyle({
        radius: active ? 10 : 8,
        fill: new Fill({ color: visualColor(visual) }),
        stroke: new Stroke({ color: '#0f172a', width: 2 }),
      }),
      text: active
        ? new Text({
            text: cameraId,
            offsetY: -20,
            font: '600 11px ui-monospace, Menlo, monospace',
            fill: new Fill({ color: '#f8fafc' }),
            stroke: new Stroke({ color: '#0f172a', width: 3 }),
          })
        : undefined,
      zIndex: active ? 21 : 1,
    }),
  )
  return styles
}
