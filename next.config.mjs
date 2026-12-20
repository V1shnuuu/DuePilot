// The policy from the framework's "Without Nonces" guide. It leaves out upgrade-insecure-requests,
// which would push the local http demo to https. 'unsafe-eval' is needed by the dev server only.
const dev=process.env.NODE_ENV==='development'
const policy=["default-src 'self'","script-src 'self' 'unsafe-inline'"+(dev?" 'unsafe-eval'":''),"style-src 'self' 'unsafe-inline'","img-src 'self' blob: data:","font-src 'self'","object-src 'none'","base-uri 'self'","form-action 'self'","frame-ancestors 'none'"].join('; ')
const headers=Object.entries({'Content-Security-Policy':policy,'Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','X-Content-Type-Options':'nosniff','Permissions-Policy':'camera=(), microphone=(), geolocation=(), payment=()'}).map(([key,value])=>({key,value}))

export default {devIndicators:false, poweredByHeader:false,experimental:{cpus:3}, async headers(){return [{source:'/:path*',headers}]}}
