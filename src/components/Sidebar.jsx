import React, { useState } from 'react';
import { UserPlus, Lock, Search, Copy, Check, ShieldCheck, MessageSquare, Trash2, Clock, CheckCircle2, XCircle, LogOut } from 'lucide-react';

export default function Sidebar({
  myUsername,
  contacts,
  activeContact,
  onSelectContact,
  onOpenAddUserModal,
  pendingInvites,
  onAcceptInvite,
  onDeclineInvite,
  onlineUsersList,
  onLogout,
  onClearAllCache,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [tab, setTab] = useState('chats');

  const filteredContacts = contacts.filter((c) =>
    c.username.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isUserOnline = (username) => {
    return onlineUsersList.some((u) => u.username === username);
  };

  const handleCopyUsername = () => {
    navigator.clipboard.writeText(myUsername);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <aside
      style={{
        width: '300px',
        minWidth: '280px',
        height: '100vh',
        display: 'flex',
        flexDirection: 'column',
        background: '#171717',
        borderRight: '1px solid rgba(255, 255, 255, 0.1)',
      }}
    >
      {/* Workspace Header */}
      <div style={{ padding: '1.25rem 1rem 0.875rem', borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.875rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#10a37f', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(16, 163, 127, 0.35)' }}>
              <Lock size={18} color="#ffffff" />
            </div>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: '800', color: '#ffffff', letterSpacing: '-0.02em' }}>
                Will Be
              </h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.68rem', color: '#10a37f', fontWeight: '600' }}>
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#10a37f', boxShadow: '0 0 6px #10a37f' }}></span>
                Zero DB • E2EE Active
              </div>
            </div>
          </div>

          <button
            onClick={onLogout}
            title="Leave / Reset Identity"
            className="btn-chatgpt-secondary"
            style={{ padding: '0.4rem', borderRadius: '50%', cursor: 'pointer' }}
          >
            <LogOut size={15} color="#b4b4b4" />
          </button>
        </div>

        {/* User Profile Tag Card */}
        <div style={{ padding: '0.65rem 0.75rem', background: '#212121', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', overflow: 'hidden' }}>
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#2f2f2f', border: '1px solid rgba(255,255,255,0.15)', color: '#ffffff', fontWeight: '800', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {myUsername.substring(0, 2).toUpperCase()}
              </div>
              <span style={{ position: 'absolute', bottom: '0', right: '0', width: '10px', height: '10px', borderRadius: '50%', background: '#10a37f', border: '2px solid #212121' }} />
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{ fontSize: '0.68rem', color: '#8e8e93', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Your Identity</div>
              <div style={{ fontSize: '0.88rem', fontWeight: '700', color: '#ececec', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {myUsername}
              </div>
            </div>
          </div>

          <button
            onClick={handleCopyUsername}
            title="Copy username tag"
            className="btn-chatgpt-secondary"
            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', padding: '0.35rem 0.55rem', borderRadius: '8px', fontSize: '0.72rem', cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            {copied ? <Check size={13} color="#10a37f" /> : <Copy size={13} color="#b4b4b4" />}
            <span>{copied ? 'Copied' : 'Tag'}</span>
          </button>
        </div>
      </div>

      {/* Start Chat Action & Tabs */}
      <div style={{ padding: '0.875rem 1rem 0.5rem' }}>
        <button
          onClick={onOpenAddUserModal}
          className="btn-chatgpt-secondary"
          style={{ width: '100%', padding: '0.65rem', fontSize: '0.88rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.45rem', marginBottom: '0.875rem' }}
        >
          <UserPlus size={16} />
          <span>+ Direct Encrypted Chat</span>
        </button>

        {/* Navigation Tabs */}
        <div style={{ display: 'flex', gap: '0.35rem', padding: '0.2rem', background: '#212121', borderRadius: '10px' }}>
          <button
            onClick={() => setTab('chats')}
            style={{
              flex: 1,
              padding: '0.4rem',
              borderRadius: '8px',
              border: 'none',
              background: tab === 'chats' ? '#2f2f2f' : 'transparent',
              color: tab === 'chats' ? '#ffffff' : '#8e8e93',
              fontSize: '0.78rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem',
            }}
          >
            <MessageSquare size={13} />
            <span>Messages ({contacts.length})</span>
          </button>

          <button
            onClick={() => setTab('invites')}
            style={{
              flex: 1,
              padding: '0.4rem',
              borderRadius: '8px',
              border: 'none',
              background: tab === 'invites' ? '#2f2f2f' : 'transparent',
              color: tab === 'invites' ? '#ffffff' : '#8e8e93',
              fontSize: '0.78rem',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.35rem',
              position: 'relative',
            }}
          >
            <Clock size={13} />
            <span>Invites</span>
            {pendingInvites.length > 0 && (
              <span style={{ padding: '0.1rem 0.4rem', borderRadius: '999px', background: '#ef4444', color: '#ffffff', fontSize: '0.65rem', fontWeight: '800' }}>
                {pendingInvites.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Search Input */}
      {tab === 'chats' && (
        <div style={{ padding: '0.35rem 1rem 0.5rem' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search chats..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="chatgpt-input"
              style={{ width: '100%', padding: '0.45rem 0.65rem 0.45rem 2rem', fontSize: '0.8rem' }}
            />
            <Search size={13} color="#8e8e93" style={{ position: 'absolute', left: '0.65rem', top: '50%', transform: 'translateY(-50%)' }} />
          </div>
        </div>
      )}

      {/* Main List Stream */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '0.25rem 0.75rem 1rem' }}>
        {tab === 'chats' ? (
          filteredContacts.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#8e8e93' }}>
              <UserPlus size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.5 }} />
              <p style={{ fontSize: '0.85rem', fontWeight: '600' }}>No chats added yet</p>
              <p style={{ fontSize: '0.75rem', marginTop: '0.2rem' }}>Click "+ Direct Encrypted Chat" above to invite!</p>
            </div>
          ) : (
            filteredContacts.map((contact) => {
              const online = isUserOnline(contact.username);
              const isActive = activeContact === contact.username;

              return (
                <div
                  key={contact.username}
                  onClick={() => onSelectContact(contact.username)}
                  style={{
                    padding: '0.625rem 0.75rem',
                    borderRadius: '10px',
                    marginBottom: '0.25rem',
                    cursor: 'pointer',
                    background: isActive ? '#2f2f2f' : 'transparent',
                    color: isActive ? '#ffffff' : '#b4b4b4',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.65rem',
                    transition: 'all 0.12s ease',
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) e.currentTarget.style.background = '#212121';
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  {/* Avatar */}
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#212121', border: '1px solid rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '0.95rem', color: '#ffffff' }}>
                      {contact.username.substring(0, 2).toUpperCase()}
                    </div>
                    <span
                      style={{
                        position: 'absolute',
                        bottom: '0',
                        right: '0',
                        width: '10px',
                        height: '10px',
                        borderRadius: '50%',
                        background: online ? '#10a37f' : '#8e8e93',
                        border: '2px solid #171717',
                      }}
                      title={online ? 'Online' : 'Offline'}
                    />
                  </div>

                  {/* Contact Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.15rem' }}>
                      <span style={{ fontSize: '0.88rem', fontWeight: '600', color: isActive ? '#ffffff' : '#ececec', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {contact.username}
                      </span>
                      {contact.unreadCount > 0 && (
                        <span style={{ padding: '0.1rem 0.45rem', borderRadius: '999px', background: '#10a37f', color: '#ffffff', fontSize: '0.68rem', fontWeight: '800' }}>
                          {contact.unreadCount}
                        </span>
                      )}
                    </div>

                    <div style={{ fontSize: '0.74rem', color: '#8e8e93', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {contact.status === 'pending' ? '⌛ Waiting for accept...' : (contact.lastMessage || 'Channel Ready')}
                    </div>
                  </div>
                </div>
              );
            })
          )
        ) : (
          /* Invites Tab */
          pendingInvites.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2.5rem 1rem', color: '#8e8e93' }}>
              <Clock size={32} style={{ margin: '0 auto 0.5rem', opacity: 0.5 }} />
              <p style={{ fontSize: '0.85rem', fontWeight: '600' }}>No pending invites</p>
            </div>
          ) : (
            pendingInvites.map((invite) => (
              <div
                key={invite.fromUsername}
                style={{ padding: '0.75rem', borderRadius: '10px', background: '#212121', marginBottom: '0.625rem', border: '1px solid rgba(255, 255, 255, 0.08)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                  <div style={{ width: '32px', height: '32px', borderRadius: '50%', background: '#2f2f2f', color: '#ffffff', fontWeight: '700', fontSize: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {invite.fromUsername.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontSize: '0.85rem', fontWeight: '700', color: '#ffffff' }}>
                      {invite.fromUsername}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#10a37f' }}>
                      Wants to start E2EE chat
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button
                    onClick={() => onAcceptInvite(invite)}
                    className="btn-chatgpt-green"
                    style={{ flex: 1, padding: '0.4rem', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem' }}
                  >
                    <CheckCircle2 size={13} />
                    <span>Accept</span>
                  </button>
                  <button
                    onClick={() => onDeclineInvite(invite)}
                    className="btn-chatgpt-secondary"
                    style={{ flex: 1, padding: '0.4rem', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.3rem', color: '#ef4444' }}
                  >
                    <XCircle size={13} />
                    <span>Decline</span>
                  </button>
                </div>
              </div>
            ))
          )
        )}
      </div>

      {/* Footer / Cache Controls */}
      <div style={{ padding: '0.75rem 1rem', borderTop: '1px solid rgba(255, 255, 255, 0.08)', background: '#171717', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.7rem', color: '#10a37f', fontWeight: '600' }}>
          <ShieldCheck size={13} />
          <span>Local Storage Only</span>
        </div>

        <button
          onClick={onClearAllCache}
          title="Clear local storage cache"
          style={{ background: 'none', border: 'none', color: '#8e8e93', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.7rem' }}
          onMouseEnter={(e) => e.currentTarget.style.color = '#ef4444'}
          onMouseLeave={(e) => e.currentTarget.style.color = '#8e8e93'}
        >
          <Trash2 size={12} />
          <span>Clear</span>
        </button>
      </div>
    </aside>
  );
}
