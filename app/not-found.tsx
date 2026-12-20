import Link from 'next/link'
export default function NotFound(){return <main style={{maxWidth:560,margin:'0 auto',padding:'96px 20px'}} className="stack"><h1>That record is not here</h1><p>It may belong to another workspace, or the sample may have been reset. Nothing was changed.</p><p><Link tabIndex={0} className="btn" href="/collections">Go to Collections</Link></p></main>}
