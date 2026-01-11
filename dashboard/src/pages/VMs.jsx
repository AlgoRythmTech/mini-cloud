import React, { useEffect, useState } from 'react'
import axios from 'axios'
import Skeleton from '../components/Skeleton'
import Modal from '../components/Modal'

function ActionBtn({children, ...p}){ return <button className="btn btn-primary" {...p}>{children}</button> }

export default function VMs(){
  const [vms, setVms] = useState([])
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState('')
  const [selected, setSelected] = useState(new Set())
  const [modal, setModal] = useState({ open:false, vm: null })
  const [page, setPage] = useState(1)
  const perPage = 8

  async function fetchVMs(){
    setLoading(true)
    try{
      const r = await axios.get('/api/v1/vms')
      setVms(Array.isArray(r.data)? r.data : (r.data?.vms || []))
    }catch(e){ console.error(e); setVms([]) }
    setLoading(false)
  }

  useEffect(()=>{ fetchVMs(); const t=setInterval(fetchVMs,3000); return ()=>clearInterval(t) }, [])

  const filtered = vms.filter(x => !filter || (x.name||x.Name||'').toLowerCase().includes(filter.toLowerCase()))
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage))
  const pageItems = filtered.slice((page-1)*perPage, page*perPage)

  function toggle(id){ const s = new Set(selected); if (s.has(id)) s.delete(id); else s.add(id); setSelected(s) }

  async function bulk(action){
    if (selected.size===0) return alert('Select VMs first')
    try{
      for (const id of Array.from(selected)){
        if (action==='start') await axios.post(`/api/v1/vms/${encodeURIComponent(id)}/start`)
        if (action==='stop') await axios.post(`/api/v1/vms/${encodeURIComponent(id)}/stop`)
      }
      setSelected(new Set())
      fetchVMs()
    }catch(e){ alert(e.response?.data?.error || e.message) }
  }

  async function openVM(vm){
    try{
      const r = await axios.get(`/api/v1/vms/${encodeURIComponent(vm.name)}/open`)
      // if guacBase provided, open it and show details
      setModal({ open:true, vm: { ...vm, openInfo: r.data } })
    }catch(e){ alert(e.response?.data?.error || e.message) }
  }

  return (
    <div>
      <div className="card" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div>
          <h3>Virtual Machines</h3>
          <div className="small">Manage VMs — start, stop, and open in Guacamole.</div>
        </div>
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          <input placeholder="Filter by name" value={filter} onChange={e=>setFilter(e.target.value)} />
          <button className="btn" onClick={()=>fetchVMs()}>Refresh</button>
          <button className="btn btn-primary" onClick={()=>bulk('start')} disabled={!axios.defaults.headers?.common?.['x-api-key']}>Start Selected</button>
          <button className="btn" onClick={()=>bulk('stop')} disabled={!axios.defaults.headers?.common?.['x-api-key']}>Stop Selected</button>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div style={{display:'grid',gap:8}}>
            <Skeleton lines={4} height={18} />
          </div>
        ) : (
          <table style={{width:'100%',borderCollapse:'collapse'}}>
            <thead>
              <tr style={{textAlign:'left',borderBottom:'1px solid var(--card-border)'}}>
                <th style={{padding:'8px 6px'}}><input type="checkbox" onChange={e=>{ if (e.target.checked) setSelected(new Set(vms.map(v=>v.name||v.Name))); else setSelected(new Set()) }} /></th>
                <th>Name</th>
                <th>State</th>
                <th>Host Port</th>
                <th style={{textAlign:'right'}}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map(vm=> (
                <tr key={vm.uuid||vm.name} style={{borderBottom:'1px solid var(--card-border)'}}>
                  <td style={{padding:8}}><input type="checkbox" checked={selected.has(vm.name)} onChange={()=>toggle(vm.name)} /></td>
                  <td style={{padding:8}}>{vm.name}<div className="small">{vm.uuid}</div></td>
                  <td style={{padding:8}}><span className={`badge ${vm.state==='running'?'green':'gray'}`}>{vm.state||'unknown'}</span></td>
                  <td style={{padding:8}}>{vm.hostPort || '-'}</td>
                  <td style={{padding:8,textAlign:'right'}}>
                    <button className="btn" disabled={!axios.defaults.headers?.common?.['x-api-key']} onClick={async()=>{ try{ await axios.post(`/api/v1/vms/${encodeURIComponent(vm.name)}/start`); fetchVMs(); }catch(e){alert(e.response?.data?.error||e.message)} }}>Start</button>
                    <button className="btn" disabled={!axios.defaults.headers?.common?.['x-api-key']} onClick={async()=>{ try{ await axios.post(`/api/v1/vms/${encodeURIComponent(vm.name)}/stop`); fetchVMs(); }catch(e){alert(e.response?.data?.error||e.message)} }}>Stop</button>
                    <button className="btn btn-ghost" onClick={()=>openVM(vm)}>Details / Open</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div style={{marginTop:12}} className="pagination">
          <button className="page-btn" onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page<=1}>Prev</button>
          {Array.from({length:totalPages}).map((_,i)=> (
            <button key={i} className={`page-btn ${page===i+1? 'active':''}`} onClick={()=>setPage(i+1)}>{i+1}</button>
          ))}
          <button className="page-btn" onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page>=totalPages}>Next</button>
        </div>
      </div>

      <Modal open={modal.open} title={modal.vm?.name || 'VM Details'} onClose={()=>setModal({ open:false, vm:null })}>
        {modal.vm ? (
          <div>
            <div style={{display:'flex',gap:12}}>
              <div style={{flex:1}}>
                <div className="small">UUID</div>
                <div style={{marginBottom:8}}>{modal.vm.uuid}</div>
                <div className="small">Host Port</div>
                <div style={{marginBottom:8}}>{modal.vm.openInfo?.hostPort || modal.vm.hostPort || '-'}</div>
                <div className="small">Guacamole</div>
                <div style={{marginBottom:8}}>
                  {modal.vm.openInfo?.guacBase ? (
                    <div>
                      <div className="small">Open Guacamole UI:</div>
                      <div style={{display:'flex',gap:8,marginTop:8}}>
                        <a href={modal.vm.openInfo.guacBase} target="_blank" rel="noreferrer" className="btn">Open Guacamole</a>
                        <button className="btn" onClick={()=>{ navigator.clipboard?.writeText(modal.vm.openInfo.guacBase); alert('Copied') }}>Copy URL</button>
                      </div>
                    </div>
                  ) : <div className="small">Guacamole not configured for this instance.</div>}
                </div>
              </div>
              <div style={{width:260}}>
                <div className="small">State</div>
                <div style={{fontWeight:700,marginBottom:12}}>{modal.vm.state}</div>
                <div style={{display:'flex',flexDirection:'column',gap:8}}>
                  <button className="btn btn-primary" onClick={async()=>{ try{ await axios.post(`/api/v1/vms/${encodeURIComponent(modal.vm.name)}/start`); fetchVMs(); setModal({open:false,vm:null}) }catch(e){alert(e.response?.data?.error||e.message)} }}>Start</button>
                  <button className="btn" onClick={async()=>{ try{ await axios.post(`/api/v1/vms/${encodeURIComponent(modal.vm.name)}/stop`); fetchVMs(); setModal({open:false,vm:null}) }catch(e){alert(e.response?.data?.error||e.message)} }}>Stop</button>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}

