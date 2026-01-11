import React, {useEffect, useState} from 'react'
import axios from 'axios'

export default function Security(){
  const [cfg,setCfg]=useState({})
  const [newHost,setNewHost]=useState('')
  const [newKey,setNewKey]=useState('')

  async function load(){
    try{ const r=await axios.get('/api/v1/config'); setCfg(r.data||{}) }catch(e){ setCfg({}) }
  }
  useEffect(()=>{ load() },[])

  async function save(){
    await axios.post('/api/v1/config',{ PUBLIC_HOST: newHost || undefined, ADMIN_API_KEY: newKey || undefined });
    setNewHost(''); setNewKey(''); load();
  }

  return (
    <div>
      <h3>Security & Config</h3>
      <div className="card">
        <div className="small">PUBLIC_HOST: <strong>{cfg.PUBLIC_HOST||'(not set)'}</strong></div>
        <div className="small">Admin API key present: <strong>{cfg.ADMIN_API_KEY? 'yes': 'no'}</strong></div>
      </div>
      <div className="card">
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          <input placeholder="public host (ex: cloud.example.com)" value={newHost} onChange={e=>setNewHost(e.target.value)} />
          <input placeholder="new admin api key (leave blank to keep)" value={newKey} onChange={e=>setNewKey(e.target.value)} />
          <button onClick={save}>Update Runtime Config</button>
        </div>
      </div>
    </div>
  )
}
