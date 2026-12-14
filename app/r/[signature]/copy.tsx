'use client';
import { useState } from 'react';

export default function CopyLink() {
  const [message, setMessage] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setMessage('Receipt link copied.');
    } catch {
      setMessage('Could not copy. Copy the address from your browser.');
    }
  }
  return (
    <div>
      <button onClick={copy} className="pill">
        Copy receipt link
      </button>
      <span role="status" className="block text-sm">
        {message}
      </span>
    </div>
  );
}
