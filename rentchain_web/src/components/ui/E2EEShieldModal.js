import React, { useState } from 'react';
import { ShieldCheck, LockKey, Key, CheckCircle, X, ShieldPlus, ArrowCounterClockwise } from '@phosphor-icons/react';
import { encryptPayload, decryptPayload } from '../../services/e2ee';
import { toast } from 'sonner';

export const E2EEBadge = ({ onClick }) => (
  <button
    onClick={onClick}
    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 text-[11px] font-bold shadow-sm hover:bg-emerald-500/20 transition-all cursor-pointer"
  >
    <LockKey size={13} weight="fill" />
    <span>E2EE Active (AES-256-GCM)</span>
  </button>
);

export const E2EEShieldModal = ({ isOpen, onClose }) => {
  const [testText, setTestText] = useState('Rent agreement signed & verified by tenant (ID: 34567890)');
  const [passphrase, setPassphrase] = useState('rentchain-tenant-device-pass');
  const [encryptedResult, setEncryptedResult] = useState(null);
  const [decryptedResult, setDecryptedResult] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleTestEncrypt = async () => {
    try {
      setLoading(true);
      const pkg = await encryptPayload(testText, passphrase);
      setEncryptedResult(pkg);
      setDecryptedResult(null);
      toast.success('Zero-knowledge payload encrypted on your device');
    } catch (err) {
      toast.error('Encryption failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleTestDecrypt = async () => {
    if (!encryptedResult) return;
    try {
      setLoading(true);
      const plain = await decryptPayload(encryptedResult, passphrase);
      setDecryptedResult(plain);
      toast.success('Payload decrypted locally');
    } catch (err) {
      toast.error('Decryption failed: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md animate-in fade-in">
      <div className="bg-card text-card-foreground border border-border w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden glass-card">
        {/* Header */}
        <div className="px-6 py-4 bg-[#141A17] border-b border-[#222E27] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <LockKey size={18} weight="fill" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-[#F0F5F2]">End-to-End Encryption (E2EE)</h3>
              <p className="text-[11px] text-[#A3C9B6]">Zero-Knowledge Client-Side Vault</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-white/80 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4 text-xs font-sans">
          {/* Security Specs */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-2xl bg-surface-alt border border-border">
              <span className="text-[10px] text-text-secondary uppercase font-bold block mb-0.5">Cipher</span>
              <span className="font-bold text-text-primary text-[11px]">AES-256-GCM</span>
            </div>
            <div className="p-2.5 rounded-2xl bg-surface-alt border border-border">
              <span className="text-[10px] text-text-secondary uppercase font-bold block mb-0.5">Derivation</span>
              <span className="font-bold text-text-primary text-[11px]">PBKDF2-SHA256</span>
            </div>
            <div className="p-2.5 rounded-2xl bg-surface-alt border border-border">
              <span className="text-[10px] text-text-secondary uppercase font-bold block mb-0.5">Iterations</span>
              <span className="font-bold text-text-primary text-[11px]">100,000 Rounds</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-start gap-2.5">
            <ShieldCheck size={18} className="text-emerald-600 shrink-0 mt-0.5" weight="fill" />
            <p className="text-emerald-700 dark:text-emerald-300 text-[11px] leading-relaxed">
              Your messages, identity proofs, and lease agreements are encrypted directly in your browser before being transmitted. Neither the server nor third parties possess the decryption key.
            </p>
          </div>

          {/* Interactive Cryptographic Tester */}
          <div className="space-y-2 pt-1 border-t border-border">
            <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider block">
              Test Plaintext Payload
            </label>
            <input
              type="text"
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              className="w-full h-10 px-3 rounded-xl border border-border bg-surface-alt text-text-primary text-xs outline-none focus:border-primary"
            />
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleTestEncrypt}
              disabled={loading}
              className="flex-1 py-2.5 rounded-xl bg-primary text-white text-xs font-bold shadow-md shadow-primary/20 flex items-center justify-center gap-1.5 active:scale-95 transition-all"
            >
              <LockKey size={14} weight="bold" />
              <span>Encrypt on Device</span>
            </button>

            <button
              onClick={handleTestDecrypt}
              disabled={!encryptedResult || loading}
              className="flex-1 py-2.5 rounded-xl bg-surface-alt border border-border text-text-primary text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-all disabled:opacity-40"
            >
              <Key size={14} weight="bold" />
              <span>Decrypt Locally</span>
            </button>
          </div>

          {/* Encrypted Output Display */}
          {encryptedResult && (
            <div className="space-y-1">
              <span className="text-[10px] text-text-secondary uppercase font-bold block">
                Ciphertext (Stored in Database)
              </span>
              <pre className="p-3 rounded-xl bg-[#0E1210] border border-[#222E27] text-[#A3C9B6] font-mono text-[11px] overflow-x-auto break-all max-h-24">
                {encryptedResult.ciphertext.slice(0, 120)}...
              </pre>
            </div>
          )}

          {/* Decrypted Output Display */}
          {decryptedResult && (
            <div className="p-3 rounded-xl bg-surface-alt border border-border">
              <span className="text-[10px] text-text-secondary uppercase font-bold block mb-0.5">
                Decrypted Output:
              </span>
              <span className="font-bold text-emerald-600 font-mono text-xs">{decryptedResult}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-border bg-surface-alt/40 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-primary text-white text-xs font-bold shadow-md shadow-primary/20"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
