import React, { useEffect, useState, useRef } from 'react'
import axios from 'axios'
import Skeleton from '../components/Skeleton'
import CreateVMModal from '../components/CreateVMModal'

function CreateForm({ onCreated }) {
  const [name, setName] = useState('')
  const [base, setBase] = useState('algo-ubuntu')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    try {
      await axios.post('/api/v1/vms/create', { name, base })
      setMsg('VM created successfully')
      setName('')
      setBase('algo-ubuntu')
      onCreated()
    } catch (e) {
      setMsg(e.response?.data?.error || e.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card">
      <h3>Create Virtual Machine</h3>
      <form onSubmit={submit} className="form-row">
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="VM name"
          required
        />
        <select value={base} onChange={e=>setBase(e.target.value)}>
          <option value="algo-ubuntu">algo-ubuntu (template)</option>
          <option value="Ubuntu 20">Ubuntu 20</option>
        </select>
        <button disabled={busy}>
          {busy ? 'Creating…' : 'Create VM'}
        </button>
      </form>
      {msg && <div className="small">{msg}</div>}
    </div>
  )
}

function toArray(value) {
  if (Array.isArray(value)) return value
  if (Array.isArray(value?.vms)) return value.vms
  if (Array.isArray(value?.data)) return value.data
  if (Array.isArray(value?.items)) return value.items
  return []
}

export default function Overview() {
  const [vms, setVms] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const polling = useRef(null)
  const [buckets, setBuckets] = useState([])
  const [showCreate, setShowCreate] = useState(false)

  async function fetchVMs() {
    setLoading(true)
    setError(null)
    try {
      const r = await axios.get('/api/v1/vms')
      const arr = toArray(r.data)
      // normalize items to have name, uuid and optional hostPort/state
      const normalized = arr.map(item => ({
        name: item.name || item.Name || item.raw || '<unnamed>',
        uuid: item.uuid || item.UUID || item.Id,
        hostPort: item.hostPort || item.host_port || item.hostPortMappings?.[0]?.hostPort,
        state: item.state || item.Status
      }))
      setVms(normalized)
      // fetch buckets concurrently for small dashboard metric
      axios.get('/api/v1/storage/buckets').then(br=>{ setBuckets(br.data || []) }).catch(()=>{})
    } catch (e) {
      console.error('Failed to fetch VMs', e)
      setError(e.response?.data?.error || e.message)
      setVms([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchVMs()
    // start short polling for real-time feel
    polling.current = setInterval(fetchVMs, 3000)
    return ()=> clearInterval(polling.current)
  }, [])

  return (
    <div>
      <div className="card card-hero">
        <div>
          <h3>Overview</h3>
          <div className="small">Polling: {loading ? 'updating…' : 'idle'} • {vms.length} VMs</div>
        </div>
        <div style={{display:'flex',gap:12}}>
          <button className="btn btn-primary" onClick={()=>setShowCreate(true)} disabled={!axios.defaults.headers?.common?.['x-api-key']}>Create VM</button>
          <button className="btn">Deploy App</button>
        </div>
      </div>

      <div className="card">
        <div className="card-grid">
          <div className="card">
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div>
                <div className="small">Virtual Machines</div>
                <div className="metric-hero">{vms.length}</div>
              </div>
              <div className="small">{vms.filter(v=>v.state==='running').length} running</div>
            </div>
          </div>
          <div className="card">
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div>
                <div className="small">Buckets</div>
                <div className="metric-hero">{buckets.length}</div>
              </div>
              <div className="small">storage</div>
            </div>
          </div>
          <div className="card">
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
              <div>
                <div className="small">Active Alerts</div>
                <div className="metric-hero">0</div>
              </div>
              <div className="small">—</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h3>Virtual Machines</h3>

        {error && <div className="small" style={{color:'#9b1c1c',marginBottom:8}}>{String(error)}</div>}

        {loading && <div className="small">Refreshing data…</div>}

        <div>
          {vms.length===0 && !loading && <div className="small">No virtual machines found</div>}
          {loading ? (
            <div style={{display:'grid',gap:8}}>
              <Skeleton lines={3} height={16} />
            </div>
          ) : (
            vms.map(vm=> (
              <div className="vm-row" key={vm.uuid || vm.name}>
                <div style={{display:'flex',flexDirection:'column'}}>
                  <div style={{display:'flex',alignItems:'center',gap:12}}>
                    <strong style={{fontSize:15}}>{vm.name}</strong>
                    <span className={`badge ${vm.state==='running'?'green':'gray'}`}>{vm.state||'unknown'}</span>
                  </div>
                  {vm.uuid && <div className="small">{vm.uuid}</div>}
                  {vm.hostPort && <div className="small">Host: <code>{vm.hostPort}</code></div>}
                </div>
                <div style={{display:'flex',gap:8}}>
                  <button className="btn" disabled={!axios.defaults.headers?.common?.['x-api-key']} onClick={async()=>{ try{ await axios.post(`/api/v1/vms/${encodeURIComponent(vm.name)}/start`); fetchVMs(); }catch(e){alert(e.response?.data?.error||e.message)} }}>
                    Start
                  </button>
                  <button className="btn" disabled={!axios.defaults.headers?.common?.['x-api-key']} onClick={async()=>{ try{ await axios.post(`/api/v1/vms/${encodeURIComponent(vm.name)}/stop`); fetchVMs(); }catch(e){alert(e.response?.data?.error||e.message)} }}>
                    Stop
                  </button>
                  <button className="btn btn-ghost" disabled={!axios.defaults.headers?.common?.['x-api-key']} onClick={async()=>{ try{ const r=await axios.get(`/api/v1/vms/${encodeURIComponent(vm.name)}/open`); if (r.data?.guacBase) window.open(r.data.guacBase, '_blank'); else alert('Guacamole not configured') }catch(e){alert(e.response?.data?.error||e.message)} }}>
                    Open
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <CreateForm onCreated={fetchVMs} />
      <CreateVMModal open={showCreate} onClose={()=>setShowCreate(false)} onCreated={fetchVMs} />
    </div>
  )
}
