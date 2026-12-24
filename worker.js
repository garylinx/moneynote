import {parseQuick,choices,fromSelection} from './quick.js'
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
 check([r.cat,r.pay,r.note].every(s=>typeof s==='string'&&s.length<=2000)&&r.cat.trim())
 const cents=Math.round(100*r.amount)
 check(typeof r.amount==='number'&&Number.isSafeInteger(cents)&&cents>0&&cents/100===r.amount,'金額必須大於零且最多兩位小數')
 return [r.date,r.type,r.cat,cents,r.note,r.pay,r.id]
}
const plain=(message,status=200)=>new Response(message,{status,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}})
async function shortcut(request,sql){
 if(request.method!=='POST'||!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))return plain('請使用 POST 與 JSON',405)
 if(Number(request.headers.get('content-length'))>4096)return plain('輸入過長',413)
 const body=await request.json().catch(()=>null)
 const token=body?.token
 if(typeof token!=='string'||!/^mn_[a-f0-9]{64}$/.test(token))return plain('捷徑金鑰錯誤，請重新配對。',401)
 const digest=await hash(token)
 if(!await sql("SELECT 1 FROM settings WHERE key='iphone' AND value=?",digest).first())return plain('捷徑已停用或金鑰錯誤。',401)
 if(body.text==='測試')return plain('🐶 Lulu 已連線，沒有新增帳目。')
 return quickAdd(sql,body,digest)
}
async function quickAdd(sql,body,digest){
 const reply=(message,added=false)=>digest?plain(message):json({message,added})
 const {results}=await sql("SELECT key,value FROM settings WHERE key IN ('收入','支出')").all()
 const settings=Object.fromEntries(results.map(s=>[s.key,JSON.parse(s.value)]))
 if(body.action==='categories')return json(choices(settings).map(c=>c.label))
 let r
 try{
   if(body.action==='add')r=fromSelection(body,settings)
   else if(!body.action&&body.text)r={...parseQuick(body.text,settings),pay:''}
   else return plain('未記帳。請檢查捷徑動作。')
 }
 catch(e){return reply('未記帳。'+e.message)}
 const now=Date.now()
 r.id='quick-'+now+'-'+crypto.randomUUID()
 const args=validate(r)
 // Atomically suppress repeat submissions, including retries across minute boundaries.
 const result=await sql(`INSERT INTO records(date,type,cat,cents,note,pay,id)
 SELECT ?,?,?,?,?,?,? WHERE (? IS NULL OR EXISTS(SELECT 1 FROM settings WHERE key='iphone' AND value=?))
 AND NOT EXISTS(SELECT 1 FROM records WHERE id LIKE 'quick-%' AND CAST(substr(id,7,13) AS INTEGER)>?
 AND deleted=0 AND date=? AND type=? AND cat=? AND cents=? AND note=? AND pay=?)`,
 ...args,digest,digest,now-60000,...args.slice(0,6)).run()
 if(!result.meta.changes)return reply('未新增。請確認一分鐘內是否已記過相同帳目。')
 return reply('🐶 已記帳 · '+r.date+' '+r.type+' $'+r.amount+' · '+r.cat,true)
}
async function api(request,db){
 const {pathname,origin}=new URL(request.url)
 const cookies=Object.fromEntries((request.headers.get('cookie')||'').split(/; */).map(x=>x.split('=')))
 const sql=(s,...params)=>db.prepare(s).bind(...params)
 if(pathname==='/api/iphone')return shortcut(request,sql)
 const get=request.method==='GET'
 check(get || (request.method==='POST'&&request.headers.get('origin')===origin&&request.headers.get('content-type')==='application/json'),'來源不符',403)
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
 if(!get&&pathname==='/api/quick'){
   const body=await request.json()
   check(['categories','add'].includes(body?.action))
   return quickAdd(sql,body,null)
 }
 if(get&&pathname==='/api/pair')return json({enabled:!!await sql("SELECT 1 FROM settings WHERE key='iphone'").first()})
 if(!get&&pathname==='/api/pair'){
   const {action}=await request.json()
   if(action==='revoke'){
     await sql("DELETE FROM settings WHERE key='iphone'").run()
     return json({enabled:false})
   }
   check(action==='create')
   const token='mn_'+Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('')
   await sql("INSERT OR REPLACE INTO settings VALUES('iphone',?)",await hash(token)).run()
   return json({enabled:true,token})
 }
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
   const stmt=pathname.endsWith('edit')?sql('UPDATE records SET date=?,type=?,cat=?,cents=?,note=?,revision=revision+1 WHERE id=? AND revision=? AND deleted=0',...validate({...body,pay:""}).filter((_,i)=>i!==5),body.revision):
   sql('UPDATE records SET deleted=1,revision=revision+1 WHERE id=? AND revision=? AND deleted=0',body.id,body.revision)
   check((await stmt.run()).meta.changes,'此筆已變動，請重新整理',409)
 }else if(pathname==='/api/import'||pathname==='/api/add'){
   const rows=pathname.endsWith('add')?[body]:body
   check(Array.isArray(rows)&&rows.length>0&&rows.length<=500,'每批可匯入 1 至 500 筆')
   const stmts=rows.map(r=>sql('INSERT INTO records(date,type,cat,cents,note,pay,id) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING',...validate({...r,pay:pathname.endsWith("add")?"":r.pay??""})))
   const results=await db.batch(stmts)
   return json({added:results.reduce((n,r)=>n+r.meta.changes,0)})
 }else throw json({error:'找不到操作'},404)
 return json({ok:true})
}
export default {async fetch(request,env){
 try{return await api(request,env.DB)}
 catch(e){return e instanceof Response?e:json({error:'操作失敗，請重新整理確認資料'},500)}
}}
