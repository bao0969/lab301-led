import { useEffect, useRef, useState } from "react";

function useInterval(fn, ms) {
  const fnRef = useRef(fn);
  useEffect(() => { fnRef.current = fn; }, [fn]);
  useEffect(() => {
    if (ms == null) return;
    const id = setInterval(() => fnRef.current?.(), ms);
    return () => clearInterval(id);
  }, [ms]);
}

export default function App() {
  // --- STATE MANAGEMENT ---
  const [baseUrl, setBaseUrl] = useState("http://10.189.243.50:8080");
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(false);
  
  const [name, setName] = useState("");
  const [topic, setTopic] = useState("/device/led1/cmd");

  const [telemetry, setTelemetry] = useState([]);
  const [teleId, setTeleId] = useState("");
  const [teleOn, setTeleOn] = useState(false);
  
  const [latestDHT, setLatestDHT] = useState({ temp: null, humid: null });

  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  // --- API LOGIC ---
  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2500);
  };

  const api = {
    url: (p) => `${baseUrl}${p}`,
    async listDevices() {
      const r = await fetch(this.url("/devices"));
      if (!r.ok) throw new Error(`GET /devices ${r.status}`);
      return r.json();
    },
    async createDevice(name, topic) {
      const r = await fetch(this.url("/devices"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, topic }),
      });
      if (!r.ok) throw new Error(await r.text());
      return r.json();
    },
    async controlDevice(id, cmd) {
      const r = await fetch(this.url(`/devices/${id}/control`), {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: cmd,
      });
      const t = await r.text();
      if (!r.ok) throw new Error(t);
      return t;
    },
    async getTelemetry(id) {
      const r = await fetch(this.url(`/telemetry/${id}`));
      if (!r.ok) throw new Error(`GET /telemetry/${id} ${r.status}`);
      return r.json();
    },
  };

  // --- ASYNC FUNCTIONS ---
  async function loadDevices() {
    try {
      setLoading(true);
      setDevices(await api.listDevices());
    } catch (e) {
      showToast(`Lỗi tải devices: ${e.message || e}`);
    } finally {
      setLoading(false);
    }
  }

  async function createDevice() {
    if (!name.trim() || !topic.trim()) return showToast("Nhập tên & topic");
    try {
      const d = await api.createDevice(name.trim(), topic.trim());
      showToast(`Đã tạo device #${d.id}`);
      setName("");
      loadDevices();
    } catch (e) {
      showToast(`Tạo thất bại: ${e.message || e}`);
    }
  }

  async function sendCmd(id, cmd) {
    try {
      const res = await api.controlDevice(id, cmd);
      showToast(res);
    } catch (e) {
      showToast(`Gửi lệnh lỗi: ${e.message || e}`);
    }
  }

  async function fetchTelemetryOnce() {
    const id = parseInt(teleId, 10);
    if (!id) return;
    try {
      const arr = await api.getTelemetry(id);
      const reversedArr = [...arr].reverse();
      setTelemetry(reversedArr);

      const dhtData = reversedArr.find(t => t.payload.includes("nhiet_do") && t.payload.includes("do_am"));
      if (dhtData) {
        try {
          const parsed = JSON.parse(dhtData.payload);
          setLatestDHT({ temp: parsed.nhiet_do, humid: parsed.do_am });
        } catch (parseError) {
          console.error("Lỗi parse JSON từ telemetry:", parseError);
        }
      }
    } catch (e) {
        showToast(`Lỗi telemetry: ${e.message || e}`);
        setTeleOn(false);
    }
  }

  // --- EFFECTS ---
  useEffect(() => { loadDevices(); }, []);
  useEffect(() => { 
    if (teleOn) {
      fetchTelemetryOnce(); 
    } else {
      setLatestDHT({ temp: null, humid: null });
    }
  }, [teleOn, teleId]);
  useInterval(() => { if (teleOn) fetchTelemetryOnce(); }, teleOn ? 3000 : null);

  const handleMonitorClick = (id) => {
    setTeleId(String(id));
    setTeleOn(true);
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@500&family=Inter:wght@400;500;600&display=swap');
        
        :root {
          --primary-blue: #3b82f6; --accent-red: #ef4444; --accent-green: #22c55e;
          --bg-dark: #111827; --bg-light: #1f2937; --border-color: #374151;
          --text-primary: #e5e7eb; --text-secondary: #9ca3af;
        }
        
        * { box-sizing: border-box; margin: 0; padding: 0; }
        
        body {
          background: var(--bg-dark); color: var(--text-primary);
          font-family: 'Inter', sans-serif; min-height: 100vh; font-size: 16px;
        }

        .app-wrapper { min-height: 100vh; }
        .navbar {
          position: sticky; top: 0; z-index: 100;
          background: rgba(31, 41, 55, 0.8); backdrop-filter: blur(12px);
          border-bottom: 1px solid var(--border-color);
        }
        .navbar-content {
          max-width: 1400px; margin: 0 auto; padding: 1rem 2rem;
          display: flex; justify-content: space-between; align-items: center; gap: 2rem;
        }
        .container { max-width: 1400px; margin: 0 auto; padding: 2.5rem; }
        .grid { display: grid; gap: 2.5rem; grid-template-columns: 1fr 1fr; }
        .panel {
          background: var(--bg-light); border: 1px solid var(--border-color);
          border-radius: 12px; display: flex; flex-direction: column;
        }
        .panel-header {
          padding: 1.25rem 1.5rem; border-bottom: 1px solid var(--border-color);
        }
        .panel-header h2 { font-family: 'Orbitron', sans-serif; font-size: 1.1rem; letter-spacing: 1px; }
        .panel-body { padding: 1.5rem; flex-grow: 1; }

        .brand { display: flex; align-items: center; gap: 1rem; }
        .brand h1 { font-family: 'Orbitron', sans-serif; font-size: 1.5rem; }
        .form-grid { display: grid; gap: 1rem; margin-bottom: 1.5rem; }
        .field { display: flex; flex-direction: column; gap: 0.5rem; }
        .field label { color: var(--text-secondary); font-size: 0.875rem; font-weight: 500; }
        input {
          padding: 0.75rem 1rem; background: var(--bg-dark);
          border: 1px solid var(--border-color); border-radius: 8px;
          color: var(--text-primary); font-family: 'Inter', sans-serif;
          font-size: 1rem; transition: all 0.2s ease;
        }
        input:focus {
          outline: none; border-color: var(--primary-blue);
          box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.4);
        }
        .btn-row { display: flex; gap: 0.75rem; flex-wrap: wrap; }
        button {
          padding: 0.75rem 1.5rem; border-radius: 8px; font-size: 0.875rem;
          font-weight: 600; cursor: pointer; transition: all 0.2s ease;
          border: 1px solid transparent;
        }
        .btn-blue { background: var(--primary-blue); color: white; }
        .btn-blue:hover { background: #60a5fa; }
        .btn-red { background: var(--accent-red); color: white; }
        .btn-red:hover { background: #f87171; }
        .btn-green { background: var(--accent-green); color: white; }
        .btn-green:hover { background: #4ade80; }
        .btn-outline {
          background: transparent; border-color: var(--border-color); color: var(--text-primary);
        }
        .btn-outline:hover { background: var(--border-color); }
        .btn-sm { padding: 0.5rem 1rem; font-size: 0.8rem; }

        .table-container { margin-top: 1.5rem; border: 1px solid var(--border-color); border-radius: 8px; overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; }
        thead { background: #2a3a4e; }
        th {
          padding: 0.75rem 1.25rem; font-size: 0.75rem; text-transform: uppercase;
          color: var(--text-secondary); letter-spacing: 0.5px; text-align: left;
        }
        td { padding: 1rem 1.25rem; border-top: 1px solid var(--border-color); vertical-align: middle; }
        .topic-code {
          background: #2a3a4e; color: var(--text-secondary);
          padding: 0.25rem 0.5rem; border-radius: 4px; font-size: 0.8rem;
          font-family: monospace;
        }
        
        .status-badge { display: inline-block; padding: 0.25rem 0.75rem; border-radius: 99px; font-size: 0.75rem; font-weight: 600; }
        .status-on { background: rgba(34, 197, 94, 0.2); color: #4ade80; }
        .status-off { background: rgba(239, 68, 68, 0.2); color: #f87171; }
        .status-info { background: rgba(59, 130, 246, 0.2); color: #60a5fa; }
        
        .toast {
          position: fixed; bottom: 1.5rem; right: 1.5rem; background: var(--bg-light);
          color: var(--text-primary); padding: 1rem 1.5rem; border-radius: 8px;
          font-weight: 600; z-index: 1000; border: 1px solid var(--border-color);
          box-shadow: 0 4px 20px rgba(0,0,0,0.3);
        }
        .loading, .empty { text-align: center; padding: 3rem; color: var(--text-secondary); }
        
        .dht-display {
          display: grid; grid-template-columns: 1fr 1fr; gap: 1rem;
          margin-bottom: 1.5rem; text-align: center;
        }
        .dht-card {
          background: var(--bg-dark); padding: 1.5rem 1rem;
          border-radius: 8px; border: 1px solid var(--border-color);
        }
        .dht-card-label { font-size: 0.875rem; font-weight: 500; color: var(--text-secondary); margin-bottom: 0.5rem; }
        .dht-card-value { font-family: 'Orbitron', sans-serif; font-size: 2.5rem; font-weight: 500; line-height: 1; }
        .dht-card-value span { font-size: 1.25rem; color: var(--text-secondary); }
        
        @media (max-width: 1024px) {
          .grid { grid-template-columns: 1fr; }
          .container { padding: 1.5rem; }
        }
      `}</style>

      <div className="app-wrapper">
        <nav className="navbar">
          <div className="navbar-content">
            <div className="brand"><h1>IoT Dashboard</h1></div>
            <div className="navbar-actions">
              <input value={baseUrl} onChange={(e) => setBaseUrl(e.target.value)} placeholder="Server URL" style={{ minWidth: '280px' }} />
              <button className="btn-outline" onClick={loadDevices}>Sync</button>
            </div>
          </div>
        </nav>

        <div className="container">
          <div className="grid">
            <section className="panel">
              <div className="panel-header"><h2>Device Registry</h2></div>
              <div className="panel-body">
                <div className="form-grid">
                  <div className="field">
                    <label>Device Name</label>
                    <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Living Room LED" />
                  </div>
                  <div className="field">
                    <label>MQTT Topic</label>
                    <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., /devices/led1/cmd" />
                  </div>
                </div>
                <div className="btn-row"><button className="btn-blue" onClick={createDevice}>+ Create Device</button></div>
                <div className="table-container">
                  <table>
                    <thead>
                      {/* --- RE-ADDED COLUMNS --- */}
                      <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Topic</th>
                        <th>Controls</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loading && (<tr><td colSpan="4" className="loading">Loading...</td></tr>)}
                      {!loading && devices.length === 0 && (<tr><td colSpan="4" className="empty">No devices found.</td></tr>)}
                      {devices.map((d) => (
                        <tr key={d.id}>
                          <td>#{d.id}</td>
                          <td>{d.name}</td>
                          <td><span className="topic-code">{d.topic}</span></td>
                          <td>
                            {/* --- RE-ADDED BUTTONS --- */}
                            <div className="btn-row">
                              <button className="btn-green btn-sm" onClick={() => sendCmd(d.id, "ON")}>On</button>
                              <button className="btn-red btn-sm" onClick={() => sendCmd(d.id, "OFF")}>Off</button>
                              <button className="btn-outline btn-sm" onClick={() => handleMonitorClick(d.id)}>Monitor</button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>

            <section className="panel">
              <div className="panel-header"><h2>Telemetry Stream</h2></div>
              <div className="panel-body">
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-end', marginBottom: '1.5rem' }}>
                  <div className="field" style={{ flex: 1 }}>
                    <label>Device ID</label>
                    <input value={teleId} onChange={(e) => setTeleId(e.target.value)} placeholder="Enter ID to monitor" />
                  </div>
                  <button className={teleOn ? "btn-red" : "btn-blue"} onClick={() => setTeleOn(!teleOn)}>
                    {teleOn ? 'Stop' : 'Start'}
                  </button>
                </div>

                <div className="dht-display">
                  <div className="dht-card">
                    <div className="dht-card-label">Nhiệt độ</div>
                    <div className="dht-card-value">
                      {latestDHT.temp !== null ? latestDHT.temp.toFixed(1) : '- -'}<span>°C</span>
                    </div>
                  </div>
                  <div className="dht-card">
                    <div className="dht-card-label">Độ ẩm</div>
                    <div className="dht-card-value">
                      {latestDHT.humid !== null ? latestDHT.humid.toFixed(1) : '- -'}<span>%</span>
                    </div>
                  </div>
                </div>
                
                <div className="table-container">
                  <table>
                    <thead>
                      <tr><th>Log ID</th><th>Payload</th><th>Timestamp</th></tr>
                    </thead>
                    <tbody>
                      {telemetry.length === 0 && (<tr><td colSpan="3" className="empty">No telemetry data.</td></tr>)}
                      {telemetry.map((t) => (
                        <tr key={t.id}>
                          <td>#{t.id}</td>
                          <td>
                            <span className={`status-badge ${
                              t.payload === "ON" ? "status-on" :
                              t.payload === "OFF" ? "status-off" : "status-info"
                            }`}>
                              {t.payload}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                            {t.timestamp ? new Date(t.timestamp).toLocaleString('vi-VN') : "N/A"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </div>
        </div>

        {toast && <div className="toast">{toast}</div>}
      </div>
    </>
  );
}