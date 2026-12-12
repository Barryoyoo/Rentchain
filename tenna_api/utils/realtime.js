const { Server } = require('socket.io');

class RealtimeService {
  constructor() {
    this.io = null;
  }

  init(httpServer) {
    this.io = new Server(httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST']
      },
      pingTimeout: 30000,
      pingInterval: 25000
    });

    this.io.on('connection', (socket) => {
      // Room subscription for property or tenant updates
      socket.on('subscribe:property', (propertyId) => {
        socket.join(`prop_${propertyId}`);
      });

      socket.on('subscribe:tenant', (tenantId) => {
        socket.join(`tenant_${tenantId}`);
      });

      socket.on('disconnect', () => {});
    });

    console.log('[Realtime] Socket.io WebSocket Engine Initialized');
  }

  emitPaymentReceived(tenantId, transactionData) {
    if (!this.io) return;
    this.io.to(`tenant_${tenantId}`).emit('payment:confirmed', transactionData);
    this.io.emit('stats:transaction', transactionData);
  }

  emitMaintenanceUpdate(propertyId, ticketData) {
    if (!this.io) return;
    this.io.to(`prop_${propertyId}`).emit('maintenance:updated', ticketData);
  }

  emitGatePassScanned(passId, data) {
    if (!this.io) return;
    this.io.emit(`gatepass:${passId}:scanned`, data);
  }
}

const realtime = new RealtimeService();

module.exports = {
  realtime
};
