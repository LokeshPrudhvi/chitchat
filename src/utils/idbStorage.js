/**
 * Will Be IndexedDB Storage Engine
 * High-performance, high-capacity, asynchronous client-side database
 */

const DB_NAME = 'WillBeE2EEDB';
const DB_VERSION = 1;

let dbPromise = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;

        // 1. Identities store (Stores keypairs per identity username)
        if (!db.objectStoreNames.contains('identities')) {
          db.createObjectStore('identities', { keyPath: 'username' });
        }

        // 2. Contacts store (Stores peer contact cards)
        if (!db.objectStoreNames.contains('contacts')) {
          const contactStore = db.createObjectStore('contacts', { keyPath: 'id' });
          contactStore.createIndex('myUsername', 'myUsername', { unique: false });
        }

        // 3. Messages store (Stores decrypted chat message history)
        if (!db.objectStoreNames.contains('messages')) {
          const messageStore = db.createObjectStore('messages', { keyPath: 'id' });
          messageStore.createIndex('chatKey', 'chatKey', { unique: false });
        }
      };

      request.onsuccess = (event) => {
        resolve(event.target.result);
      };

      request.onerror = (event) => {
        console.error('IndexedDB open error:', event.target.error);
        reject(event.target.error);
      };
    });
  }
  return dbPromise;
}

/**
 * Save Active Identity Username
 */
export async function setSavedUsername(username) {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('identities', 'readwrite');
    const store = tx.objectStore('identities');
    store.put({ username, lastActive: new Date().toISOString() });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Get Saved Active Identity Username
 */
export async function getSavedUsername() {
  const db = await getDB();
  return new Promise((resolve) => {
    const tx = db.transaction('identities', 'readonly');
    const store = tx.objectStore('identities');
    const req = store.getAll();
    req.onsuccess = () => {
      const items = req.result || [];
      if (items.length === 0) return resolve('');
      // Sort by last active timestamp
      items.sort((a, b) => new Date(b.lastActive || 0) - new Date(a.lastActive || 0));
      resolve(items[0].username || '');
    };
    req.onerror = () => resolve('');
  });
}

/**
 * Save KeyPair for Identity
 */
export async function saveKeyPairJWK(username, keyPairJWK) {
  if (!username) return;
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('identities', 'readwrite');
    const store = tx.objectStore('identities');
    store.put({ username, keypair: keyPairJWK, lastActive: new Date().toISOString() });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Get KeyPair for Identity
 */
export async function getSavedKeyPairJWK(username) {
  if (!username) return null;
  const db = await getDB();
  return new Promise((resolve) => {
    const tx = db.transaction('identities', 'readonly');
    const store = tx.objectStore('identities');
    const req = store.get(username);
    req.onsuccess = () => {
      resolve(req.result ? req.result.keypair : null);
    };
    req.onerror = () => resolve(null);
  });
}

/**
 * Get Contacts for User
 */
export async function getContactsIDB(myUsername) {
  if (!myUsername) return [];
  const db = await getDB();
  return new Promise((resolve) => {
    const tx = db.transaction('contacts', 'readonly');
    const store = tx.objectStore('contacts');
    const index = store.index('myUsername');
    const req = index.getAll(myUsername);
    req.onsuccess = () => {
      resolve(req.result || []);
    };
    req.onerror = () => resolve([]);
  });
}

/**
 * Save / Update Contact Card
 */
export async function saveContactIDB(myUsername, contactData) {
  if (!myUsername || !contactData.username) return;
  const db = await getDB();
  const contactId = `${myUsername}_${contactData.username}`;

  return new Promise((resolve, reject) => {
    const tx = db.transaction('contacts', 'readwrite');
    const store = tx.objectStore('contacts');
    const getReq = store.get(contactId);

    getReq.onsuccess = () => {
      const existing = getReq.result || {};
      const updated = {
        id: contactId,
        myUsername,
        username: contactData.username,
        publicKeyJWK: contactData.publicKeyJWK !== undefined ? contactData.publicKeyJWK : (existing.publicKeyJWK || null),
        addedAt: existing.addedAt || new Date().toISOString(),
        lastMessage: contactData.lastMessage !== undefined ? contactData.lastMessage : (existing.lastMessage || ''),
        lastMessageTime: contactData.lastMessageTime !== undefined ? contactData.lastMessageTime : (existing.lastMessageTime || null),
        unreadCount: contactData.unreadCount !== undefined ? contactData.unreadCount : (existing.unreadCount || 0),
        status: contactData.status !== undefined ? contactData.status : (existing.status || 'connected'),
      };
      store.put(updated);
    };

    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Update Specific Contact Attribute (e.g. unread count or status)
 */
export async function updateContactAttributeIDB(myUsername, contactUsername, updateObj) {
  if (!myUsername || !contactUsername) return;
  return saveContactIDB(myUsername, { username: contactUsername, ...updateObj });
}

/**
 * Get Decrypted Messages for Chat Pair
 */
export async function getChatMessagesIDB(myUsername, contactUsername) {
  if (!myUsername || !contactUsername) return [];
  const db = await getDB();
  const chatKey = `${myUsername}_${contactUsername}`;

  return new Promise((resolve) => {
    const tx = db.transaction('messages', 'readonly');
    const store = tx.objectStore('messages');
    const index = store.index('chatKey');
    const req = index.getAll(chatKey);
    req.onsuccess = () => {
      const msgs = req.result || [];
      msgs.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      resolve(msgs);
    };
    req.onerror = () => resolve([]);
  });
}

/**
 * Save Decrypted Message into IndexedDB
 */
export async function saveChatMessageIDB(myUsername, contactUsername, msgObj) {
  if (!myUsername || !contactUsername || !msgObj.id) return;
  const db = await getDB();
  const chatKey = `${myUsername}_${contactUsername}`;

  const messageRecord = {
    ...msgObj,
    chatKey,
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction('messages', 'readwrite');
    const store = tx.objectStore('messages');
    store.put(messageRecord);

    tx.oncomplete = async () => {
      const previewText = msgObj.text ? msgObj.text.substring(0, 40) : msgObj.attachment ? '📎 [Attachment]' : 'Encrypted Message';
      await updateContactAttributeIDB(myUsername, contactUsername, {
        lastMessage: previewText,
        lastMessageTime: msgObj.timestamp,
        status: 'connected',
      });
      resolve(true);
    };

    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Clear Chat History for Contact Pair
 */
export async function clearChatHistoryIDB(myUsername, contactUsername) {
  if (!myUsername || !contactUsername) return;
  const db = await getDB();
  const chatKey = `${myUsername}_${contactUsername}`;

  const msgs = await getChatMessagesIDB(myUsername, contactUsername);
  return new Promise((resolve, reject) => {
    const tx = db.transaction('messages', 'readwrite');
    const store = tx.objectStore('messages');
    msgs.forEach((m) => store.delete(m.id));

    tx.oncomplete = async () => {
      await updateContactAttributeIDB(myUsername, contactUsername, {
        lastMessage: '',
        unreadCount: 0,
      });
      resolve(true);
    };

    tx.onerror = () => reject(tx.error);
  });
}

/**
 * Clear All Local Storage & IndexedDB Data
 */
export async function clearAllLocalDataIDB() {
  const db = await getDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['identities', 'contacts', 'messages'], 'readwrite');
    tx.objectStore('identities').clear();
    tx.objectStore('contacts').clear();
    tx.objectStore('messages').clear();
    tx.oncomplete = () => {
      localStorage.clear();
      resolve(true);
    };
    tx.onerror = () => reject(tx.error);
  });
}
