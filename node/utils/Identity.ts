import type { InstanceOptions, IOContext } from '@vtex/api'
import { JanusClient } from '@vtex/api'

export interface ValidatedToken {
  authStatus?: string
  id?: string
  user?: string
  account?: string
  audience?: string
  tokenType?: string
}

export default class Identity extends JanusClient {
  constructor(ctx: IOContext, options?: InstanceOptions) {
    super(ctx, {
      ...options,
      headers: {
        ...options?.headers,
      },
    })
  }

  /**
   * VTEX ID answers 200 OK even for invalid tokens: the real outcome is in the
   * response body (authStatus, audience, account). Callers must check it.
   */
  public async validateToken(token: string): Promise<ValidatedToken> {
    return this.http.post<ValidatedToken>(
      '/api/vtexid/credential/validate',
      { token },
      { params: { an: this.context.account } }
    )
  }
}
