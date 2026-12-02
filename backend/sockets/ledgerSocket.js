const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const fs = require('fs');
const path = require('path');

const PUBLIC_KEY = fs.readFileSync(path.join(__dirname, '../config/keys/public.pem'), 'utf8');

let ioInstance;

exports.initSocketServer = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', methods: ['GET', 'POST'] }
  });

  // Cryptographic Handshake Middleware
  ioInstance.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('WebSocket Auth Missing'));

      const decoded = jwt.verify(token, PUBLIC_KEY, { algorithms: ['RS256'] });
      socket.tenantId = decoded.tenantId;
      next();
    } catch (err) {
      next(new Error('Invalid RS256 WebSocket Signature'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const isolatedRoom = `tenant:${socket.tenantId}`;
    socket.join(isolatedRoom);

    socket.emit('gateway:connected', {
      status: 'ISOLATED_CHANNEL_ACTIVE',
      room: isolatedRoom,
      timestamp: new Date().toISOString()
    });

    socket.on('disconnect', () => {
      socket.leave(isolatedRoom);
    });
  });

  return ioInstance;
};

/**
 * Broadcasts JSON serialized ledger & analytics updates strictly to one tenant room
 */
exports.emitToTenant = (tenantId, eventName, jsonPayload) => {
  if (ioInstance) {
    ioInstance.to(`tenant:${tenantId}`).emit(eventName, jsonPayload);
  }
};
