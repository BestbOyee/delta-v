// ══════════════════════════════════════════
//  DELTA-V — MQTT-LITE
//  A very small MQTT 3.1.1 client over WebSocket.
//  Supports connect, subscribe, publish and ping at QoS 0 only.
//  No dependencies. Public brokers need no setup.
// ══════════════════════════════════════════
(function (root) {
  'use strict';

  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  function utf8(text) { return encoder.encode(String(text)); }

  function lengthPrefixed(text) {
    const body = utf8(text);
    const out = new Uint8Array(2 + body.length);
    out[0] = (body.length >> 8) & 255;
    out[1] = body.length & 255;
    out.set(body, 2);
    return out;
  }

  function concat(parts) {
    let size = 0;
    for (const p of parts) size += p.length;
    const out = new Uint8Array(size);
    let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  }

  function variableLength(n) {
    const out = [];
    do {
      let byte = n % 128;
      n = Math.floor(n / 128);
      if (n > 0) byte |= 128;
      out.push(byte);
    } while (n > 0);
    return new Uint8Array(out);
  }

  function build(header, payload) {
    const len = variableLength(payload.length);
    const out = new Uint8Array(1 + len.length + payload.length);
    out[0] = header;
    out.set(len, 1);
    out.set(payload, 1 + len.length);
    return out;
  }

  class MqttLite {
    constructor(options) {
      const opts = options || {};
      this.url = opts.url;
      this.username = opts.username || '';
      this.password = opts.password || '';
      this.clientId = opts.clientId || ('dv-' + Math.random().toString(36).slice(2, 10));
      this.keepalive = opts.keepalive || 30;
      this.onConnect = opts.onConnect || function () {};
      this.onMessage = opts.onMessage || function () {};
      this.onClose = opts.onClose || function () {};
      this.onError = opts.onError || function () {};
      this.onPong = opts.onPong || function () {};
      this.pingSentAt = 0;
      this.rtt = 0;
      this.ws = null;
      this.rx = new Uint8Array(0);
      this.connected = false;
      this.closed = false;
      this.pingTimer = null;
    }

    connect() {
      let ws;
      try {
        ws = new WebSocket(this.url, 'mqtt');
      } catch (err) {
        this.onError(err);
        this.onClose();
        return;
      }
      this.ws = ws;
      ws.binaryType = 'arraybuffer';
      const openTimer = setTimeout(() => {
        if (!this.connected && !this.closed) {
          this.onError(new Error('WebSocket connect timeout'));
          try { ws.close(); } catch (e) { /* ignore */ }
        }
      }, 12000);

      ws.onopen = () => {
        clearTimeout(openTimer);
        this._sendConnect();
      };
      ws.onmessage = event => {
        const data = event.data;
        if (data && typeof data.arrayBuffer === 'function') {
          data.arrayBuffer().then(buf => this._onBytes(new Uint8Array(buf))).catch(err => this.onError(err));
        } else if (data instanceof ArrayBuffer) {
          this._onBytes(new Uint8Array(data));
        } else if (ArrayBuffer.isView(data)) {
          this._onBytes(new Uint8Array(data.buffer, data.byteOffset, data.byteLength));
        }
      };
      ws.onerror = event => this.onError(event);
      ws.onclose = () => {
        clearTimeout(openTimer);
        this._stopPing();
        this.connected = false;
        if (!this.closed) { this.closed = true; this.onClose(); }
      };
    }

    subscribe(topic) {
      if (!this.connected) return false;
      const payload = concat([
        new Uint8Array([0x00, 0x01]), // packet id
        lengthPrefixed(topic),
        new Uint8Array([0x00])        // requested QoS 0
      ]);
      this._send(build(0x82, payload));
      return true;
    }

    publish(topic, text, opts) {
      if (!this.connected) return false;
      const header = (opts && opts.retain) ? 0x31 : 0x30;
      this._send(build(header, concat([lengthPrefixed(topic), utf8(text)])));
      return true;
    }

    end() {
      this.closed = true;
      this._stopPing();
      this.connected = false;
      if (this.ws) {
        try { if (this.ws.readyState === 1) this.ws.send(build(0xE0, new Uint8Array(0))); } catch (e) { /* ignore */ }
        try { this.ws.close(); } catch (e) { /* ignore */ }
      }
      this.ws = null;
    }

    _sendConnect() {
      let flags = 0x02; // clean session
      const payload = [lengthPrefixed(this.clientId)];
      if (this.username) {
        flags |= 0x80;
        payload.push(lengthPrefixed(this.username));
        if (this.password) {
          flags |= 0x40;
          payload.push(lengthPrefixed(this.password));
        }
      }
      const keep = new Uint8Array(2);
      keep[0] = (this.keepalive >> 8) & 255;
      keep[1] = this.keepalive & 255;
      const variable = concat([
        lengthPrefixed('MQTT'),
        new Uint8Array([0x04, flags]),
        keep
      ]);
      this._send(build(0x10, concat([variable].concat(payload))));
    }

    _startPing() {
      this._stopPing();
      this.pingTimer = setInterval(() => {
        if (!this.connected) return;
        this.pingSentAt = (typeof performance !== 'undefined' ? performance.now() : Date.now());
        this._send(build(0xC0, new Uint8Array(0)));
      }, 5000);
    }

    _stopPing() {
      if (this.pingTimer) { clearInterval(this.pingTimer); this.pingTimer = null; }
    }

    _send(bytes) {
      if (!this.ws || this.ws.readyState !== 1) return;
      try { this.ws.send(bytes); } catch (err) { this.onError(err); }
    }

    _onBytes(chunk) {
      const buf = new Uint8Array(this.rx.length + chunk.length);
      buf.set(this.rx, 0);
      buf.set(chunk, this.rx.length);
      this.rx = buf;

      while (this.rx.length >= 2) {
        let multiplier = 1, length = 0, index = 1, byte = 0;
        do {
          if (index >= this.rx.length) return;
          byte = this.rx[index];
          length += (byte & 127) * multiplier;
          multiplier *= 128;
          index++;
          if (multiplier > 128 * 128 * 128) { this._fail('Bad MQTT length'); return; }
        } while (byte & 128);

        const total = index + length;
        if (this.rx.length < total) return;
        const packet = this.rx.subarray(0, total);
        this.rx = this.rx.subarray(total);
        this._onPacket(packet[0], packet.subarray(index));
      }
    }

    _onPacket(header, payload) {
      const type = header >> 4;
      if (type === 2) {
        const code = payload[1];
        if (code !== 0) { this._fail('Broker refused the connection (' + code + ')'); return; }
        this.connected = true;
        this._startPing();
        this.onConnect();
      } else if (type === 13) {
        // PINGRESP: the round trip tells us the link quality.
        if (this.pingSentAt) {
          const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
          this.rtt = Math.max(0, Math.round(now - this.pingSentAt));
          this.pingSentAt = 0;
          this.onPong(this.rtt);
        }
      } else if (type === 3) {
        const topicLen = (payload[0] << 8) | payload[1];
        const topic = decoder.decode(payload.subarray(2, 2 + topicLen));
        let at = 2 + topicLen;
        const qos = (header >> 1) & 3;
        if (qos > 0) at += 2; // packet id
        let text = '';
        try { text = decoder.decode(payload.subarray(at)); } catch (e) { text = ''; }
        this.onMessage(topic, text);
      }
    }

    _fail(message) {
      this.onError(new Error(message));
      this._stopPing();
      this.connected = false;
      if (this.ws) { try { this.ws.close(); } catch (e) { /* ignore */ } }
      if (!this.closed) { this.closed = true; this.onClose(); }
    }
  }

  root.MqttLite = MqttLite;
  if (typeof module !== 'undefined' && module.exports) module.exports = { MqttLite };
})(typeof window !== 'undefined' ? window : globalThis);
