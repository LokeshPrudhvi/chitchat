import React, { useState, useEffect } from 'react';
import { Shield, RefreshCw, UserCheck, ArrowRight, Lock, HardDrive, Zap, Sparkles, MessageSquare } from 'lucide-react';
import { generateCoolUsername } from '../utils/usernameGenerator';

export default function Onboarding({ onStartSession }) {
  const [username, setUsername] = useState('');
  const [targetUser, setTargetUser] = useState('');
  const [isCustom, setIsCustom] = useState(false);

  useEffect(() => {
    const initialCoolName = generateCoolUsername();
    setUsername(initialCoolName);

    const urlParams = new URLSearchParams(window.location.search);
    const inviteParam = urlParams.get('invite') || urlParams.get('connect');
    if (inviteParam) {
      setTargetUser(inviteParam);
    }
  }, []);

  const handleRegenerate = () => {
    setUsername(generateCoolUsername());
    setIsCustom(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!username.trim()) return;
    onStartSession(username.trim(), targetUser.trim());
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: '1.5rem', background: '#000000' }}>
      <div className="animate-chatgpt-modal" style={{ width: '100%', maxWidth: '500px', background: '#171717', borderRadius: '20px', padding: '2.5rem', border: '1px solid rgba(255, 255, 255, 0.12)', boxShadow: '0 25px 60px rgba(0, 0, 0, 0.9)' }}>
        
        {/* App Title & Header */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: '60px', height: '60px', borderRadius: '50%', background: '#10a37f', boxShadow: '0 6px 20px rgba(16, 163, 127, 0.35)', marginBottom: '1.25rem' }}>
            <MessageSquare size={30} color="#ffffff" />
          </div>
          <h1 style={{ fontSize: '2.2rem', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.03em', marginBottom: '0.4rem' }}>
            Welcome to Will Be
          </h1>
          <p style={{ color: '#b4b4b4', fontSize: '0.92rem', maxWidth: '380px', margin: '0 auto', lineHeight: '1.5' }}>
            Zero-Database End-to-End Encrypted Workspace Chat.
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Identity Box */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#b4b4b4', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Your Cool Identity Tag
            </label>
            <div style={{ display: 'flex', gap: '0.625rem', alignItems: 'center' }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    setIsCustom(true);
                  }}
                  className="chatgpt-input"
                  placeholder="Enter custom username..."
                  style={{ width: '100%', padding: '0.85rem 1rem 0.85rem 2.625rem', fontSize: '1.05rem', fontWeight: '700', color: '#10a37f' }}
                  required
                />
                <UserCheck size={18} color="#10a37f" style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }} />
              </div>

              <button
                type="button"
                onClick={handleRegenerate}
                title="Spin another cool tag"
                className="btn-chatgpt-secondary"
                style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', padding: '0.85rem 1.125rem', whiteSpace: 'nowrap', cursor: 'pointer', fontWeight: '600', fontSize: '0.88rem' }}
              >
                <RefreshCw size={16} color="#ffffff" />
                <span>Spin Tag</span>
              </button>
            </div>
            {!isCustom && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '0.45rem', fontSize: '0.78rem', color: '#10a37f' }}>
                <Sparkles size={13} />
                <span>Automatically assigned cool identity tag! Click Spin or edit to customize.</span>
              </div>
            )}
          </div>

          {/* Optional Direct Target */}
          <div style={{ marginBottom: '1.75rem' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: '700', color: '#b4b4b4', marginBottom: '0.5rem', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
              Direct Chat Target (Optional)
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={targetUser}
                onChange={(e) => setTargetUser(e.target.value)}
                className="chatgpt-input"
                placeholder="e.g. CyberShadow_88 (Leave blank to add later)"
                style={{ width: '100%', padding: '0.85rem 1rem 0.85rem 2.625rem', fontSize: '0.92rem' }}
              />
              <Shield size={16} color="#8e8e93" style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)' }} />
            </div>
          </div>

          {/* Security Pills */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.625rem', marginBottom: '1.75rem' }}>
            <div style={{ padding: '0.75rem 0.5rem', background: '#212121', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)', textAlign: 'center' }}>
              <Lock size={16} color="#10a37f" style={{ margin: '0 auto 0.3rem' }} />
              <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#ffffff' }}>AES-256 E2EE</div>
              <div style={{ fontSize: '0.65rem', color: '#8e8e93' }}>Browser Crypto</div>
            </div>
            <div style={{ padding: '0.75rem 0.5rem', background: '#212121', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)', textAlign: 'center' }}>
              <HardDrive size={16} color="#ffffff" style={{ margin: '0 auto 0.3rem' }} />
              <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#ffffff' }}>Zero DB</div>
              <div style={{ fontSize: '0.65rem', color: '#8e8e93' }}>Local Only</div>
            </div>
            <div style={{ padding: '0.75rem 0.5rem', background: '#212121', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)', textAlign: 'center' }}>
              <Zap size={16} color="#38bdf8" style={{ margin: '0 auto 0.3rem' }} />
              <div style={{ fontSize: '0.72rem', fontWeight: '700', color: '#ffffff' }}>Peer Signaling</div>
              <div style={{ fontSize: '0.65rem', color: '#8e8e93' }}>Instant Invite</div>
            </div>
          </div>

          {/* Launch Action */}
          <button
            type="submit"
            className="btn-chatgpt-primary"
            style={{ width: '100%', padding: '0.95rem', fontSize: '1rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem' }}
          >
            <span>Launch Workspace Session</span>
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
