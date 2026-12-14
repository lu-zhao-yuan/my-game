'use strict';

// Unified P2P DataChannel Transport:
// 1. Primary: PeerJS (short room code + one-click invite link, works out of the box on GitHub Pages)
// 2. Fallback: Pure Serverless WebRTC (copy/paste Offer & Answer, zero external signaling server needed)

const P2P_PREFIX = 'westcrown-p2p-v1-';
const P2P_ICE = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' }
];

function randomRoomCode() {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let out = '';
  const buf = new Uint8Array(6);
  if (crypto?.getRandomValues) crypto.getRandomValues(buf);
  else for (let i = 0; i < 6; i++) buf[i] = Math.floor(Math.random() * 256);
  for (let i = 0; i < 6; i++) out += alphabet[buf[i] % alphabet.length];
  return 'WC-' + out;
}

function normalizeRoomCode(input) {
  let raw = String(input || '').trim();
  if (!raw) return '';
  try {
    if (/^https?:\/\//i.test(raw)) {
      const u = new URL(raw);
      raw = u.searchParams.get('room') || raw;
    }
  } catch {}
  raw = raw.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (!raw.startsWith('WC-') && raw.length === 6) raw = 'WC-' + raw;
  return raw;
}

function encodeSignal(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

function decodeSignal(str) {
  const clean = String(str || '').trim().replace(/\s+/g, '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes));
}

function waitIceComplete(pc, timeoutMs = 2800) {
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise(resolve => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      pc.removeEventListener('icegatheringstatechange', onState);
      pc.removeEventListener('icecandidate', onCand);
      resolve();
    };
    const onState = () => { if (pc.iceGatheringState === 'complete') finish(); };
    const onCand = e => { if (!e.candidate) finish(); };
    pc.addEventListener('icegatheringstatechange', onState);
    pc.addEventListener('icecandidate', onCand);
    setTimeout(finish, timeoutMs);
  });
}

class P2PTransport {
  constructor({ onStatus, onMessage, onOpen, onClose, onError } = {}) {
    this.cb = { onStatus, onMessage, onOpen, onClose, onError };
    this.mode = null;      // 'peerjs' | 'manual'
    this.role = null;      // 'host' | 'guest'
    this.code = '';
    this.peer = null;
    this.conn = null;
    this.pc = null;
    this.dc = null;
    this.status = 'idle';
    this.heartbeatTimer = null;
    this.lastPong = 0;
  }

  setStatus(status, detail = '') {
    this.status = status;
    this.cb.onStatus?.(status, detail);
  }

  isConnected() {
    if (this.mode === 'peerjs') return !!(this.conn && this.conn.open);
    if (this.mode === 'manual') return !!(this.dc && this.dc.readyState === 'open');
    return false;
  }

  inviteUrl() {
    if (!this.code) return '';
    const u = new URL(location.href);
    u.searchParams.set('room', this.code);
    return u.href;
  }

  destroy() {
    this.stopHeartbeat();
    try { this.conn?.close(); } catch {}
    try { this.peer?.destroy(); } catch {}
    try { this.dc?.close(); } catch {}
    try { this.pc?.close(); } catch {}
    this.conn = null;
    this.peer = null;
    this.dc = null;
    this.pc = null;
    this.mode = null;
    this.role = null;
    this.code = '';
    this.setStatus('idle', '');
  }

  startHeartbeat() {
    this.stopHeartbeat();
    this.lastPong = Date.now();
    this.heartbeatTimer = setInterval(() => {
      if (!this.isConnected()) return;
      this.send({ type: '_ping', t: Date.now() });
    }, 5000);
  }

  stopHeartbeat() {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  handleIncoming(raw) {
    let msg = raw;
    if (typeof raw === 'string') {
      try { msg = JSON.parse(raw); } catch { return; }
    }
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === '_ping') {
      this.send({ type: '_pong', t: msg.t });
      return;
    }
    if (msg.type === '_pong') {
      this.lastPong = Date.now();
      return;
    }
    this.cb.onMessage?.(msg);
  }

