jest.mock('@vtex/api', () => {
  class AuthenticationError extends Error {}
  class ForbiddenError extends Error {}
  class UserInputError extends Error {}

  return { AuthenticationError, ForbiddenError, UserInputError }
})

import { AppSettings } from '../typings/appSettings'
import {
  sanitizePixelSettings,
  validateSettingsInput,
} from '../utils/settingsValidation'

const FAKE_APIKEY = 'a'.repeat(40)

describe('validateSettingsInput', () => {
  it('accepts valid settings', () => {
    expect(() =>
      validateSettingsInput({
        apikey: FAKE_APIKEY,
        appKey: 'vtexappkey-storeaccount-FAKE',
        appToken: 'FAKETOKEN'.repeat(5),
        domain: 'www.loja.com.br',
        clientId: 1234,
        listId: 5,
        pixelActive: true,
        connectedSites: false,
        vtex: ['email', 'firstName'],
        egoi: ['extra_1'],
      })
    ).not.toThrow()
  })

  it('accepts empty strings used to reset the integration', () => {
    expect(() =>
      validateSettingsInput({ apikey: '', appKey: '', appToken: '', domain: '' })
    ).not.toThrow()
  })

  it.each<[string, unknown]>([
    ['domain', { domain: 'x";alert(1);//' }],
    ['domain', { domain: 'a</script><script>alert(1)</script>' }],
    ['domain', { domain: 'localhost' }],
    ['apikey', { apikey: 'abc' }],
    ['appKey', { appKey: 'key"><img>' }],
    ['appToken', { appToken: 'ABC"DEF' }],
    ['clientId', { clientId: -5 }],
    ['listId', { listId: 1.5 }],
    ['vtex', { vtex: ['<img src=x>'] }],
    ['pixelActive', { pixelActive: ('true' as unknown) as boolean }],
  ])('rejects an invalid %s', (field, input) => {
    expect(() => validateSettingsInput(input as Partial<AppSettings>)).toThrow(
      `Invalid ${field}`
    )
  })
})

describe('sanitizePixelSettings', () => {
  it('clears stored pixel values with an invalid format', () => {
    const settings = sanitizePixelSettings(({
      domain: 'x";alert(1);//',
      clientId: '1"+alert(1)+"',
      listId: -1,
      apikey: 'kept',
    } as unknown) as AppSettings)

    expect(settings.domain).toBeNull()
    expect(settings.clientId).toBeNull()
    expect(settings.listId).toBeNull()
    expect(settings.apikey).toBe('kept')
  })

  it('keeps valid stored values', () => {
    const settings = sanitizePixelSettings(({
      domain: 'vtex.lojadeteste.com',
      clientId: 1234,
      listId: 5,
    } as unknown) as AppSettings)

    expect(settings).toEqual({
      domain: 'vtex.lojadeteste.com',
      clientId: 1234,
      listId: 5,
    })
  })
})
