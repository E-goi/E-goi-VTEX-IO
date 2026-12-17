import type { ServiceContext } from '@vtex/api'
import { UserInputError } from '@vtex/api'

import type { Clients } from '../clients'
import type { AppSettings } from '../typings/appSettings'

// Values below end up in the storefront pixel (pixel/head.html) or in calls to
// VTEX/E-goi, so only strict formats are accepted. An empty string is allowed
// for the string fields because the admin resets them that way.
const HOSTNAME_REGEX = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i
const APIKEY_REGEX = /^[A-Za-z0-9]{40}$/
const APP_KEY_REGEX = /^[A-Za-z0-9-]{1,200}$/
const APP_TOKEN_REGEX = /^[A-Za-z0-9]{1,300}$/
const FIELD_NAME_REGEX = /^[A-Za-z0-9_.\-]{1,100}$/

const isNil = (value: unknown) => value === undefined || value === null

const assertString = (name: string, value: unknown, regex: RegExp) => {
  if (isNil(value) || value === '') {
    return
  }

  if (typeof value !== 'string' || !regex.test(value)) {
    throw new UserInputError(`Invalid ${name}`)
  }
}

const assertNonNegativeInt = (name: string, value: unknown) => {
  if (isNil(value)) {
    return
  }

  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new UserInputError(`Invalid ${name}`)
  }
}

const assertStringList = (name: string, value: unknown) => {
  if (isNil(value)) {
    return
  }

  if (
    !Array.isArray(value) ||
    value.some(
      (item) =>
        !isNil(item) && (typeof item !== 'string' || !FIELD_NAME_REGEX.test(item))
    )
  ) {
    throw new UserInputError(`Invalid ${name}`)
  }
}

const validateInput = (input: Partial<AppSettings>) => {
  assertString('appKey', input.appKey, APP_KEY_REGEX)
  assertString('appToken', input.appToken, APP_TOKEN_REGEX)
  assertString('apikey', input.apikey, APIKEY_REGEX)
  assertString('domain', input.domain, HOSTNAME_REGEX)
  assertNonNegativeInt('clientId', input.clientId)
  assertNonNegativeInt('listId', input.listId)
  assertStringList('vtex', input.vtex)
  assertStringList('egoi', input.egoi)

  if (!isNil(input.pixelActive) && typeof input.pixelActive !== 'boolean') {
    throw new UserInputError('Invalid pixelActive')
  }

  if (!isNil(input.connectedSites) && typeof input.connectedSites !== 'boolean') {
    throw new UserInputError('Invalid connectedSites')
  }
}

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

  validateInput(input)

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

    await apps.saveAppSettings(appId, appSettings)

    return true

  } catch (error) {

    throw new Error(error)
  }

}
