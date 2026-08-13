import React, { useState } from 'react';
import { X, UserPlus, Send, Link, Check, Shield, AlertCircle } from 'lucide-react';

export default function AddUserModal({ isOpen, onClose, onSendInvite, myUsername, onlineUsersList }) {
  const [targetUsername, setTargetUsername] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const shareableUrl = `${window.location.origin}?invite=${encodeURIComponent(myUsername)}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareableUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2200);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    
    const target = targetUsername.trim();
    if (!target) return;

    if (target === myUsername) {
      setErrorMsg('You cannot invite yourself.');
      return;
    }

    setLoading(true);
    try {
      await onSendInvite(target);
      setTargetUsername('');
      onClose();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to send invite.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0, 0, 0, 0.75)', padding: '1rem' }}>
      <div className="animate-chatgpt-modal" style={{ width: '100%', maxWidth: '440px', background: '#171717', borderRadius: '20px', padding: '1.75rem', position: 'relative', border: '1px solid rgba(255, 255, 255, 0.12)', boxShadow: '0 20px 50px rgba(0, 0, 0, 0.9)' }}>
        
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{ position: 'absolute', top: '1.25rem', right: '1.25rem', background: 'none', border: 'none', color: '#8e8e93', cursor: 'pointer' }}
          onMouseEnter={(e) => e.currentTarget.style.color = '#ffffff'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#8e8e93'}
        >
          <X size={18} />
        </button>

        {/* Modal Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#10a37f', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <UserPlus size={20} color="#ffffff" />
          </div>
          <div>
            <h3 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#ffffff' }}>
              Add Direct E2EE Chat
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#b4b4b4' }}>
              Enter your peer's exact username tag or share a link
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ marginBottom: '1.25rem' }}>
          {errorMsg && (
            <div style={{ padding: '0.6rem 0.75rem', background: 'rgba(239, 68, 68, 0.15)', border: '1px solid rgba(239, 68, 68, 0.3)', borderRadius: '10px', color: '#ef4444', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '1rem' }}>
              <AlertCircle size={15} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div style={{ marginBottom: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: '700', color: '#b4b4b4', marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Recipient Tag / Username
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type="text"
                value={targetUsername}
                onChange={(e) => setTargetUsername(e.target.value)}
                className="chatgpt-input"
                placeholder="e.g. CyberFalcon_942"
                style={{ width: '100%', padding: '0.7rem 0.875rem 0.7rem 2.35rem', fontSize: '0.92rem' }}
                autoFocus
                required
              />
              <Shield size={15} color="#8e8e93" style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)' }} />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-chatgpt-primary"
            style={{ width: '100%', padding: '0.75rem', fontSize: '0.92rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem' }}
          >
            <Send size={15} />
            <span>{loading ? 'Sending Request...' : 'Send Chat Invite'}</span>
          </button>
        </form>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', margin: '1rem 0', color: '#8e8e93', fontSize: '0.72rem', gap: '0.625rem', fontWeight: '700' }}>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255, 255, 255, 0.08)' }} />
          <span>OR SHARE DIRECT LINK</span>
          <div style={{ flex: 1, height: '1px', background: 'rgba(255, 255, 255, 0.08)' }} />
        </div>

        {/* Shareable Direct Link */}
        <div style={{ padding: '0.75rem', background: '#212121', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Link size={15} color="#10a37f" />
          <input
            type="text"
            readOnly
            value={shareableUrl}
            style={{ flex: 1, background: 'none', border: 'none', color: '#b4b4b4', fontSize: '0.78rem', fontFamily: 'var(--font-code)', overflow: 'hidden', textOverflow: 'ellipsis' }}
          />
          <button
            onClick={handleCopyLink}
            className="btn-chatgpt-secondary"
            style={{ padding: '0.35rem 0.6rem', borderRadius: '8px', fontSize: '0.75rem', cursor: 'pointer', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: '0.3rem' }}
          >
            {copiedLink ? <Check size={13} color="#10a37f" /> : <Link size={13} color="#8e8e93" />}
            <span>{copiedLink ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
