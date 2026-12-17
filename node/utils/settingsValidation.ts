import { UserInputError } from '@vtex/api'

import { AppSettings } from '../typings/appSettings'

// Values below end up in the storefront pixel (pixel/head.html) or in calls to
// VTEX/E-goi, so only strict formats are accepted. An empty string is allowed
// for the string fields because the admin resets them that way.
export const HOSTNAME_REGEX = /^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/i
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

const isNonNegativeInt = (value: unknown) =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0

const assertNonNegativeInt = (name: string, value: unknown) => {
  if (!isNil(value) && !isNonNegativeInt(value)) {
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

const assertBoolean = (name: string, value: unknown) => {
  if (!isNil(value) && typeof value !== 'boolean') {
    throw new UserInputError(`Invalid ${name}`)
  }
}

export const validateSettingsInput = (input: Partial<AppSettings>) => {
  assertString('appKey', input.appKey, APP_KEY_REGEX)
  assertString('appToken', input.appToken, APP_TOKEN_REGEX)
  assertString('apikey', input.apikey, APIKEY_REGEX)
  assertString('domain', input.domain, HOSTNAME_REGEX)
  assertNonNegativeInt('clientId', input.clientId)
  assertNonNegativeInt('listId', input.listId)
  assertStringList('vtex', input.vtex)
  assertStringList('egoi', input.egoi)
  assertBoolean('pixelActive', input.pixelActive)
  assertBoolean('connectedSites', input.connectedSites)
}

/**
 * Clears stored values rendered by the storefront pixel that do not match the
 * expected format. Covers values saved before validation existed or written
 * directly through the VTEX Apps API, so a partial update never keeps them.
 */
export const sanitizePixelSettings = (settings: AppSettings): AppSettings => {
  const { domain, clientId, listId } = settings

  if (!isNil(domain) && domain !== '' && (typeof domain !== 'string' || !HOSTNAME_REGEX.test(domain))) {
    settings.domain = null as unknown as string
  }

  if (!isNil(clientId) && !isNonNegativeInt(clientId)) {
    settings.clientId = null as unknown as number
  }

  if (!isNil(listId) && !isNonNegativeInt(listId)) {
    settings.listId = null as unknown as number
  }

  return settings
}
