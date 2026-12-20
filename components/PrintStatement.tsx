'use client'
export default function PrintStatement(){
 return <button className="btn primary noprint" onClick={()=>window.print()}>Print or save PDF</button>
}
