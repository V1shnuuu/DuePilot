'use client'
export default function Failed({reset}:{error:Error,reset:()=>void}){return <main className="stack" role="alert" style={{maxWidth:560,margin:'0 auto',padding:'96px 20px'}}><h1>This page could not load</h1><p>Nothing was changed. Try again in a moment.</p><p><button type="button" className="btn primary" onClick={reset}>Try again</button></p></main>}
