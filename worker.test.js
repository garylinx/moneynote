import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import app from './worker.js'

test('private ledger, duplicate IDs, stale edits, sync, soft delete and logout',async()=>{
 const db=new DatabaseSync(':memory:')
 db.exec(readFileSync('schema.sql','utf8'))
 const DB={
  prepare(sql){
   const stmt=db.prepare(sql)
   return {bind(...args){return {
    first:()=>stmt.get(...args),
    run:()=>({meta:stmt.run(...args)}),
    all:()=>({results:stmt.all(...args)})
   }}}
  },
  batch:stmts=>stmts.map(s=>{const result=s.all();return result.results.length?result:{meta:{changes:db.prepare('SELECT changes() AS n').get().n},results:[]}})
 }
 const origin='https://example.com'
 async function call(path,data,cookie='__Host-session=test'){
  return app.fetch(new Request(origin+'/api/'+path,{headers:{origin,cookie,'content-type':'application/json'},method:data?'POST':'GET',body:JSON.stringify(data)}),{DB})
 }
 assert.equal((await call('book')).status,401)
 assert.equal((await call('login',{credential:'invalid'})).status,401)
 const key=Buffer.from(await crypto.subtle.digest('SHA-256',Buffer.from('test'))).toString('hex')
 db.prepare('INSERT INTO sessions VALUES(?,?)').run(key,Date.now()/1000+600)
 const row={id:'1',date:'2026-01-01',type:'支出',cat:'飲料',note:'茶',amount:12.34}
 assert.equal((await call('add',{...row,date:'2026-02-30'})).status,400)
 assert.equal((await (await call('add',row)).json()).added,1)
 assert.equal((await (await call('import',[row,{...row,id:'2'}])).json()).added,1)
 for(const path of ['iphone','pair','quick'])assert.equal((await call(path,{})).status,410)
 assert.equal(db.prepare("SELECT pay FROM records WHERE id='1'").get().pay,'')
 db.exec("UPDATE records SET pay='現金' WHERE id='1'")
 const book=async()=> (await call('book')).json()
 assert.equal((await book()).rows.length,2)
 assert.equal((await call('edit',{...row,amount:30,revision:1})).status,200)
 assert.equal(db.prepare("SELECT pay FROM records WHERE id='1'").get().pay,'現金')
 assert.ok((await book()).rows.every(r=>!('pay' in r)))
 assert.equal((await call('delete',{...row,revision:1})).status,409)
 assert.equal((await call('delete',{...row,revision:2})).status,200)
 assert.equal((await book()).rows.length,1)
 await call('categories',{type:'支出',values:['飲料']})
 assert.deepEqual((await book()).settings.支出,['飲料'])
 await call('logout',{})
 assert.equal((await call('book')).status,401)
})
