import React, {useEffect, useState} from 'react'
import axios from 'axios'

export default function Deployments(){
  const [list,setList]=useState([])
  const [image,setImage]=useState('nginx:latest')
  const [name,setName]=useState('my-app')
  const [port,setPort]=useState(80)
  const [loading,setLoading]=useState(false)

  async function load(){
    setLoading(true)
    try{ const r=await axios.get('/api/v1/deployments'); setList(r.data || []) }catch(e){ setList([]) }
    setLoading(false)
  }
  useEffect(()=>{ load(); const id=setInterval(load,5000); return ()=>clearInterval(id) },[])

  async function create(){
    try{
      const r = await axios.post('/api/v1/deployments',{ name, image, containerPort: Number(port) })
      alert('Deployed: '+r.data.name+' -> host:'+r.data.hostPort)
      setName(''); setImage('nginx:latest'); setPort(80)
      load()
    }catch(e){ alert(e.response?.data?.error || e.message) }
  }

  async function remove(name){
    if (!confirm('Delete '+name+'?')) return
    try{ await axios.delete(`/api/v1/deployments/${encodeURIComponent(name)}`); load() }catch(e){ alert(e.response?.data?.error || e.message) }
  }

  return (
    <div>
      <div className="card" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div>
          <h3>Deployments</h3>
          <div className="small">Deploy container images to the host (docker must be available).</div>
        </div>
        <div style={{display:'flex',gap:8}}>
          <input value={name} onChange={e=>setName(e.target.value)} placeholder="deployment name" />
          <input value={image} onChange={e=>setImage(e.target.value)} placeholder="image (e.g. nginx:latest)" style={{width:240}} />
          <input value={port} onChange={e=>setPort(e.target.value)} placeholder="container port" style={{width:90}} />
          <button className="btn btn-primary" onClick={create} disabled={!axios.defaults.headers?.common?.['x-api-key']}>Deploy</button>
        </div>
      </div>

      <div className="card">
        {loading ? <div className="small">Loading…</div> : (
          <div>
            {list.length===0 && <div className="small">No deployments</div>}
            {list.map(d=> (
              <div key={d.name} className="card" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                <div>
                  <div style={{fontWeight:700}}>{d.name}</div>
                  <div className="small">{d.image} → host:{d.hostPort} container:{d.containerPort}</div>
                </div>
                <div style={{display:'flex',gap:8}}>
                  <a className="btn" href={`http://localhost:${d.hostPort}`} target="_blank" rel="noreferrer">Open</a>
                  <button className="btn" onClick={()=>remove(d.name)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
