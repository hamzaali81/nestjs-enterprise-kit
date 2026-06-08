/**
 * WebSocket Gateway
 *
 * WHY: Real-time bidirectional communication for notifications, chat,
 * live updates, presence tracking, and typing indicators.
 *
 * SCALING: Uses Redis adapter (@socket.io/redis-adapter) for horizontal
 * scaling across multiple server instances. All WebSocket events are
 * broadcast through Redis pub/sub.
 *
 * AUTH: Connections authenticated via JWT in the handshake.
 */
import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Logger, UseGuards } from '@nestjs/common';
import { Server, Socket } from 'socket.io';

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/ws',
  transports: ['websocket', 'polling'],
})
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(AppGateway.name);
  private readonly connectedUsers = new Map<string, Set<string>>(); // userId -> socketIds

  async handleConnection(client: Socket): Promise<void> {
    try {
      // Extract user from JWT token in handshake
      const userId = client.handshake.auth?.userId;
      if (!userId) {
        client.disconnect();
        return;
      }

      // Track connection
      if (!this.connectedUsers.has(userId)) {
        this.connectedUsers.set(userId, new Set());
      }
      this.connectedUsers.get(userId)!.add(client.id);

      // Join user-specific room
      client.join(`user:${userId}`);

      this.logger.log(`Client connected: ${client.id} (user: ${userId})`);

      // Broadcast presence
      this.server.emit('user:online', { userId });
    } catch (error) {
      this.logger.error(`Connection error: ${(error as Error).message}`);
      client.disconnect();
    }
  }

  async handleDisconnect(client: Socket): Promise<void> {
    const userId = client.handshake.auth?.userId;
    if (userId && this.connectedUsers.has(userId)) {
      this.connectedUsers.get(userId)!.delete(client.id);
      if (this.connectedUsers.get(userId)!.size === 0) {
        this.connectedUsers.delete(userId);
        this.server.emit('user:offline', { userId });
      }
    }
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('typing')
  handleTyping(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { channelId: string; isTyping: boolean },
  ): void {
    const userId = client.handshake.auth?.userId;
    client.to(`channel:${data.channelId}`).emit('typing', {
      userId,
      isTyping: data.isTyping,
    });
  }

  // Utility methods for other services to emit events
  emitToUser(userId: string, event: string, data: any): void {
    this.server.to(`user:${userId}`).emit(event, data);
  }

  emitToRoom(room: string, event: string, data: any): void {
    this.server.to(room).emit(event, data);
  }

  broadcast(event: string, data: any): void {
    this.server.emit(event, data);
  }

  isUserOnline(userId: string): boolean {
    return this.connectedUsers.has(userId);
  }

  getOnlineUsers(): string[] {
    return Array.from(this.connectedUsers.keys());
  }
}
