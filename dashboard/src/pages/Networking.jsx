import React, {useEffect, useState} from 'react'
import axios from 'axios'

export default function Networking(){
  const [vms,setVms]=useState([])
  useEffect(()=>{ (async()=>{ try{ const r=await axios.get('/api/v1/vms'); setVms(r.data||[]) }catch(e){ setVms([]) } })() },[])

  return (
    <div>
      <h3>Networking</h3>
      <div className="small">Shows host port mappings (NAT) assigned to VMs.</div>
      <div style={{marginTop:12}}>
        {vms.map(vm=> (
          <div key={vm.name || vm.uuid} className="card" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div>
              <div style={{fontWeight:600}}>{vm.name}</div>
              <div className="small">Host port: {vm.hostPort || '—'}</div>
            </div>
            <div>
              <button onClick={async()=>{ const r=await axios.get(`/api/v1/vms/${encodeURIComponent(vm.name)}/open`); if(r.data?.guacBase) window.open(r.data.guacBase,'_blank') }}>Open in Guacamole</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
