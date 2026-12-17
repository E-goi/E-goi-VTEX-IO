jest.mock('@vtex/api', () => {
  class AuthenticationError extends Error {}
  class ForbiddenError extends Error {}
  class UserInputError extends Error {}

  return { AuthenticationError, ForbiddenError, UserInputError }
})

import { validateUser } from '../directives/checkAdminAccess'

const buildContext = (validateToken: jest.Mock, token = 'admin-token') =>
  (({
    vtex: {
      adminUserAuthToken: token,
      account: 'storeaccount',
      logger: { warn: jest.fn() },
    },
    clients: { identity: { validateToken } },
  } as unknown) as Context)

const validAdmin = {
  authStatus: 'Success',
  audience: 'admin',
  account: 'storeaccount',
}

describe('validateUser', () => {
  it('accepts an admin token of the same account', async () => {
    const validateToken = jest.fn().mockResolvedValue(validAdmin)

    await expect(validateUser(buildContext(validateToken))).resolves.toBeUndefined()
    expect(validateToken).toHaveBeenCalledWith('admin-token')
  })

  it('accepts the account name in a different case', async () => {
    const validateToken = jest
      .fn()
      .mockResolvedValue({ ...validAdmin, account: 'StoreAccount' })

    await expect(validateUser(buildContext(validateToken))).resolves.toBeUndefined()
  })

  it('rejects a request without token', async () => {
    const validateToken = jest.fn()

    await expect(validateUser(buildContext(validateToken, ''))).rejects.toThrow(
      'No Token Was Provided'
    )
    expect(validateToken).not.toHaveBeenCalled()
  })

  it.each<[string, unknown]>([
    ['a storefront token', { ...validAdmin, audience: 'webstore' }],
    ['a token of another account', { ...validAdmin, account: 'otheraccount' }],
    ['an invalid token', { authStatus: 'InvalidToken' }],
    ['a wrong-credentials answer', { authStatus: 'WrongCredentials' }],
    ['a token without account', { authStatus: 'Success', audience: 'admin' }],
    ['an empty answer', undefined],
  ])('rejects %s', async (_, answer) => {
    const validateToken = jest.fn().mockResolvedValue(answer)

    await expect(validateUser(buildContext(validateToken))).rejects.toThrow(
      'Unauthorized Access'
    )
  })

  it('rejects when VTEX ID answers with an error status', async () => {
    const validateToken = jest.fn().mockRejectedValue(new Error('401'))

    await expect(validateUser(buildContext(validateToken))).rejects.toThrow(
      'Unauthorized Access'
    )
  })
})
