import type { GraphQLField } from 'graphql'
import { defaultFieldResolver } from 'graphql'
import { SchemaDirectiveVisitor } from 'graphql-tools'
import { AuthenticationError, ForbiddenError } from '@vtex/api'

import type { ValidatedToken } from '../utils/Identity'

const validateUser = async (ctx: Context) => {
  const {
    vtex: { adminUserAuthToken, account, logger },
    clients: { identity },
  } = ctx

  if (!adminUserAuthToken) {
    throw new AuthenticationError('No Token Was Provided')
  }

  let token: ValidatedToken | undefined

  try {
    token = await identity.validateToken(adminUserAuthToken)
  } catch (error) {
    logger.warn({
      error,
      message: 'Platform-UnauthorizedAccess',
    })

    throw new ForbiddenError('Unauthorized Access')
  }

  // The endpoint returns 200 for invalid, expired, store-audience or
  // foreign-account tokens, so the body must be checked explicitly.
  const isValid =
    token?.authStatus === 'Success' &&
    token?.audience === 'admin' &&
    typeof token?.account === 'string' &&
    token.account.toLowerCase() === account.toLowerCase()

  if (!isValid) {
    logger.warn({
      message: 'Platform-UnauthorizedAccess',
      authStatus: token?.authStatus,
      audience: token?.audience,
      tokenAccount: token?.account,
      account,
    })

    throw new ForbiddenError('Unauthorized Access')
  }
}

export class CheckAdminAccess extends SchemaDirectiveVisitor {
  public visitFieldDefinition(field: GraphQLField<any, any>) {
    const { resolve = defaultFieldResolver } = field

    field.resolve = async (
      root: any,
      args: any,
      context: Context,
      info: any
    ) => {
      await validateUser(context)

      return resolve(root, args, context, info)
    }
  }
}
