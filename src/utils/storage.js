/**
 * LocalStorage Manager for Will Be E2EE Chat App
 * Stores decrypted messages locally in the user's browser ONLY.
 */

const STORAGE_PREFIX = 'willbe_v1_';

export function getSavedUsername() {
  return localStorage.getItem(`${STORAGE_PREFIX}username`) || '';
}

export function saveUsername(username) {
  localStorage.setItem(`${STORAGE_PREFIX}username`, username);
}

export function getSavedKeyPairJWK(username) {
  if (!username) return null;
  const data = localStorage.getItem(`${STORAGE_PREFIX}keypair_${username}`);
  return data ? JSON.parse(data) : null;
}

export function saveKeyPairJWK(username, keyPairJWK) {
  if (!username) return;
  localStorage.setItem(`${STORAGE_PREFIX}keypair_${username}`, JSON.stringify(keyPairJWK));
}

// Contacts list per user
export function getContacts(myUsername) {
  if (!myUsername) return [];
  const key = `${STORAGE_PREFIX}contacts_${myUsername}`;
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

export function saveContact(myUsername, contact) {
  if (!myUsername || !contact.username) return;
  const contacts = getContacts(myUsername);
  const existingIdx = contacts.findIndex(c => c.username === contact.username);
  
  if (existingIdx >= 0) {
    contacts[existingIdx] = { ...contacts[existingIdx], ...contact };
  } else {
    contacts.push({
      username: contact.username,
      publicKeyJWK: contact.publicKeyJWK || null,
      addedAt: new Date().toISOString(),
      lastMessage: contact.lastMessage || '',
      unreadCount: contact.unreadCount || 0,
      status: contact.status || 'connected', // 'connected' | 'pending'
    });
  }
  
  localStorage.setItem(`${STORAGE_PREFIX}contacts_${myUsername}`, JSON.stringify(contacts));
}

export function updateContact(myUsername, contactUsername, patch) {
  if (!myUsername || !contactUsername) return;
  const contacts = getContacts(myUsername);
  const updated = contacts.map(c => c.username === contactUsername ? { ...c, ...patch } : c);
  localStorage.setItem(`${STORAGE_PREFIX}contacts_${myUsername}`, JSON.stringify(updated));
}

export function removeContact(myUsername, contactUsername) {
  if (!myUsername) return;
  const contacts = getContacts(myUsername).filter(c => c.username !== contactUsername);
  localStorage.setItem(`${STORAGE_PREFIX}contacts_${myUsername}`, JSON.stringify(contacts));
  
  // Also clear chat history for this contact
  clearChatHistory(myUsername, contactUsername);
}

// Messages per contact conversation
export function getChatMessages(myUsername, contactUsername) {
  if (!myUsername || !contactUsername) return [];
  const key = `${STORAGE_PREFIX}msg_${myUsername}_${contactUsername}`;
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
}

export function saveChatMessage(myUsername, contactUsername, msgObj) {
  if (!myUsername || !contactUsername) return;
  const messages = getChatMessages(myUsername, contactUsername);
  
  // Check for duplicate message ID
  if (messages.some(m => m.id === msgObj.id)) return;
  
  messages.push(msgObj);
  const key = `${STORAGE_PREFIX}msg_${myUsername}_${contactUsername}`;
  localStorage.setItem(key, JSON.stringify(messages));
  
  // Update last message in contacts list
  const snippet = msgObj.text ? msgObj.text.substring(0, 40) : (msgObj.attachment ? '📎 [Attachment]' : 'Encrypted Message');
  updateContact(myUsername, contactUsername, {
    lastMessage: snippet,
    lastMessageTime: msgObj.timestamp,
  });
}

export function clearChatHistory(myUsername, contactUsername) {
  if (!myUsername || !contactUsername) return;
  const key = `${STORAGE_PREFIX}msg_${myUsername}_${contactUsername}`;
  localStorage.removeItem(key);
  updateContact(myUsername, contactUsername, { lastMessage: '', unreadCount: 0 });
}

export function exportChatBackup(myUsername, contactUsername) {
  const messages = getChatMessages(myUsername, contactUsername);
  const exportData = {
    app: 'Will Be E2EE Chat',
    myUsername,
    contactUsername,
    exportedAt: new Date().toISOString(),
    messages,
  };
  const jsonStr = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `chat_backup_${contactUsername}_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
