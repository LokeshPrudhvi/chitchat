/**
 * Web Crypto API End-to-End Encryption (E2EE) Module
 * Uses ECDH (P-256) for Key Agreement and AES-GCM (256-bit) for Message Payload Encryption.
 */

// Helper to convert ArrayBuffer to Base64
function arrayBufferToBase64(buffer) {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window.btoa(binary);
}

// Helper to convert Base64 to ArrayBuffer
function base64ToArrayBuffer(base64) {
  const binaryString = window.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Generates an ECDH Key Pair (P-256)
 */
export async function generateECDHKeyPair() {
  const keyPair = await window.crypto.subtle.generateKey(
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    true,
    ['deriveKey', 'deriveBits']
  );
  return keyPair;
}

/**
 * Exports CryptoKey to JSON Web Key (JWK) format for socket transfer
 */
export async function exportPublicKey(publicKey) {
  return await window.crypto.subtle.exportKey('jwk', publicKey);
}

/**
 * Imports JSON Web Key (JWK) string/object into a CryptoKey for ECDH operations
 */
export async function importPublicKey(jwk) {
  return await window.crypto.subtle.importKey(
    'jwk',
    typeof jwk === 'string' ? JSON.parse(jwk) : jwk,
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    true,
    []
  );
}

/**
 * Exports private key to JWK for temporary session localStorage storage
 */
export async function exportPrivateKey(privateKey) {
  return await window.crypto.subtle.exportKey('jwk', privateKey);
}

/**
 * Imports private key from JWK for session restoration
 */
export async function importPrivateKey(jwk) {
  return await window.crypto.subtle.importKey(
    'jwk',
    typeof jwk === 'string' ? JSON.parse(jwk) : jwk,
    {
      name: 'ECDH',
      namedCurve: 'P-256',
    },
    true,
    ['deriveKey', 'deriveBits']
  );
}

/**
 * Derives a 256-bit symmetric AES-GCM secret key using peer's public key
 */
export async function deriveSharedKey(myPrivateKey, peerPublicKey) {
  return await window.crypto.subtle.deriveKey(
    {
      name: 'ECDH',
      public: peerPublicKey,
    },
    myPrivateKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts a text message or serialized payload using AES-GCM with a unique 96-bit IV
 */
export async function encryptPayload(sharedKey, plaintext) {
  const encoder = new TextEncoder();
  const encodedData = encoder.encode(plaintext);
  
  // 12-byte initialization vector (IV) recommended for AES-GCM
  const iv = window.crypto.getRandomValues(new Uint8Array(12));

  const encryptedBuffer = await window.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv,
    },
    sharedKey,
    encodedData
  );

  return {
    ciphertext: arrayBufferToBase64(encryptedBuffer),
    iv: arrayBufferToBase64(iv),
  };
}

/**
 * Decrypts an AES-GCM ciphertext payload
 */
export async function decryptPayload(sharedKey, ciphertextBase64, ivBase64) {
  const ciphertextBuffer = base64ToArrayBuffer(ciphertextBase64);
  const ivBuffer = base64ToArrayBuffer(ivBase64);

  const decryptedBuffer = await window.crypto.subtle.decrypt(
    {
      name: 'AES-GCM',
      iv: new Uint8Array(ivBuffer),
    },
    sharedKey,
    ciphertextBuffer
  );

  const decoder = new TextDecoder();
  return decoder.decode(decryptedBuffer);
}

/**
 * Generates a visual cryptographic Safety Number & Emoji sequence for verification
 */
export async function generateSafetyFingerprint(myPubKeyJWK, peerPubKeyJWK) {
  const key1Str = JSON.stringify(myPubKeyJWK);
  const key2Str = JSON.stringify(peerPubKeyJWK);
  
  // Sort deterministically so both parties get the exact same fingerprint
  const combined = [key1Str, key2Str].sort().join('::WILL_BE_E2EE_SALT::');
  
  const encoder = new TextEncoder();
  const data = encoder.encode(combined);
  const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  
  const hex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  
  // Split hex into 5 blocks of 4 digits for standard safety numbers
  const blocks = [];
  for (let i = 0; i < 20; i += 4) {
    blocks.push(hex.substring(i, i + 4));
  }
  const safetyNumber = blocks.join(' - ');

  // Mapping to emojis for visual verification
  const emojiSet = ['🛡️', '⚡', '🔐', '🔑', '💎', '🚀', '🌟', '🔮', '🛰️', '🔥', '🧩', '🌌', '🧬', '👾', '🎯', '⚓'];
  const emojis = hashArray.slice(0, 6).map(byte => emojiSet[byte % emojiSet.length]).join(' ');

  return {
    hex: hex.substring(0, 32),
    safetyNumber,
    emojis,
  };
}
