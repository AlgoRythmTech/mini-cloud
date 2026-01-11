import React from 'react'

export default function Metrics(){
  const grafana = 'http://localhost:3000'
  return (
    <div>
      <h3>Metrics</h3>
      <div className="card">
        <div className="small">Grafana (if running) is embedded below. Login may be required (admin/admin default).</div>
      </div>
      <div style={{height:600,border:'1px solid #e5e7eb'}}>
        <iframe src={grafana} style={{width:'100%',height:'100%',border:0}} title="Grafana" />
      </div>
    </div>
  )
}
