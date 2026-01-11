import React from 'react'

export default function Breadcrumb({ items = [] }){
  if (!items || items.length===0) return null
  return (
    <nav className="breadcrumb">
      {items.map((it, idx) => (
        <span key={idx} className={idx===items.length-1? 'crumb active' : 'crumb'}>
          {it}
          {idx < items.length-1 && <span className="sep">/</span>}
        </span>
      ))}
    </nav>
  )
}
