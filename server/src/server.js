import http from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { AUTH_COOKIE_NAME } from './middleware/authMiddleware.js';
import { setSocketServer } from './services/notificationService.js';
import { syncExpiredDonations } from './services/expiryService.js';

function parseCookieHeader(header = '') {
  const cookies = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    if (key) cookies[key] = val;
  }
  return cookies;
}

async function bootstrap() {
  await connectDatabase(env.mongoUri);
  console.log(`Connected to MongoDB at ${env.mongoUri}`);

  const app = createApp();
  const server = http.createServer(app);

  const io = new SocketIOServer(server, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  io.use((socket, next) => {
    try {
      const parsed = parseCookieHeader(socket.handshake.headers.cookie || '');
      const token = parsed[AUTH_COOKIE_NAME];
      if (!token) {
        return next(new Error('Authentication required'));
      }
      const decoded = jwt.verify(token, env.jwtSecret);
      socket.userId = decoded.sub;
      return next();
    } catch {
      return next(new Error('Invalid session token'));
    }
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
    }
  });

  setSocketServer(io);

  const expiryTimer = setInterval(() => {
    syncExpiredDonations().catch((err) => {
      console.error('Expiry sync error:', err.message);
    });
  }, 60 * 1000);
  expiryTimer.unref();

  server.listen(env.port, () => {
    console.log(`FoodLoop API server running on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start FoodLoop server:', err);
  process.exit(1);
});