  send(obj) {
    if (!this.isConnected()) return false;
    try {
      if (this.mode === 'peerjs') {
        this.conn.send(obj);
      } else if (this.mode === 'manual') {
        this.dc.send(JSON.stringify(obj));
      }
      return true;
    } catch (err) {
      this.cb.onError?.('傳送資料失敗：' + (err?.message || err));
      return false;
    }
  }

  // ===== PeerJS Mode =====
  ensurePeerJs() {
    if (typeof window.Peer !== 'function') {
      throw new Error('PeerJS 程式庫尚未載入（可能離線或被網路封鎖），請改用「手動交換連線碼」分頁進行純 WebRTC 連線。');
    }
  }

  createRoom(customCode = '') {
    this.destroy();
    this.ensurePeerJs();
    this.mode = 'peerjs';
    this.role = 'host';
    this.code = normalizeRoomCode(customCode) || randomRoomCode();
    const peerId = P2P_PREFIX + this.code;
    this.setStatus('connecting', '正在建立房間 ' + this.code + '…');

    return new Promise((resolve, reject) => {
      let settled = false;
      const peer = new window.Peer(peerId, {
        debug: 1,
        config: { iceServers: P2P_ICE }
      });
      this.peer = peer;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          this.setStatus('error', '連線至信令伺服器逾時，請重試或改用手動交換連線碼。');
          reject(new Error('建立房間逾時'));
        }
      }, 12000);

      peer.on('open', () => {
        clearTimeout(timer);
        if (!settled) {
          settled = true;
          this.setStatus('waiting', '房間已建立，等待對手加入…');
          resolve({ code: this.code, url: this.inviteUrl() });
        }
      });

      peer.on('connection', conn => {
        if (this.conn && this.conn.open) {
          conn.on('open', () => {
            try { conn.send({ type: 'roomFull' }); } catch {}
            setTimeout(() => conn.close(), 200);
          });
          return;
        }
        this.attachPeerConn(conn);
      });

      peer.on('disconnected', () => {
        if (this.status !== 'connected') {
          this.setStatus('connecting', '信令伺服器暫時斷線，嘗試重連…');
        }
        try { peer.reconnect(); } catch {}
      });

