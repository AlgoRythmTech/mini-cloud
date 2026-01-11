import React from 'react'

export default class ErrorBoundary extends React.Component {
  constructor(props){
    super(props)
    this.state = { error: null }
  }
  static getDerivedStateFromError(error){ return { error } }
  componentDidCatch(err, info){ console.error('UI ErrorBoundary caught', err, info) }
  render(){
    if (this.state.error) return (
      <div style={{padding:24}}>
        <h3>Something went wrong</h3>
        <pre style={{whiteSpace:'pre-wrap',color:'#9b1c1c'}}>{String(this.state.error)}</pre>
        <div style={{marginTop:12}}>Please reload the page or contact the administrator.</div>
      </div>
    )
    return this.props.children
  }
}
