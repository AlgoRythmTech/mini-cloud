import React from 'react'

export default function Skeleton({lines=3, height=12, gap=8}){
  const items = Array.from({length: lines})
  return (
    <div>
      {items.map((_,i)=> (
        <div key={i} style={{background:'#e9eef8',height,marginBottom: i===items.length-1?0:gap, borderRadius:6}} />
      ))}
    </div>
  )
}
