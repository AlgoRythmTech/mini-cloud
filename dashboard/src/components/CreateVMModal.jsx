import React, {useState} from 'react'
import Modal from './Modal'
import axios from 'axios'

export default function CreateVMModal({ open, onClose, onCreated }){
  const [name,setName]=useState('')
  const [base,setBase]=useState('algo-ubuntu')
  const [busy,setBusy]=useState(false)
  const [err,setErr]=useState(null)

  async function submit(e){
    e && e.preventDefault()
    setBusy(true); setErr(null)
    try{
      await axios.post('/api/v1/vms/create',{ name, base })
      setName('')
      setBase('algo-ubuntu')
      onCreated && onCreated()
      onClose && onClose()
    }catch(e){ setErr(e.response?.data?.error || e.message) }
    setBusy(false)
  }

  return (
    <Modal open={open} title="Create Virtual Machine" onClose={onClose}>
      <form onSubmit={submit} style={{display:'grid',gap:8}}>
        <label className="small">Name</label>
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="vm-name" required />
        <label className="small">Template</label>
        <select value={base} onChange={e=>setBase(e.target.value)}>
          <option value="algo-ubuntu">algo-ubuntu (template)</option>
          <option value="Ubuntu 20">Ubuntu 20</option>
        </select>
        {err && <div className="small" style={{color:'#9b1c1c'}}>{String(err)}</div>}
        <div style={{display:'flex',gap:8,justifyContent:'flex-end'}}>
          <button className="btn" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy || !name} type="submit">{busy? 'Creating…':'Create VM'}</button>
        </div>
      </form>
    </Modal>
  )
}
