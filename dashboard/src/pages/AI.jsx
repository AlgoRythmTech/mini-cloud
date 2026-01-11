import React, {useState} from 'react'
import axios from 'axios'

export default function AI(){
  const [model,setModel]=useState('gpt-4o-mini')
  const [prompt,setPrompt]=useState('Give me a one-paragraph summary of AlgoRythm Cloud')
  const [reply,setReply]=useState('')
  const [loading,setLoading]=useState(false)

  async function callOpenAI(){
    setLoading(true); setReply('')
    try{
      const r = await axios.post('/api/v1/ai', { model, messages: [{ role: 'user', content: prompt }], max_tokens: 300 })
      setReply(JSON.stringify(r.data, null, 2))
    }catch(e){ setReply(e.response?.data?.error || e.message) }
    setLoading(false)
  }

  async function callHF(){
    setLoading(true); setReply('')
    try{
      const r = await axios.post('/api/v1/hf', { model: 'gpt2', inputs: prompt })
      setReply(JSON.stringify(r.data, null, 2))
    }catch(e){ setReply(e.response?.data?.error || e.message) }
    setLoading(false)
  }

  return (
    <div>
      <div className="card">
        <h3>AI Assistant</h3>
        <div className="small">Proxy to OpenAI and HuggingFace. OpenAI requires server-side `OPENAI_API_KEY`. HuggingFace requires `HF_API_KEY`.</div>
        <div style={{display:'flex',gap:8,marginTop:8}}>
          <input value={model} onChange={e=>setModel(e.target.value)} style={{width:220}} />
          <button className="btn" onClick={callOpenAI} disabled={loading}>Ask OpenAI</button>
          <button className="btn" onClick={callHF} disabled={loading}>Ask HuggingFace</button>
        </div>
        <div style={{marginTop:12}}>
          <textarea value={prompt} onChange={e=>setPrompt(e.target.value)} rows={4} style={{width:'100%'}} />
        </div>
      </div>

      <div className="card">
        <h4>Response</h4>
        <pre style={{whiteSpace:'pre-wrap'}}>{loading? 'Loading…' : reply}</pre>
      </div>
    </div>
  )
}
