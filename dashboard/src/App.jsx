import React, { useState, useEffect } from 'react'
import Overview from './pages/Overview'
import Breadcrumb from './components/Breadcrumb'
import axios from 'axios'
import ErrorBoundary from './components/ErrorBoundary'
import Icon from './components/Icon'
import VMs from './pages/VMs'
import Storage from './pages/Storage'
import Deployments from './pages/Deployments'
import AI from './pages/AI'

function ApiKeyLogin({ onSet }) {
  const [key, setKey] = useState(sessionStorage.getItem('ALG_API_KEY') || '')

  function applyKey() {
    sessionStorage.setItem('ALG_API_KEY', key)
    axios.defaults.headers.common['x-api-key'] = key
    onSet(key)
  }

  return (
    <div>
      <input
        style={{ width: 260 }}
        value={key}
        onChange={e => setKey(e.target.value)}
        placeholder="Admin API Key"
      />
      <button style={{ marginLeft: 8 }} onClick={applyKey}>
        Apply
      </button>
    </div>
  )
}

export default function App() {
  const [apiKey, setApiKey] = useState(sessionStorage.getItem('ALG_API_KEY') || '')
  const [showBanner, setShowBanner] = useState(false)

  useEffect(()=>{
    // apply stored key immediately to axios defaults
    const stored = sessionStorage.getItem('ALG_API_KEY')
    if (stored) axios.defaults.headers.common['x-api-key'] = stored
    else setShowBanner(true)
  }, [])

  function onSet(key){
    setApiKey(key)
    setShowBanner(!key)
    if (key) axios.defaults.headers.common['x-api-key'] = key
    else delete axios.defaults.headers.common['x-api-key']
  }

  const [page, setPage] = useState('Overview')

  return (
    <div className="layout">
      <aside className="sidebar">
        <h2>AlgoRythm Cloud</h2>
        <nav>
          <a className={page==='Overview' ? 'active' : ''} onClick={()=>setPage('Overview')}><Icon name="overview"/> Overview</a>
          <a className={page==='VMs' ? 'active' : ''} onClick={()=>setPage('VMs')}><Icon name="vm"/> Virtual Machines</a>
          <a className={page==='Storage' ? 'active' : ''} onClick={()=>setPage('Storage')}><Icon name="storage"/> Storage</a>
          <a className={page==='Networking' ? 'active' : ''} onClick={()=>setPage('Networking')}><Icon name="network"/> Networking</a>
          <a className={page==='Deployments' ? 'active' : ''} onClick={()=>setPage('Deployments')}><Icon name="vm"/> Deployments</a>
          <a className={page==='AI' ? 'active' : ''} onClick={()=>setPage('AI')}><Icon name="overview"/> AI Assistant</a>
          <a className={page==='Security' ? 'active' : ''} onClick={()=>setPage('Security')}><Icon name="security"/> Security</a>
        </nav>
      </aside>

      <main>
        <div className="topbar">
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <div style={{display:'flex',flexDirection:'column'}}>
              <strong>Dashboard</strong>
              <Breadcrumb items={[ 'Projects', page ]} />
            </div>
            <div style={{display:'flex',alignItems:'center',gap:8}}>
              <select className="project-select" defaultValue="Default Project">
                <option>Default Project</option>
                <option>Team Project</option>
              </select>
              <input className="top-search" placeholder="Search resources, e.g. vm-name" />
            </div>
          </div>
          <div style={{display:'flex',alignItems:'center',gap:12}}>
            <ApiKeyLogin onSet={onSet} />
            <div className="avatar">AR</div>
          </div>
        </div>

        {showBanner && (
          <div className="notice">
            <strong>Admin API key is required for management actions.</strong>
            <div className="small">Enter the Admin API key in the top-right box to enable Start/Stop/Create actions.</div>
          </div>
        )}

        <div className="content">
          <ErrorBoundary>
            {page==='Overview' && <Overview />}
            {page==='VMs' && <VMs />}
            {page==='Storage' && <Storage />}
            {page==='Networking' && <div><h3>Networking</h3><p className="small">Networking tools and NAT rules.</p></div>}
            {page==='Security' && <div><h3>Security</h3><p className="small">Manage runtime config and keys.</p></div>}
            {page==='Deployments' && <Deployments />}
            {page==='AI' && <AI />}
          </ErrorBoundary>
        </div>
      </main>
    </div>
  )
}
