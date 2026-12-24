import {createRemoteJWKSet,jwtVerify} from 'jose'
import {CLIENT_ID} from './client.js'
const keys=createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
const duration=30*86400
const json=(data,status=200,headers={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store',...headers}})
function check(ok,message='資料格式不正確',status=400){
 if(!ok)throw json({error:message},status)
}
function cookie(name,id,age){
 return '__Host-'+name+'='+id+'; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age='+age
}
async function hash(id){
 const a=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(id))
 return Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join('')
}
export function validate(r){
 check(r && typeof r.id==='string' && /^[\w.-]{1,100}$/.test(r.id))
 check(typeof r.date==='string' && /^\d{4}-\d\d-\d\d$/.test(r.date) && Number.isFinite(Date.parse(r.date)) && new Date(r.date).toISOString().startsWith(r.date),'日期有誤')
 check(['收入','支出'].includes(r.type))
 check([r.cat,r.note].every(s=>typeof s==='string'&&s.length<=2000)&&r.cat.trim())
 const cents=Math.round(100*r.amount)
 check(typeof r.amount==='number'&&Number.isSafeInteger(cents)&&cents>0&&cents/100===r.amount,'金額必須大於零且最多兩位小數')
 return [r.date,r.type,r.cat,cents,r.note,r.id]
}
async function api(request,db){
 const {pathname,origin}=new URL(request.url)
 if(['/api/iphone','/api/pair','/api/quick'].includes(pathname))return json({error:'功能已停用'},410)
 const cookies=Object.fromEntries((request.headers.get('cookie')||'').split(/; */).map(x=>x.split('=')))
 const get=request.method==='GET'
 check(get || (request.method==='POST'&&request.headers.get('origin')===origin&&request.headers.get('content-type')==='application/json'),'來源不符',403)
 const sql=(s,...params)=>db.prepare(s).bind(...params)
 const now=Math.floor(Date.now()/1000)
 if(get&&pathname==='/api/nonce'){
   const nonce=crypto.randomUUID()
   return json({nonce},200,{'Set-Cookie':cookie('nonce',nonce,900)})
 }
 if(!get&&pathname==='/api/login'){
   const {credential}=await request.json()
   const result=await jwtVerify(credential,keys,{issuer:['accounts.google.com','https://accounts.google.com'],audience:CLIENT_ID,algorithms:['RS256'],requiredClaims:['exp','sub','iat'],maxTokenAge:600}).catch(()=>null)
   const u=result?.payload
   check(u?.nonce&&u.nonce===cookies['__Host-nonce']&&u.email_verified===true,'登入已失效，請重新整理',401)
   const owner=await sql("SELECT value FROM settings WHERE key='owner'").first('value')
   check(owner&&u.sub===owner,'限帳本擁有者登入',403)
   const id=crypto.randomUUID()+crypto.randomUUID()
   await db.batch([sql('DELETE FROM sessions WHERE expires<=?',now),sql('INSERT INTO sessions VALUES(?,?)',await hash(id),now+duration)])
   const response=json({ok:true})
   response.headers.append('Set-Cookie',cookie('session',id,duration))
   response.headers.append('Set-Cookie',cookie('nonce','',0))
   return response
 }
 const key=await hash(cookies['__Host-session']||'')
 if(!get&&pathname==='/api/logout'){
   await sql('DELETE FROM sessions WHERE hash=?',key).run()
   return json({ok:true},200,{'Set-Cookie':cookie('session','',0)})
 }
 check(await sql('SELECT 1 FROM sessions WHERE hash=? AND expires>?',key,now).first(),'請登入帳本',401)
 if(get&&pathname==='/api/book'){
   const [rows,settings]=await db.batch([sql('SELECT id,date,type,cat,cents/100.0 AS amount,note,revision FROM records WHERE deleted=0 ORDER BY date DESC,rowid DESC'),sql("SELECT key,value FROM settings WHERE key IN ('收入','支出')")])
   return json({rows:rows.results,settings:Object.fromEntries(settings.results.map(({key,value})=>[key,JSON.parse(value)]))})
 }
 check(!get,'找不到操作',404)
 const body=await request.json()
 if(pathname==='/api/categories'){
   const {type,values}=body
   check(['支出','收入'].includes(type)&&Array.isArray(values)&&values.length&&values.length<=200&&values.every(x=>typeof x==='string'&&x.trim()&&x.length<=100)&&new Set(values).size===values.length)
   await sql('INSERT OR REPLACE INTO settings VALUES(?,?)',type,JSON.stringify(values)).run()
 }else if(pathname==='/api/edit'||pathname==='/api/delete'){
   const stmt=pathname.endsWith('edit')?sql('UPDATE records SET date=?,type=?,cat=?,cents=?,note=?,revision=revision+1 WHERE id=? AND revision=? AND deleted=0',...validate(body),body.revision):
   sql('UPDATE records SET deleted=1,revision=revision+1 WHERE id=? AND revision=? AND deleted=0',body.id,body.revision)
   check((await stmt.run()).meta.changes,'此筆已變動，請重新整理',409)
 }else if(pathname==='/api/import'||pathname==='/api/add'){
   const rows=pathname.endsWith('add')?[body]:body
   check(Array.isArray(rows)&&rows.length>0&&rows.length<=500,'每批可匯入 1 至 500 筆')
   const stmts=rows.map(r=>{
     // Preserve historical values only when importing a legacy CSV.
     const legacy=pathname==='/api/import'?r.pay??'':''
     check(typeof legacy==='string'&&legacy.length<=2000)
     return sql('INSERT INTO records(date,type,cat,cents,note,id,pay) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING',...validate(r),legacy)
   })
   const results=await db.batch(stmts)
   return json({added:results.reduce((n,r)=>n+r.meta.changes,0)})
 }else throw json({error:'找不到操作'},404)
 return json({ok:true})
}
export default {async fetch(request,env){
 try{return await api(request,env.DB)}
 catch(e){return e instanceof Response?e:json({error:'操作失敗，請重新整理確認資料'},500)}
}}
