import React, { useEffect, useMemo, useState } from 'react'

export default function App() {
  const [gifts, setGifts] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')
  const [onlyAvailable, setOnlyAvailable] = useState(true)
  const [myName, setMyName] = useState('')
  const [claiming, setClaiming] = useState(null)
  const [claims, setClaims] = useState({})

  useEffect(() => {
    fetch('/gifts.json').then(r => r.json()).then(setGifts).finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    fetch('/.netlify/functions/claims')
      .then(r => r.json())
      .then(obj => {
        const map = {}
        for (const [key, v] of Object.entries(obj)) {
          const id = Number(String(key).replace('gift:', ''))
          map[id] = v
        }
        setClaims(map)
      })
  }, [])

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase()
    return gifts.filter(g => {
      const text = `${g.name||''} ${g.price||''} ${g.notes||''}`.toLowerCase()
      const available = !(claims[g.id]?.claimed)
      if (onlyAvailable && !available) return false
      if (!q) return true
      return text.includes(q)
    })
  }, [gifts, filter, onlyAvailable, claims])

  async function toggleClaim(gift) {
    if (!myName.trim()) { alert('Please enter your name'); return }
    setClaiming(gift.id)
    const current = claims[gift.id]
    const nextClaimed = !(current?.claimed)

    await fetch('/.netlify/functions/claims', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: gift.id,
        claimed: nextClaimed,
        claimed_by: nextClaimed ? myName.trim() : null
      })
    })

    setClaims(prev => ({
      ...prev,
      [gift.id]: {
        claimed: nextClaimed,
        claimed_by: nextClaimed ? myName.trim() : null,
        claimed_at: new Date().toISOString()
      }
    }))
    setClaiming(null)
  }

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1 className="title">Ladies Night – Gift List</h1>
          <div className="sub">Browse, pick an item, and reserve it so others can see it's taken.</div>
        </div>
        <div className="row" style={{gap:12, flexWrap:'wrap'}}>
          <input className="input" placeholder="Your name" value={myName} onChange={e => setMyName(e.target.value)} />
          <input className="input" placeholder="Search gifts..." value={filter} onChange={e => setFilter(e.target.value)} />
          <button className={"btn " + (onlyAvailable?"":"secondary")} onClick={() => setOnlyAvailable(v=>!v)}>
            {onlyAvailable ? 'Only available ✓' : 'Only available'}
          </button>
        </div>
      </div>

      {loading ? <div className="small">Loading gifts…</div> : (
        <div className="grid">
          {filtered.map(gift => {
            const claim = claims[gift.id]
            const isClaimed = !!claim?.claimed
            return (
              <div key={gift.id} className={"card" + (isClaimed ? ' claimed' : '')}>
                {gift.image ? <img src={gift.image} alt={gift.name} /> : <div style={{aspectRatio:'4/3', background:'#f1f5f9'}} />}
                <div className="body">
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', gap:8}}>
                    <h3>{gift.name}</h3>
                    <span className={'badge ' + (isClaimed ? 'muted' : 'good')}>{isClaimed ? ('Claimed' + (claim?.claimed_by ? ' by ' + claim.claimed_by : '')) : 'Available'}</span>
                  </div>
                  {gift.price && <div className="meta">Approx: {gift.price}</div>}
                  {gift.notes && <div className="meta">{gift.notes}</div>}
                  <div className="actions">
                    {gift.link && <a className="link" href={gift.link} target="_blank" rel="noreferrer">View item</a>}
                    <div style={{flex:1}} />
                    <button className={'btn ' + (isClaimed ? 'secondary' : '')} disabled={claiming === gift.id} onClick={() => toggleClaim(gift)}>
                      {claiming === gift.id ? 'Saving…' : (isClaimed ? 'Unclaim' : 'Reserve')}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="footer">Tip: Set your name above first. Reservations are saved on this site.</div>
    </div>
  )
}
