import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import Onboarding from './components/Onboarding';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import AddUserModal from './components/AddUserModal';
import SecurityModal from './components/SecurityModal';
import {
  generateECDHKeyPair,
  exportPublicKey,
  exportPrivateKey,
  importPublicKey,
  importPrivateKey,
  deriveSharedKey,
  encryptPayload,
  decryptPayload,
  generateSafetyFingerprint,
} from './crypto/e2ee';
import {
  getSavedUsername,
  setSavedUsername,
  getSavedKeyPairJWK,
  saveKeyPairJWK,
  getContactsIDB,
  saveContactIDB,
  updateContactAttributeIDB,
  getChatMessagesIDB,
  saveChatMessageIDB,
  clearChatHistoryIDB,
  clearAllLocalDataIDB,
} from './utils/idbStorage';
import { playMessageReceivedSound, playMessageSentSound, playInviteSound } from './utils/audio';

export default function App() {
  const [username, setUsername] = useState('');
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [activeContact, setActiveContact] = useState('');
  const [messages, setMessages] = useState([]);
  const [pendingInvites, setPendingInvites] = useState([]);
  const [isAddUserModalOpen, setIsAddUserModalOpen] = useState(false);
  const [securityModalData, setSecurityModalData] = useState(null);

  // In-memory cryptography & state refs
  const myKeyPairRef = useRef(null);
  const myPubKeyJWKRef = useRef(null);
  const sharedKeysMapRef = useRef(new Map()); // contactUsername -> CryptoKey
  const activeContactRef = useRef('');
  const socketRef = useRef(null);

  // Keep activeContactRef synced with activeContact state
  useEffect(() => {
    activeContactRef.current = activeContact;
  }, [activeContact]);

  // Load saved session identity on startup from IndexedDB
  useEffect(() => {
    (async () => {
      const savedName = await getSavedUsername();
      if (savedName) {
        handleStartSession(savedName);
      }
    })();
  }, []);

  // Update message feed when active contact changes
  useEffect(() => {
    (async () => {
      if (username && activeContact) {
        const msgs = await getChatMessagesIDB(username, activeContact);
        setMessages(msgs);

        // Reset unread count for active contact
        const currentContacts = await getContactsIDB(username);
        const target = currentContacts.find((c) => c.username === activeContact);
        if (target && target.unreadCount > 0) {
          await updateContactAttributeIDB(username, activeContact, { unreadCount: 0 });
          const refreshed = await getContactsIDB(username);
          setContacts(refreshed);
        }
      } else {
        setMessages([]);
      }
    })();
  }, [username, activeContact]);

  // Session Initialization & Key Exchange
  const handleStartSession = async (userIdentity, initialTargetUser = '') => {
    try {
      await setSavedUsername(userIdentity);
      setUsername(userIdentity);

      // 1. Get or generate ECDH P-256 Key pair for identity
      let keyPair;
      let pubKeyJWK;
      const savedKeys = await getSavedKeyPairJWK(userIdentity);

      if (savedKeys && savedKeys.publicKeyJWK && savedKeys.privateKeyJWK) {
        const pub = await importPublicKey(savedKeys.publicKeyJWK);
        const priv = await importPrivateKey(savedKeys.privateKeyJWK);
        keyPair = { publicKey: pub, privateKey: priv };
        pubKeyJWK = savedKeys.publicKeyJWK;
      } else {
        keyPair = await generateECDHKeyPair();
        pubKeyJWK = await exportPublicKey(keyPair.publicKey);
        const privKeyJWK = await exportPrivateKey(keyPair.privateKey);
        await saveKeyPairJWK(userIdentity, { publicKeyJWK: pubKeyJWK, privateKeyJWK: privKeyJWK });
      }

      myKeyPairRef.current = keyPair;
      myPubKeyJWKRef.current = pubKeyJWK;

      // 2. Disconnect existing socket if any before connecting new one
      if (socketRef.current) {
        socketRef.current.disconnect();
      }

      const socketUrl = window.location.hostname === 'localhost' ? 'http://localhost:3001' : '/';
      const newSocket = io(socketUrl, { autoConnect: true });
      socketRef.current = newSocket;

      newSocket.on('connect', () => {
        console.log('🔒 Socket connected to E2EE signaling server');
        newSocket.emit('register_username', { username: userIdentity, publicKey: pubKeyJWK }, async (res) => {
          if (res?.success) {
            const loadedContacts = await getContactsIDB(userIdentity);
            setContacts(loadedContacts);

            if (initialTargetUser && initialTargetUser !== userIdentity) {
              handleSendInvite(initialTargetUser, newSocket, userIdentity, pubKeyJWK);
            }
          }
        });
      });

      newSocket.on('online_users_update', (list) => {
        setOnlineUsers(list);
      });

      // Handle incoming direct chat invite
      newSocket.on('incoming_invite', ({ fromUsername, senderPublicKey, timestamp }) => {
        playInviteSound();
        setPendingInvites((prev) => {
          if (prev.some((i) => i.fromUsername === fromUsername)) return prev;
          return [...prev, { fromUsername, senderPublicKey, timestamp }];
        });
      });

      // Handle response to chat invite
      newSocket.on('invite_response', async ({ fromUsername, accepted, responderPublicKey }) => {
        if (accepted && responderPublicKey) {
          try {
            const peerPubKey = await importPublicKey(responderPublicKey);
            const sharedKey = await deriveSharedKey(keyPair.privateKey, peerPubKey);

            sharedKeysMapRef.current.set(fromUsername, sharedKey);

            await saveContactIDB(userIdentity, {
              username: fromUsername,
              publicKeyJWK: responderPublicKey,
              status: 'connected',
            });

            const refreshed = await getContactsIDB(userIdentity);
            setContacts(refreshed);
            setActiveContact(fromUsername);
          } catch (err) {
            console.error('Error deriving key on invite response:', err);
          }
        }
      });

      // Handle incoming encrypted message payload
      newSocket.on('incoming_encrypted_message', async ({ senderUsername, senderPublicKey, encryptedPayload, timestamp }) => {
        try {
          // Derive shared key on the fly if not present in memory map
          let sharedKey = sharedKeysMapRef.current.get(senderUsername);
          if (!sharedKey && senderPublicKey) {
            const peerPubKey = await importPublicKey(senderPublicKey);
            sharedKey = await deriveSharedKey(keyPair.privateKey, peerPubKey);
            sharedKeysMapRef.current.set(senderUsername, sharedKey);

            await saveContactIDB(userIdentity, {
              username: senderUsername,
              publicKeyJWK: senderPublicKey,
              status: 'connected',
            });
          }

          if (!sharedKey) {
            console.warn(`Received message from ${senderUsername} without shared key`);
            return;
          }

          // Client-side AES-GCM Decryption
          const decryptedJson = await decryptPayload(sharedKey, encryptedPayload.ciphertext, encryptedPayload.iv);
          const { text, attachment } = JSON.parse(decryptedJson);

          const msgObj = {
            id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
            sender: senderUsername,
            text,
            attachment,
            timestamp: timestamp || new Date().toISOString(),
            wirePayload: encryptedPayload,
          };

          await saveChatMessageIDB(userIdentity, senderUsername, msgObj);
          playMessageReceivedSound();

          const currentActive = activeContactRef.current;
          if (currentActive === senderUsername) {
            setMessages((prev) => {
              if (prev.some((m) => m.id === msgObj.id)) return prev;
              return [...prev, msgObj];
            });
          } else {
            const currentContacts = await getContactsIDB(userIdentity);
            const targetContact = currentContacts.find((c) => c.username === senderUsername);
            const currentUnread = targetContact ? targetContact.unreadCount || 0 : 0;

            await updateContactAttributeIDB(userIdentity, senderUsername, {
              unreadCount: currentUnread + 1,
            });
            const refreshed = await getContactsIDB(userIdentity);
            setContacts(refreshed);
          }
        } catch (err) {
          console.error('Error decrypting incoming message:', err);
        }
      });

      setSocket(newSocket);
    } catch (err) {
      console.error('Error initializing session:', err);
      alert('Initialization error: ' + err.message);
    }
  };

  // Helper to send invite to another user over socket (with Mutual Auto-Connect)
  const handleSendInvite = async (targetUser, activeSocket = socketRef.current || socket, myName = username, myPubJWK = myPubKeyJWKRef.current) => {
    const cleanTarget = targetUser ? targetUser.trim() : '';
    if (!cleanTarget) return;

    // Mutual Auto-Connect: Check if recipient already sent an invite to me!
    const pendingMatch = pendingInvites.find((i) => i.fromUsername.toLowerCase() === cleanTarget.toLowerCase());
    if (pendingMatch) {
      console.log(`[Mutual Auto-Connect Match] Auto-accepting invite from ${cleanTarget}`);
      await handleAcceptInvite(pendingMatch);
      return { success: true, autoConnected: true };
    }

    return new Promise((resolve, reject) => {
      const sock = activeSocket || socketRef.current || socket;
      if (!sock) {
        reject(new Error('Socket disconnected'));
        return;
      }

      sock.emit('send_invite', { fromUsername: myName, toUsername: cleanTarget, senderPublicKey: myPubJWK }, async (res) => {
        if (res?.success) {
          const existingContacts = await getContactsIDB(myName);
          const existing = existingContacts.find((c) => c.username === cleanTarget);
          const initialStatus = (existing && existing.status === 'connected') ? 'connected' : 'pending';

          await saveContactIDB(myName, {
            username: cleanTarget,
            status: initialStatus,
          });
          const refreshed = await getContactsIDB(myName);
          setContacts(refreshed);
          setActiveContact(cleanTarget);
          resolve(res);
        } else {
          reject(new Error(res?.error || 'Failed to deliver invite'));
        }
      });
    });
  };

  // Accept incoming invite
  const handleAcceptInvite = async (invite) => {
    try {
      const senderPubKey = await importPublicKey(invite.senderPublicKey);
      const sharedKey = await deriveSharedKey(myKeyPairRef.current.privateKey, senderPubKey);

      sharedKeysMapRef.current.set(invite.fromUsername, sharedKey);

      await saveContactIDB(username, {
        username: invite.fromUsername,
        publicKeyJWK: invite.senderPublicKey,
        status: 'connected',
      });

      const activeSock = socketRef.current || socket;
      if (activeSock) {
        activeSock.emit('respond_invite', {
          fromUsername: username,
          toUsername: invite.fromUsername,
          accepted: true,
          responderPublicKey: myPubKeyJWKRef.current,
        });
      }

      setPendingInvites((prev) => prev.filter((i) => i.fromUsername !== invite.fromUsername));
      const refreshed = await getContactsIDB(username);
      setContacts(refreshed);
      setActiveContact(invite.fromUsername);
    } catch (err) {
      console.error('Error accepting invite:', err);
      alert('Failed to accept chat invite: ' + err.message);
    }
  };

  // Decline incoming invite
  const handleDeclineInvite = (invite) => {
    const activeSock = socketRef.current || socket;
    if (activeSock) {
      activeSock.emit('respond_invite', {
        fromUsername: username,
        toUsername: invite.fromUsername,
        accepted: false,
      });
    }
    setPendingInvites((prev) => prev.filter((i) => i.fromUsername !== invite.fromUsername));
  };

  // Send Encrypted Message
  const handleSendMessage = async (text, attachment) => {
    const currentTarget = activeContactRef.current || activeContact;
    const activeSock = socketRef.current || socket;
    if (!currentTarget || !activeSock) return;

    try {
      // 1. Get or derive shared AES-GCM key for active contact
      let sharedKey = sharedKeysMapRef.current.get(currentTarget);
      if (!sharedKey) {
        const userContacts = await getContactsIDB(username);
        const contactObj = userContacts.find((c) => c.username === currentTarget);
        if (contactObj && contactObj.publicKeyJWK) {
          const peerPubKey = await importPublicKey(contactObj.publicKeyJWK);
          sharedKey = await deriveSharedKey(myKeyPairRef.current.privateKey, peerPubKey);
          sharedKeysMapRef.current.set(currentTarget, sharedKey);
        } else {
          // Fetch public key from server key cache (works for both online & offline peers)
          const keyRes = await new Promise((res) => {
            activeSock.emit('get_user_public_key', { username: currentTarget }, res);
          });
          if (keyRes && keyRes.success && keyRes.publicKey) {
            const peerPubKey = await importPublicKey(keyRes.publicKey);
            sharedKey = await deriveSharedKey(myKeyPairRef.current.privateKey, peerPubKey);
            sharedKeysMapRef.current.set(currentTarget, sharedKey);
            await saveContactIDB(username, { username: currentTarget, publicKeyJWK: keyRes.publicKey });
          }
        }
      }

      if (!sharedKey) {
        alert(`Cannot encrypt message: Shared key for "${currentTarget}" is not available yet. Please ensure invite is sent.`);
        return;
      }

      // 2. Client-side payload serialization & AES-GCM encryption
      const payloadString = JSON.stringify({ text, attachment });
      const encryptedPayload = await encryptPayload(sharedKey, payloadString);

      // 3. Relay payload over socket (Server delivers immediately or queues for offline peer)
      activeSock.emit('relay_encrypted_message', {
        targetUsername: currentTarget,
        senderUsername: username,
        senderPublicKey: myPubKeyJWKRef.current,
        encryptedPayload,
      }, (res) => {
        if (!res || !res.success) {
          console.warn('Recipient delivery notice:', res?.error);
        }
      });

      // 4. Save decrypted message into IndexedDB
      const msgObj = {
        id: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
        sender: username,
        text,
        attachment,
        timestamp: new Date().toISOString(),
        wirePayload: encryptedPayload,
      };

      await saveChatMessageIDB(username, currentTarget, msgObj);
      playMessageSentSound();

      setMessages((prev) => [...prev, msgObj]);
      const refreshed = await getContactsIDB(username);
      setContacts(refreshed);
    } catch (err) {
      console.error('Send message encryption error:', err);
      alert('Failed to encrypt message: ' + err.message);
    }
  };

  // Open Security / Safety Fingerprint Modal
  const handleOpenSecurityModal = async () => {
    if (!activeContact) return;
    const currentContacts = await getContactsIDB(username);
    const contactObj = currentContacts.find((c) => c.username === activeContact);
    if (!contactObj || !contactObj.publicKeyJWK) {
      alert('Key fingerprint not available until peer accepts invite.');
      return;
    }

    try {
      const fingerprint = await generateSafetyFingerprint(myPubKeyJWKRef.current, contactObj.publicKeyJWK);
      setSecurityModalData(fingerprint);
    } catch (err) {
      console.error('Fingerprint error:', err);
    }
  };

  // Clear Chat History for current contact
  const handleClearHistory = async () => {
    if (!activeContact) return;
    if (window.confirm(`Are you sure you want to clear history for "${activeContact}"?`)) {
      await clearChatHistoryIDB(username, activeContact);
      setMessages([]);
      const refreshed = await getContactsIDB(username);
      setContacts(refreshed);
    }
  };

  // Reset Session / Logout
  const handleLogout = async () => {
    if (window.confirm('Reset local session identity?')) {
      if (socketRef.current) socketRef.current.disconnect();
      await clearAllLocalDataIDB();
      setUsername('');
      setActiveContact('');
      setContacts([]);
      setMessages([]);
    }
  };

  // Clear all IndexedDB and local storage cache
  const handleClearAllCache = async () => {
    if (window.confirm('Clear all local IndexedDB database chat storage and contacts?')) {
      await clearAllLocalDataIDB();
      setContacts([]);
      setMessages([]);
    }
  };

  // Render Onboarding Screen if not registered
  if (!username) {
    return <Onboarding onStartSession={handleStartSession} />;
  }

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      
      {/* Left Panel */}
      <Sidebar
        myUsername={username}
        contacts={contacts}
        activeContact={activeContact}
        onSelectContact={(name) => setActiveContact(name)}
        onOpenAddUserModal={() => setIsAddUserModalOpen(true)}
        pendingInvites={pendingInvites}
        onAcceptInvite={handleAcceptInvite}
        onDeclineInvite={handleDeclineInvite}
        onlineUsersList={onlineUsers}
        onLogout={handleLogout}
        onClearAllCache={handleClearAllCache}
      />

      {/* Main Chat Workspace */}
      <ChatArea
        myUsername={username}
        contactUsername={activeContact}
        messages={messages}
        onSendMessage={handleSendMessage}
        onClearHistory={handleClearHistory}
        onOpenSecurityModal={handleOpenSecurityModal}
        isContactOnline={onlineUsers.some((u) => u.username === activeContact)}
      />

      {/* Add User Modal */}
      <AddUserModal
        isOpen={isAddUserModalOpen}
        onClose={() => setIsAddUserModalOpen(false)}
        onSendInvite={(target) => handleSendInvite(target)}
        myUsername={username}
        onlineUsersList={onlineUsers}
      />

      {/* Security Verification Fingerprint Modal */}
      <SecurityModal
        isOpen={!!securityModalData}
        onClose={() => setSecurityModalData(null)}
        fingerprint={securityModalData}
        contactUsername={activeContact}
      />
    </div>
  );
}
