import { type AuthContext, type Client, Room } from '@colyseus/core'
import type { User } from '../auth.ts'
import { connect, disconnect } from '../hub.ts'
import { joinUser } from './auth.ts'

/** Each open app has one place here. The server uses it for news about chats and friends. */
export class InboxRoom extends Room {
  maxMessagesPerSecond = 2
  messages = {}

  static onAuth = (token: string, _options: unknown, context: AuthContext) => joinUser(token, context)

  onJoin(client: Client, _options: unknown, user: User) {
    client.userData = { id: user.id }
    connect(user.id, client, true)
  }
  onLeave(client: Client) {
    disconnect(client.userData.id, client)
  }
}
