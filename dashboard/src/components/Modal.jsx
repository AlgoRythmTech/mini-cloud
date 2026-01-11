import React from 'react'

export default function Modal({ open, title, onClose, children }){
  if (!open) return null
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(2,6,23,0.5)',display:'flex',alignItems:'center',justifyContent:'center',zIndex:60}}>
      <div style={{background:'#fff',padding:18,borderRadius:12,width:'min(900px,95%)',boxShadow:'0 12px 40px rgba(2,6,23,0.3)'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}>
          <strong>{title}</strong>
          <button className="btn btn-ghost" onClick={onClose}>Close</button>
        </div>
        <div>{children}</div>
      </div>
    </div>
  )
}
