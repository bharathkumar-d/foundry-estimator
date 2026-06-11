import { compressToEncodedURIComponent, decompressFromEncodedURIComponent } from 'lz-string'
import { normalizeScenario } from './normalize'
import type { Scenario } from './types'

export function encodeScenario(scenario: Scenario): string {
  return compressToEncodedURIComponent(JSON.stringify(scenario))
}

export function decodeScenario(encoded: string): Scenario | null {
  try {
    const json = decompressFromEncodedURIComponent(encoded)
    if (!json) return null
    const parsed = JSON.parse(json) as Scenario
    if (!Array.isArray(parsed.agents)) return null
    return normalizeScenario(parsed)
  } catch {
    return null
  }
}

export function shareUrl(scenario: Scenario): string {
  const url = new URL(window.location.href)
  url.hash = `s=${encodeScenario(scenario)}`
  return url.toString()
}

export function scenarioFromUrl(): Scenario | null {
  const m = window.location.hash.match(/s=([^&]+)/)
  return m ? decodeScenario(m[1]) : null
}
