import Link from 'next/link'
export default function NotFound(){return <div style={{maxWidth:560}} className="stack"><h1>That record is not here</h1><p>It may belong to another workspace, or the sample may have been reset. Nothing was changed.</p><p><Link tabIndex={0} className="btn" href="/collections">Go to Collections</Link></p></div>}
