import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
});

// Ephemeral in-memory registries (ZERO DATABASE persistence)
const onlineUsersMap = new Map(); // username -> { socketId, publicKey, joinedAt }
const socketToUserMap = new Map(); // socketId -> username
const userPublicKeyStore = new Map(); // username -> publicKeyJWK (Cached for offline key derivation)

// Zero-knowledge transient undelivered queues (In-memory, flushed on reconnect)
const undeliveredMessagesMap = new Map(); // username -> Array of { senderUsername, senderPublicKey, encryptedPayload, timestamp }
const undeliveredInvitesMap = new Map(); // username -> Array of { fromUsername, senderPublicKey, timestamp }

io.on('connection', (socket) => {
  console.log(`[Socket Connected] ID: ${socket.id}`);

  // Register username on socket startup
  socket.on('register_username', ({ username, publicKey }, callback) => {
    if (!username) {
      if (callback) callback({ success: false, error: 'Username is required' });
      return;
    }

    const cleanUsername = username.trim();
    
    // Cache public key for offline key agreement
    if (publicKey) {
      userPublicKeyStore.set(cleanUsername, publicKey);
    }
    
    // Disconnect any stale duplicate socket for this username
    const existingData = onlineUsersMap.get(cleanUsername);
    if (existingData && existingData.socketId !== socket.id) {
      console.log(`[Socket Clean] Disconnecting stale socket ${existingData.socketId} for user ${cleanUsername}`);
      const oldSocket = io.sockets.sockets.get(existingData.socketId);
      if (oldSocket) {
        oldSocket.disconnect(true);
      }
    }

    onlineUsersMap.set(cleanUsername, {
      socketId: socket.id,
      publicKey: publicKey || userPublicKeyStore.get(cleanUsername) || null,
      joinedAt: new Date().toISOString(),
    });
    socketToUserMap.set(socket.id, cleanUsername);

    console.log(`[User Registered] ${cleanUsername} -> Socket ${socket.id}`);

    // Broadcast online list update
    const onlineList = Array.from(onlineUsersMap.entries()).map(([uname, data]) => ({
      username: uname,
      joinedAt: data.joinedAt,
      hasPublicKey: !!data.publicKey,
    }));

    io.emit('online_users_update', onlineList);

    // Flush any pending undelivered invites queued while user was offline
    if (undeliveredInvitesMap.has(cleanUsername)) {
      const pendingInvites = undeliveredInvitesMap.get(cleanUsername);
      console.log(`[Flushing Invites] Delivering ${pendingInvites.length} queued invites to ${cleanUsername}`);
      pendingInvites.forEach((invite) => {
        socket.emit('incoming_invite', invite);
      });
      undeliveredInvitesMap.delete(cleanUsername);
    }

    // Flush any pending undelivered encrypted messages queued while user was offline
    if (undeliveredMessagesMap.has(cleanUsername)) {
      const pendingMsgs = undeliveredMessagesMap.get(cleanUsername);
      console.log(`[Flushing Messages] Delivering ${pendingMsgs.length} queued encrypted payloads to ${cleanUsername}`);
      pendingMsgs.forEach((msg) => {
        socket.emit('incoming_encrypted_message', msg);
      });
      undeliveredMessagesMap.delete(cleanUsername);
    }

    if (callback) {
      callback({
        success: true,
        onlineUsers: onlineList,
      });
    }
  });

  // Handle key broadcast / key update
  socket.on('update_public_key', ({ publicKey }) => {
    const username = socketToUserMap.get(socket.id);
    if (username) {
      userPublicKeyStore.set(username, publicKey);
      if (onlineUsersMap.has(username)) {
        const userObj = onlineUsersMap.get(username);
        userObj.publicKey = publicKey;
        onlineUsersMap.set(username, userObj);
      }
    }
  });

  // Get user public key (Returns online socket key OR cached key for offline messaging)
  socket.on('get_user_public_key', ({ username }, callback) => {
    const cleanUname = username ? username.trim() : '';
    const cachedKey = userPublicKeyStore.get(cleanUname);
    const onlineData = onlineUsersMap.get(cleanUname);
    const pubKey = (onlineData && onlineData.publicKey) ? onlineData.publicKey : cachedKey;

    if (pubKey) {
      callback({ success: true, publicKey: pubKey });
    } else {
      callback({ success: false, error: `Public key for "${cleanUname}" not found.` });
    }
  });

  // Send chat invite request (Delivers immediately or queues for offline user)
  socket.on('send_invite', ({ fromUsername, toUsername, senderPublicKey }, callback) => {
    if (toUsername === fromUsername) {
      if (callback) callback({ success: false, error: "You cannot send a chat invite to yourself." });
      return;
    }

    const targetUser = onlineUsersMap.get(toUsername);
    const invitePayload = {
      fromUsername,
      senderPublicKey,
      timestamp: new Date().toISOString(),
    };

    if (targetUser) {
      // Delivered immediately to connected recipient socket
      io.to(targetUser.socketId).emit('incoming_invite', invitePayload);
      console.log(`[Invite Delivered] From ${fromUsername} -> To ${toUsername}`);
      if (callback) callback({ success: true, status: 'Invite delivered to online recipient' });
    } else {
      // Queue invite for recipient when they come online
      if (!undeliveredInvitesMap.has(toUsername)) {
        undeliveredInvitesMap.set(toUsername, []);
      }
      const queue = undeliveredInvitesMap.get(toUsername);
      if (!queue.some(inv => inv.fromUsername === fromUsername)) {
        queue.push(invitePayload);
      }
      console.log(`[Invite Queued] ${fromUsername} -> ${toUsername} (Offline)`);
      if (callback) callback({ success: true, status: `Recipient "${toUsername}" is offline. Invite queued for delivery.` });
    }
  });

  // Respond to chat invite
  socket.on('respond_invite', ({ fromUsername, toUsername, accepted, responderPublicKey }) => {
    const originalSender = onlineUsersMap.get(toUsername);
    if (originalSender) {
      io.to(originalSender.socketId).emit('invite_response', {
        fromUsername, // The user responding (original recipient)
        toUsername,   // The original sender
        accepted,
        responderPublicKey,
        timestamp: new Date().toISOString(),
      });
      console.log(`[Invite Response] ${fromUsername} -> ${toUsername}: ${accepted ? 'ACCEPTED' : 'DECLINED'}`);
    }
  });

  // Relay E2EE message over socket (Delivers immediately if online, queues encrypted payload if offline)
  socket.on('relay_encrypted_message', ({ targetUsername, senderUsername, senderPublicKey, encryptedPayload }, callback) => {
    const recipient = onlineUsersMap.get(targetUsername);
    const messagePayload = {
      senderUsername,
      senderPublicKey,
      encryptedPayload,
      timestamp: new Date().toISOString(),
    };
    
    if (recipient) {
      // Immediate socket delivery to active recipient
      io.to(recipient.socketId).emit('incoming_encrypted_message', messagePayload);
      console.log(`[Message Relayed E2EE] ${senderUsername} -> ${targetUsername}`);
      if (callback) callback({ success: true, delivered: true, timestamp: messagePayload.timestamp });
    } else {
      // Queue encrypted payload in-memory for offline user
      if (!undeliveredMessagesMap.has(targetUsername)) {
        undeliveredMessagesMap.set(targetUsername, []);
      }
      const queue = undeliveredMessagesMap.get(targetUsername);
      queue.push(messagePayload);

      console.log(`[Message Queued E2EE] ${senderUsername} -> ${targetUsername} (Offline Queue Size: ${queue.length})`);
      if (callback) callback({ success: true, delivered: false, queued: true, timestamp: messagePayload.timestamp });
    }
  });

  // Disconnect handler
  socket.on('disconnect', () => {
    const username = socketToUserMap.get(socket.id);
    if (username) {
      onlineUsersMap.delete(username);
      socketToUserMap.delete(socket.id);
      console.log(`[User Disconnected] ${username}`);

      // Broadcast updated online list
      const onlineList = Array.from(onlineUsersMap.entries()).map(([uname, data]) => ({
        username: uname,
        joinedAt: data.joinedAt,
      }));
      io.emit('online_users_update', onlineList);
    }
  });
});

// Serve static build files in production
if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

const PORT = process.env.PORT || 3001;
httpServer.listen(PORT, () => {
  console.log(`🔒 Will Be E2EE Zero-Knowledge Signaling Server running on http://localhost:${PORT}`);
});