      peer.on('error', err => {
        clearTimeout(timer);
        const type = err?.type || '';
        let msg = 'P2P 連線發生錯誤：' + (err?.message || type || '未知錯誤');
        if (type === 'unavailable-id') msg = '房號重複，請重新點擊建立房間。';
        else if (type === 'network' || type === 'server-error') msg = '無法連上公共信令伺服器，建議改用「手動交換連線碼」備援連線。';
        this.setStatus('error', msg);
        this.cb.onError?.(msg);
        if (!settled) {
          settled = true;
          reject(new Error(msg));
        }
      });
    });
  }

  joinRoom(inputCode) {
    this.destroy();
    this.ensurePeerJs();
    const code = normalizeRoomCode(inputCode);
    if (!code) return Promise.reject(new Error('請輸入有效的房號（例如 WC-7K9M2P）。'));
    this.mode = 'peerjs';
    this.role = 'guest';
    this.code = code;
    const hostPeerId = P2P_PREFIX + code;
    this.setStatus('connecting', '正在連線至房間 ' + code + '…');

    return new Promise((resolve, reject) => {
      let settled = false;
      const peer = new window.Peer(undefined, {
        debug: 1,
        config: { iceServers: P2P_ICE }
      });
      this.peer = peer;

      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          const msg = '加入房間逾時：請確認房號正確、房主仍在線，或改用「手動交換連線碼」。';
          this.setStatus('error', msg);
          reject(new Error(msg));
        }
      }, 14000);

      peer.on('open', () => {
        const conn = peer.connect(hostPeerId, { reliable: true, serialization: 'json' });
        this.attachPeerConn(conn, () => {
          clearTimeout(timer);
          if (!settled) {
            settled = true;
            resolve({ code });
          }
        });
      });

      peer.on('error', err => {
        clearTimeout(timer);
        const type = err?.type || '';
        let msg = '無法連線至房間：' + (err?.message || type || '未知錯誤');
        if (type === 'peer-unavailable') msg = '找不到房間 ' + code + '，請確認房號是否正確或房主是否已關閉分頁。';
        else if (type === 'network' || type === 'server-error') msg = '無法連上公共信令伺服器，建議改用「手動交換連線碼」。';
        this.setStatus('error', msg);
        this.cb.onError?.(msg);
        if (!settled) {
          settled = true;
          reject(new Error(msg));
        }
      });
    });
  }

  attachPeerConn(conn, onFirstOpen) {
    this.conn = conn;
    conn.on('open', () => {
      this.setStatus('connected', 'P2P 已連線（房間 ' + this.code + '）');
      this.startHeartbeat();
      onFirstOpen?.();
      this.cb.onOpen?.();
    });
    conn.on('data', data => this.handleIncoming(data));
    conn.on('close', () => {
      if (this.conn !== conn) return;
      this.stopHeartbeat();
      this.setStatus('disconnected', this.role === 'host' ? '對手已斷線，等待對手以原房號重連…' : '與房主失去連線，可嘗試重新加入原房號。');
      this.cb.onClose?.();
    });
    conn.on('error', err => {
      const msg = '資料通道錯誤：' + (err?.message || err);
      this.cb.onError?.(msg);
    });
  }

  // ===== Pure Serverless WebRTC Manual Fallback =====
  async createManualOffer() {
    this.destroy();
    this.mode = 'manual';
    this.role = 'host';
    this.code = 'MANUAL';
    this.setStatus('connecting', '正在生成本地 WebRTC 邀請碼…');
    const pc = new RTCPeerConnection({ iceServers: P2P_ICE });
    this.pc = pc;
    const dc = pc.createDataChannel('westcrown', { ordered: true });
    this.attachManualChannel(dc);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitIceComplete(pc);
    this.setStatus('waiting', '邀請碼已產生，請傳給對手並貼回對方的回應碼。');
    return encodeSignal({ sdp: pc.localDescription });
  }

  async acceptManualOffer(offerStr) {
    this.destroy();
    this.mode = 'manual';
    this.role = 'guest';
    this.code = 'MANUAL';
    const data = decodeSignal(offerStr);
    if (!data?.sdp || data.sdp.type !== 'offer') throw new Error('邀請碼格式不正確，請確認已完整複製房主的邀請碼。');
    this.setStatus('connecting', '正在解析邀請碼並生成回應碼…');
    const pc = new RTCPeerConnection({ iceServers: P2P_ICE });
    this.pc = pc;
    pc.ondatachannel = e => this.attachManualChannel(e.channel);
    await pc.setRemoteDescription(data.sdp);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await waitIceComplete(pc);
    this.setStatus('waiting', '回應碼已產生，請傳回給房主貼上以建立連線。');
    return encodeSignal({ sdp: pc.localDescription });
  }

  async acceptManualAnswer(answerStr) {
    if (this.mode !== 'manual' || !this.pc) throw new Error('請先產生房主邀請碼。');
    const data = decodeSignal(answerStr);
    if (!data?.sdp || data.sdp.type !== 'answer') throw new Error('回應碼格式不正確，請確認已完整複製對手的回應碼。');
    await this.pc.setRemoteDescription(data.sdp);
    this.setStatus('connecting', '正在完成 P2P 握手…');
  }

  attachManualChannel(dc) {
    this.dc = dc;
    dc.onopen = () => {
      this.setStatus('connected', '純 WebRTC P2P 已直連');
      this.startHeartbeat();
      this.cb.onOpen?.();
    };
    dc.onmessage = e => this.handleIncoming(e.data);
    dc.onclose = () => {
      this.stopHeartbeat();
      this.setStatus('disconnected', 'P2P 直連已中斷。');
      this.cb.onClose?.();
    };
    dc.onerror = () => {
      this.cb.onError?.('WebRTC 通道發生錯誤。');
    };
  }
}

window.P2PTransport = P2PTransport;
window.normalizeRoomCode = normalizeRoomCode;
