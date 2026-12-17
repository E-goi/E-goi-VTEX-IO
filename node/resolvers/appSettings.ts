import type { ServiceContext } from '@vtex/api'

import type { Clients } from '../clients'
import type { AppSettings } from '../typings/appSettings'
import {
  sanitizePixelSettings,
  validateSettingsInput,
} from '../utils/settingsValidation'

export async function saveAppSettings(
  _: unknown,
  args: { input?: Partial<AppSettings> },
  context: ServiceContext<Clients>
): Promise<Boolean> {
  const {
    clients: { apps },
  } = context

  const appId = process.env.VTEX_APP_ID

  if (!appId) {
    return false
  }

  const input = args.input ?? {}

  validateSettingsInput(input)

  const appSettings = ((await apps.getAppSettings(
    appId
  )) ?? {}) as AppSettings

  try {
    appSettings.appKey = input.appKey ?? (appSettings.appKey ?? null)
    appSettings.appToken = input.appToken ?? (appSettings.appToken ?? null)
    appSettings.apikey = input.apikey ?? (appSettings.apikey ?? null)
    appSettings.pixelActive = input.pixelActive ?? (appSettings.pixelActive ?? null)
    appSettings.clientId = input.clientId ?? (appSettings.clientId ?? null)
    appSettings.domain = input.domain ?? (appSettings.domain ?? null)
    appSettings.listId = input.listId ?? (appSettings.listId ?? null)
    appSettings.connectedSites = input.connectedSites ?? (appSettings.connectedSites ?? null)
    appSettings.vtex = input.vtex ?? (appSettings.vtex ?? [])
    appSettings.egoi = input.egoi ?? (appSettings.egoi ?? [])

    // Values kept from storage were never validated by this resolver.
    sanitizePixelSettings(appSettings)

    await apps.saveAppSettings(appId, appSettings)

    return true

  } catch (error) {

    throw new Error(error)
  }

}
