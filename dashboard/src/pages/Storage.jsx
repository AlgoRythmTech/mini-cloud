import React, {useEffect, useState, useRef} from 'react'
import axios from 'axios'
import Skeleton from '../components/Skeleton'

export default function Storage(){
  const [buckets, setBuckets] = useState([])
  const [selected, setSelected] = useState(null)
  const [objects, setObjects] = useState([])
  const [loading, setLoading] = useState(false)
  const dropRef = useRef()

  async function loadBuckets(){
    try{ const r = await axios.get('/api/v1/storage/buckets'); setBuckets(r.data || []) }catch(e){ setBuckets([]) }
  }

  async function loadObjects(bucket){
    if (!bucket) return setObjects([])
    setLoading(true)
    try{ const r = await axios.get(`/api/v1/storage/${encodeURIComponent(bucket)}/objects`); setObjects(r.data || []) }catch(e){ setObjects([]) }
    setLoading(false)
  }

  useEffect(()=>{ loadBuckets() },[])

  useEffect(()=>{ loadObjects(selected) },[selected])

  async function uploadFile(file){
    if (!selected) return alert('Select a bucket first')
    try{
      const r = await axios.get(`/api/v1/storage/${encodeURIComponent(selected)}/presign-upload`, { params:{ object: file.name } })
      const url = r.data?.url
      if (!url) throw new Error('no presigned url')
      // upload directly
      await fetch(url, { method: 'PUT', body: file })
      await loadObjects(selected)
    }catch(e){ alert(e.response?.data?.error || e.message) }
  }

  function onDrop(e){ e.preventDefault(); const f = e.dataTransfer.files; if (f && f[0]) uploadFile(f[0]) }

  return (
    <div>
      <div className="card" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <div>
          <h3>Storage</h3>
          <div className="small">Buckets and object browser. Drag files onto the object list to upload.</div>
        </div>
        <div style={{display:'flex',gap:8}}>
          <button className="btn" onClick={loadBuckets}>Refresh</button>
        </div>
      </div>

      <div style={{display:'flex',gap:16}}>
        <div style={{width:260}}>
          <div className="card">
            <h4>Buckets</h4>
            {buckets.length===0 ? <div className="small">No buckets</div> : buckets.map(b=> (
              <div key={b.name} style={{padding:8,cursor:'pointer'}} onClick={()=>setSelected(b.name)} className={selected===b.name? 'active':''}>{b.name}</div>
            ))}
          </div>
        </div>

        <div style={{flex:1}}>
          <div className="card" onDrop={onDrop} onDragOver={e=>e.preventDefault()} ref={dropRef}>
            <h4>Objects in {selected || '(select bucket)'}</h4>
            {loading ? <Skeleton lines={5} height={18}/> : (
              <div>
                {objects.length===0 && <div className="small">No objects</div>}
                {objects.map(o=> (
                  <div key={o.name} style={{display:'flex',justifyContent:'space-between',padding:'8px 6px',borderBottom:'1px solid var(--card-border)'}}>
                    <div>
                      <div style={{fontWeight:600}}>{o.name}</div>
                      <div className="small">{o.size} bytes</div>
                    </div>
                    <div style={{display:'flex',gap:8}}>
                      <a className="btn" href={`http://${process.env.PUBLIC_HOST || 'localhost'}:${process.env.MINIO_PORT || 9000}/${selected}/${encodeURIComponent(o.name)}`} target="_blank" rel="noreferrer">Open</a>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="small" style={{marginTop:6}}>Tip: drag a file onto the objects card to upload to the selected bucket.</div>
        </div>
      </div>
    </div>
  )
}
import React, {useEffect, useState} from 'react'
import axios from 'axios'

export default function Storage(){
  const [buckets,setBuckets]=useState([])
  const [name,setName]=useState('')

  async function load(){
    try{ const r=await axios.get('/api/v1/storage/buckets'); setBuckets(r.data || []) }catch(e){ setBuckets([]) }
  }

  useEffect(()=>{ load() },[])

  async function create(){ if(!name) return; await axios.post('/api/v1/storage/buckets',{name}); setName(''); load() }

  return (
    <div>
      <h3>Object Storage (MinIO)</h3>
      <div className="card">
        <div style={{display:'flex',gap:8,alignItems:'center'}}>
          <input placeholder="bucket-name" value={name} onChange={e=>setName(e.target.value)} />
          <button onClick={create}>Create Bucket</button>
        </div>
      </div>
      <div>
        {buckets.length===0 && <div className="small">No buckets</div>}
        {buckets.map(b=> (
          <div className="card" key={b.name} style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div>
              <div style={{fontWeight:600}}>{b.name}</div>
              <div className="small">Created: {b.creationDate||'unknown'}</div>
            </div>
            <div>
              <a href="#" onClick={()=>{ alert('Use SDK to generate presigned urls or open MinIO console at configured host') }}>Manage</a>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
