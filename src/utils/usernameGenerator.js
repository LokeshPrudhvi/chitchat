const ADJECTIVES = [
  'Cyber', 'Neon', 'Quantum', 'Vortex', 'Shadow', 'Solar', 'Phantom',
  'Cipher', 'Hyper', 'Astra', 'Zenith', 'Titan', 'Apex', 'Cosmic',
  'Starlight', 'Binary', 'Spectral', 'Velocity', 'Zero', 'Krypton',
  'Obsidian', 'Electra', 'Luminous', 'Omega', 'Vector', 'Sonic'
];

const NOUNS = [
  'Falcon', 'Pulse', 'Rider', 'Matrix', 'Spectre', 'Shield', 'Node',
  'Nexus', 'Viper', 'Echo', 'Horizon', 'Phoenix', 'Strider', 'Sentinel',
  'Glitch', 'Spark', 'Wanderer', 'Ghost', 'Blade', 'Orbit', 'Titan',
  'Weaver', 'Surge', 'Rift', 'Cipher', 'Vanguard'
];

/**
 * Generates a random cool username (e.g. CyberFalcon_942)
 */
export function generateCoolUsername() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900); // 3 digit number
  return `${adj}${noun}_${num}`;
}
