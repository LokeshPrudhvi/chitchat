import React, { useState, useRef, useEffect } from 'react';
import { ShieldCheck, Lock, Send, Paperclip, Smile, Trash2, Check, FileText, Hash, AtSign, Copy } from 'lucide-react';

const QUICK_REACTIONS = ['😊', '🔥', '👍', '🔐', '⚡', '🚀', '❤️', '💯'];

export default function ChatArea({
  myUsername,
  contactUsername,
  messages,
  onSendMessage,
  onClearHistory,
  onOpenSecurityModal,
  isContactOnline,
}) {
  const [inputText, setInputText] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreview, setFilePreview] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  const messagesEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  // Auto-scroll to bottom of feed
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!inputText.trim() && !selectedFile) return;

    onSendMessage(inputText.trim(), selectedFile);
    setInputText('');
    setSelectedFile(null);
    setFilePreview(null);
    setShowEmojiPicker(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('File size exceeds 5MB limit.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedFile({
        name: file.name,
        type: file.type,
        size: file.size,
        dataUrl: reader.result,
      });
      setFilePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const addEmoji = (emoji) => {
    setInputText((prev) => prev + emoji);
  };

  const handleCopyText = (msgId, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(msgId);
    setTimeout(() => setCopiedId(null), 1800);
  };

  if (!contactUsername) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '2rem', textAlign: 'center', background: '#212121', color: '#b4b4b4' }}>
        <div style={{ width: '68px', height: '68px', borderRadius: '50%', background: '#2f2f2f', border: '1px solid rgba(255, 255, 255, 0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.25rem', boxShadow: '0 8px 30px rgba(0, 0, 0, 0.5)' }}>
          <Hash size={32} color="#ffffff" />
        </div>
        <h2 style={{ fontSize: '1.6rem', fontWeight: '800', color: '#ffffff', marginBottom: '0.4rem' }}>
          Will Be Encrypted Workspace
        </h2>
        <p style={{ maxWidth: '400px', fontSize: '0.88rem', color: '#b4b4b4', lineHeight: '1.6', marginBottom: '1.5rem' }}>
          Select a direct contact from the left panel or click <strong style={{ color: '#ffffff' }}>"+ Direct Encrypted Chat"</strong> to invite a peer.
        </p>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', padding: '0.55rem 1.125rem', background: '#2f2f2f', borderRadius: '999px', border: '1px solid rgba(255, 255, 255, 0.1)', fontSize: '0.78rem', color: '#10a37f', fontWeight: '600' }}>
          <ShieldCheck size={15} />
          <span>Client-Side AES-GCM 256-bit Encrypted Payload Transfer</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', background: '#212121' }}>
      
      {/* Channel Header */}
      <div style={{ padding: '0.75rem 1.25rem', height: '56px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', background: '#212121' }}>
        
        {/* Header Contact Name & Status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <AtSign size={18} color="#b4b4b4" />
            <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#ffffff' }}>
              {contactUsername}
            </h3>
          </div>

          {/* E2EE Lock Shield Pill */}
          <button
            onClick={onOpenSecurityModal}
            style={{ background: 'rgba(16, 163, 127, 0.15)', border: '1px solid rgba(16, 163, 127, 0.4)', borderRadius: '999px', padding: '0.15rem 0.6rem', display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.7rem', color: '#10a37f', fontWeight: '700', cursor: 'pointer' }}
            title="Click to view ECDH Key Safety Fingerprint"
          >
            <ShieldCheck size={13} />
            <span>E2EE Active</span>
          </button>

          <span style={{ fontSize: '0.75rem', color: isContactOnline ? '#10a37f' : '#8e8e93', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: '600' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: isContactOnline ? '#10a37f' : '#8e8e93' }} />
            {isContactOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        {/* Toolbar Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {/* Clear History */}
          <button
            onClick={onClearHistory}
            className="btn-chatgpt-secondary"
            style={{ padding: '0.35rem 0.65rem', borderRadius: '8px', fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#ef4444' }}
            title="Clear local history for this chat"
          >
            <Trash2 size={14} />
            <span>Clear Chat</span>
          </button>
        </div>
      </div>

      {/* Message Stream */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column' }}>
        {messages.length === 0 ? (
          <div style={{ textAlign: 'center', margin: 'auto', color: '#8e8e93' }}>
            <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#2f2f2f', border: '1px solid rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 0.75rem' }}>
              <ShieldCheck size={28} color="#10a37f" />
            </div>
            <h4 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#ffffff', marginBottom: '0.3rem' }}>
              Welcome to your encrypted chat with @{contactUsername}!
            </h4>
            <p style={{ fontSize: '0.82rem', maxWidth: '360px', margin: '0 auto', color: '#b4b4b4' }}>
              This conversation is end-to-end encrypted with ECDH P-256 and AES-256. Messages are stored strictly in local storage.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', width: '100%' }}>
            <div className="chatgpt-date-divider">
              <span>Encrypted Message Stream</span>
            </div>

            {messages.map((msg) => {
              const isMe = msg.sender === myUsername;

              return (
                <div
                  key={msg.id}
                  className="chatgpt-message-row"
                  style={{
                    display: 'flex',
                    flexDirection: isMe ? 'row-reverse' : 'row',
                    alignSelf: isMe ? 'flex-end' : 'flex-start',
                    marginLeft: isMe ? 'auto' : '0',
                    marginRight: isMe ? '0' : 'auto',
                    maxWidth: '75%',
                    gap: '0.625rem',
                    marginBottom: '0.875rem',
                    position: 'relative',
                  }}
                >
                  {/* Floating Action Bar on Hover */}
                  <div
                    className="chatgpt-actions-toolbar"
                    style={{
                      left: isMe ? '12px' : 'auto',
                      right: isMe ? 'auto' : '12px',
                    }}
                  >
                    {QUICK_REACTIONS.slice(0, 4).map((emoji) => (
                      <button
                        key={emoji}
                        onClick={() => addEmoji(emoji)}
                        className="chatgpt-action-btn"
                        title={`React with ${emoji}`}
                        style={{ fontSize: '0.85rem' }}
                      >
                        {emoji}
                      </button>
                    ))}
                    {msg.text && (
                      <button
                        onClick={() => handleCopyText(msg.id, msg.text)}
                        className="chatgpt-action-btn"
                        title="Copy text"
                      >
                        {copiedId === msg.id ? <Check size={13} color="#10a37f" /> : <Copy size={13} />}
                      </button>
                    )}
                  </div>

                  {/* Round Avatar */}
                  <div
                    style={{
                      width: '36px',
                      height: '36px',
                      borderRadius: '50%',
                      background: isMe ? '#10a37f' : '#2f2f2f',
                      border: isMe ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
                      color: '#ffffff',
                      fontWeight: '800',
                      fontSize: '0.88rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {msg.sender.substring(0, 2).toUpperCase()}
                  </div>

                  {/* Message Bubble Body */}
                  <div
                    style={{
                      background: isMe ? '#10a37f' : '#2f2f2f',
                      border: isMe ? 'none' : '1px solid rgba(255, 255, 255, 0.08)',
                      borderRadius: isMe ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
                      padding: '0.75rem 1rem',
                      color: '#ffffff',
                      wordBreak: 'break-word',
                      overflowWrap: 'anywhere',
                      maxWidth: '100%',
                    }}
                  >
                    {/* Text Content */}
                    {msg.text && (
                      <div
                        style={{
                          fontSize: '0.94rem',
                          lineHeight: '1.5',
                          whiteSpace: 'pre-wrap',
                          textAlign: 'left',
                          color: isMe ? '#ffffff' : '#f4f4f5',
                          fontWeight: isMe ? '500' : '400',
                        }}
                      >
                        {msg.text}
                      </div>
                    )}

                    {/* Attachment Card */}
                    {msg.attachment && (
                      <div style={{ marginTop: '0.4rem' }}>
                        {msg.attachment.type?.startsWith('image/') ? (
                          <img
                            src={msg.attachment.dataUrl}
                            alt="Attachment"
                            style={{
                              maxWidth: '100%',
                              maxHeight: '260px',
                              borderRadius: '12px',
                              border: isMe ? '1px solid rgba(255, 255, 255, 0.25)' : '1px solid rgba(255, 255, 255, 0.15)',
                              display: 'block',
                              marginTop: '0.2rem',
                              objectFit: 'contain',
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              padding: '0.55rem 0.8rem',
                              background: isMe ? 'rgba(0, 0, 0, 0.25)' : 'rgba(0, 0, 0, 0.3)',
                              borderRadius: '10px',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.5rem',
                              maxWidth: '100%',
                            }}
                          >
                            <FileText size={18} color="#ffffff" />
                            <div style={{ overflow: 'hidden' }}>
                              <div style={{ fontSize: '0.8rem', fontWeight: '600', color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {msg.attachment.name}
                              </div>
                              <a
                                href={msg.attachment.dataUrl}
                                download={msg.attachment.name}
                                style={{
                                  color: '#ffffff',
                                  fontSize: '0.7rem',
                                  textDecoration: 'underline',
                                  fontWeight: '600',
                                }}
                              >
                                Download Encrypted File
                              </a>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Minimal Timestamp & Lock Footer */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: '0.25rem',
                        marginTop: '0.35rem',
                        fontSize: '0.68rem',
                        opacity: 0.85,
                      }}
                    >
                      <span style={{ color: isMe ? 'rgba(255, 255, 255, 0.9)' : '#8e8e93' }}>
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <Lock size={10} color={isMe ? '#ffffff' : '#10a37f'} title="AES-256 Encrypted" />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Attachment Preview Bar */}
      {selectedFile && (
        <div style={{ padding: '0.5rem 1.25rem', background: '#2f2f2f', borderTop: '1px solid rgba(255, 255, 255, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {selectedFile.type?.startsWith('image/') ? (
              <img src={filePreview} alt="Preview" style={{ width: '32px', height: '32px', borderRadius: '6px', objectFit: 'cover' }} />
            ) : (
              <FileText size={20} color="#10a37f" />
            )}
            <div>
              <div style={{ fontSize: '0.8rem', fontWeight: '600', color: '#ffffff' }}>{selectedFile.name}</div>
              <div style={{ fontSize: '0.68rem', color: '#10a37f' }}>File will be AES-256 encrypted before transmission</div>
            </div>
          </div>
          <button
            onClick={() => { setSelectedFile(null); setFilePreview(null); }}
            style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.75rem', fontWeight: '600' }}
          >
            Remove
          </button>
        </div>
      )}

      {/* Emoji Picker Popover */}
      {showEmojiPicker && (
        <div style={{ margin: '0 1.25rem 0.5rem', padding: '0.625rem', background: '#2f2f2f', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.12)', display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
          {QUICK_REACTIONS.map((emoji) => (
            <button
              key={emoji}
              onClick={() => addEmoji(emoji)}
              style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer', padding: '0.2rem 0.35rem', borderRadius: '6px', transition: 'transform 0.1s' }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'scale(1.25)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'scale(1)'}
            >
              {emoji}
            </button>
          ))}
        </div>
      )}

      {/* Input Composer (ChatGPT Pill Container) */}
      <div style={{ padding: '0 1.25rem 1.25rem', background: '#212121' }}>
        <div style={{ background: '#2f2f2f', borderRadius: '24px', padding: '0.75rem 1.1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', border: '1px solid rgba(255, 255, 255, 0.15)', boxShadow: '0 10px 25px rgba(0, 0, 0, 0.4)', transition: 'border-color 0.15s ease' }}>
          
          <textarea
            ref={textareaRef}
            rows={1}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Message @${contactUsername}...`}
            style={{ width: '100%', background: 'none', border: 'none', color: '#ffffff', fontSize: '0.94rem', resize: 'none', fontFamily: 'var(--font-body)', outline: 'none', maxHeight: '120px' }}
          />

          {/* Composer Footer Bar */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: '0.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              
              {/* Attachment Picker */}
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                style={{ display: 'none' }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                style={{ background: 'none', border: 'none', color: '#b4b4b4', cursor: 'pointer', padding: '0.35rem', borderRadius: '50%', display: 'flex', alignItems: 'center' }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#ffffff'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#b4b4b4'}
                title="Attach Encrypted File"
              >
                <Paperclip size={18} />
              </button>

              {/* Emoji Picker Toggle */}
              <button
                type="button"
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                style={{ background: 'none', border: 'none', color: showEmojiPicker ? '#ffffff' : '#b4b4b4', cursor: 'pointer', padding: '0.35rem', borderRadius: '50%', display: 'flex', alignItems: 'center' }}
                title="Insert Emojis"
              >
                <Smile size={18} />
              </button>
            </div>

            {/* ChatGPT Send Button (Circular icon pill) */}
            <button
              onClick={handleSend}
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                background: (!inputText.trim() && !selectedFile) ? 'rgba(255, 255, 255, 0.15)' : '#ffffff',
                color: (!inputText.trim() && !selectedFile) ? '#8e8e93' : '#0d0d0d',
                border: 'none',
                cursor: (!inputText.trim() && !selectedFile) ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transition: 'all 0.15s ease',
              }}
              disabled={!inputText.trim() && !selectedFile}
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
