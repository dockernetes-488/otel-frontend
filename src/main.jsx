import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { tracer } from './telemetry';
import './style.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080';

function App() {
  const [orderId, setOrderId] = useState('1001');
  const [status, setStatus] = useState('Ready');
  const [busy, setBusy] = useState(false);

  async function runAction(actionName, request) {
    const span = tracer.startSpan(`ui.${actionName}`, {
      attributes: { 'ui.action': actionName, 'app.component': 'OrderDashboard' }
    });
    setBusy(true);
    setStatus(`${actionName} running…`);
    try {
      await request();
      span.setStatus({ code: 1 });
      setStatus(`${actionName} completed. See browser console for response.`);
    } catch (error) {
      span.recordException(error);
      span.setStatus({ code: 2, message: error.message });
      setStatus(`Failed: ${error.message}`);
    } finally {
      span.end();
      setBusy(false);
    }
  }

  function health() {
    return runAction('backend.health-check', async () => {
      const res = await fetch(`${API_URL}/actuator/health`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      console.log('Health response:', await res.json());
    });
  }

  function fetchOrder() {
    return runAction('order.fetch', async () => {
      // Change this route to match your Spring Boot API.
      const res = await fetch(`${API_URL}/api/orders/${encodeURIComponent(orderId)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      console.log('Order response:', await res.json());
    });
  }

  function createOrder() {
    return runAction('order.create', async () => {
      // Demo request body; adapt to your backend's DTO.
      const res = await fetch(`${API_URL}/api/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: orderId, item: 'Demo product', quantity: 1 })
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      console.log('Create response:', await res.json());
    });
  }

  return <main className="wrap">
    <header className="hero">
      <div className="tag">REACT FRONTEND · OPENTELEMETRY</div>
      <h1>OrderFlow</h1>
      <p>Browser traces, UI spans, and instrumented backend API calls.</p>
      <div className="chips"><span>order-frontend</span><span>OTLP HTTP</span><span>W3C Trace Context</span></div>
    </header>
    <section className="card">
      <h2>Order operations</h2>
      <label htmlFor="orderId">Order ID</label>
      <input id="orderId" value={orderId} onChange={e => setOrderId(e.target.value)} />
      <div className="buttons">
        <button disabled={busy} onClick={health}>Backend health</button>
        <button disabled={busy} onClick={fetchOrder}>Fetch order</button>
        <button className="primary" disabled={busy} onClick={createOrder}>Create demo order</button>
      </div>
      <div className="status"><strong>Status</strong><p>{status}</p></div>
      <small>API URL: <code>{API_URL}</code></small>
    </section>
    <section className="card">
      <h2>Telemetry flow</h2>
      <div className="flow"><span>React UI</span><b>→</b><span>OTel SDK</span><b>→</b><span>Collector :4318</span><b>→</b><span>Jaeger</span></div>
      <p>To see end-to-end traces, instrument Spring Boot too and ensure the backend receives the W3C traceparent header.</p>
    </section>
    <footer>Demo project · Avoid sending secrets or personal data as telemetry attributes.</footer>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
