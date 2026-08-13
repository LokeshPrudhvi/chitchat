import React, { useState } from 'react';
import { X, ShieldCheck, Lock, Copy, Check, Fingerprint, Sparkles, Cpu } from 'lucide-react';

export default function SecurityModal({ isOpen, onClose, fingerprint, contactUsername }) {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !fingerprint) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(fingerprint.safetyNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const emojiList = fingerprint.emojis.split(' ');

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0, 0, 0, 0.75)', padding: '1rem' }}>
      <div
        className="animate-chatgpt-modal holographic-glow-card"
        style={{
          width: '100%',
          maxWidth: '440px',
          background: '#171717',
          borderRadius: '24px',
          padding: '2.25rem 2rem',
          position: 'relative',
          border: '1px solid rgba(16, 163, 127, 0.4)',
          boxShadow: '0 25px 60px rgba(0, 0, 0, 0.95)',
          overflow: 'hidden',
        }}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: '#8e8e93', cursor: 'pointer', zIndex: 10 }}
          onMouseEnter={(e) => e.currentTarget.style.color = '#ffffff'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#8e8e93'}
        >
          <X size={18} />
        </button>

        {/* Animated Scanner Pulse Header */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem', position: 'relative' }}>
          <div
            className="security-pulse-ring"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '64px',
              height: '64px',
              borderRadius: '50%',
              background: 'rgba(16, 163, 127, 0.15)',
              border: '1px solid rgba(16, 163, 127, 0.5)',
              marginBottom: '1rem',
            }}
          >
            <ShieldCheck size={32} color="#10a37f" />
          </div>

          <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.02em', marginBottom: '0.25rem' }}>
            Identity Safety Fingerprint
          </h3>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', padding: '0.2rem 0.65rem', background: 'rgba(16, 163, 127, 0.12)', borderRadius: '999px', border: '1px solid rgba(16, 163, 127, 0.3)', fontSize: '0.7rem', color: '#10a37f', fontWeight: '700', marginTop: '0.2rem' }}>
            <Cpu size={12} />
            <span>ECDH P-256 Key Agreement • @{contactUsername}</span>
          </div>
        </div>

        {/* Laser Scanner Emoji Matrix */}
        <div
          style={{
            position: 'relative',
            padding: '1.25rem 1rem',
            background: '#212121',
            borderRadius: '16px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            textAlign: 'center',
            marginBottom: '1.25rem',
            overflow: 'hidden',
          }}
        >
          {/* Animated Laser Scanning Line */}
          <div className="security-laser-scan" />

          <div style={{ fontSize: '0.68rem', color: '#8e8e93', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '0.75rem', fontWeight: '700', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem' }}>
            <Fingerprint size={13} color="#10a37f" />
            <span>Holographic Visual Fingerprint</span>
          </div>

          {/* Interactive Emoji Tiles */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', margin: '0.5rem 0' }}>
            {emojiList.map((emoji, idx) => (
              <div
                key={idx}
                style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '12px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1.35rem',
                  transition: 'transform 0.15s ease, border-color 0.15s ease, background 0.15s ease',
                  cursor: 'pointer',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.2) translateY(-2px)';
                  e.currentTarget.style.borderColor = '#10a37f';
                  e.currentTarget.style.background = 'rgba(16, 163, 127, 0.2)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1) translateY(0)';
                  e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.1)';
                  e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                }}
                title={`Fingerprint Tile #${idx + 1}`}
              >
                {emoji}
              </div>
            ))}
          </div>

          <p style={{ fontSize: '0.72rem', color: '#8e8e93', marginTop: '0.5rem' }}>
            Match these emojis with @{contactUsername} to rule out MITM tampering.
          </p>
        </div>

        {/* Minimalist Safety Code Box */}
        <div style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.4rem' }}>
            <span style={{ fontSize: '0.7rem', color: '#8e8e93', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: '700' }}>
              SHA-256 Safety Number
            </span>
            <button
              onClick={handleCopy}
              className="btn-chatgpt-secondary"
              style={{ padding: '0.25rem 0.6rem', fontSize: '0.72rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', color: copied ? '#10a37f' : '#ffffff' }}
            >
              {copied ? <Check size={12} color="#10a37f" /> : <Copy size={12} />}
              <span>{copied ? 'Copied Key' : 'Copy Code'}</span>
            </button>
          </div>

          <div
            style={{
              padding: '0.85rem 1rem',
              background: '#000000',
              borderRadius: '12px',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              fontFamily: 'var(--font-code)',
              fontSize: '0.88rem',
              color: '#10a37f',
              textAlign: 'center',
              letterSpacing: '0.08em',
              fontWeight: '700',
              boxShadow: 'inset 0 2px 6px rgba(0, 0, 0, 0.8)',
            }}
          >
            {fingerprint.safetyNumber}
          </div>
        </div>

        {/* Done Action */}
        <button
          onClick={onClose}
          className="btn-chatgpt-primary"
          style={{ width: '100%', padding: '0.85rem', fontSize: '0.94rem', cursor: 'pointer', borderRadius: '12px' }}
        >
          Close Verification
        </button>
      </div>
    </div>
  );
}
