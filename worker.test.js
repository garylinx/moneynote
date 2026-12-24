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
 const row={id:'1',date:'2026-01-01',type:'支出',cat:'飲料',pay:'現金',note:'茶',amount:12.34}
 assert.equal((await call('add',{...row,date:'2026-02-30'})).status,400)
 assert.equal((await (await call('add',row)).json()).added,1)
 assert.equal((await (await call('import',[row,{...row,id:'2'}])).json()).added,1)
 const book=async()=> (await call('book')).json()
 assert.equal((await book()).rows.length,2)
 assert.equal((await call('edit',{...row,amount:30,revision:1})).status,200)
 assert.equal((await call('delete',{...row,revision:1})).status,409)
 assert.equal((await call('delete',{...row,revision:2})).status,200)
 assert.equal((await book()).rows.length,1)
 await call('categories',{type:'支出',values:['飲料']})
 assert.deepEqual((await book()).settings.支出,['飲料'])
 const pair=()=>call('pair',{action:'create'}).then(x=>x.json())
 const submit=(token,text)=>call('iphone',{token,text},'')
 assert.equal((await call('pair',{action:'create'},'')).status,401)
 const {token}=await pair()
 assert.ok(token.startsWith('mn_'))
 assert.equal((await call('book',undefined,'token='+token)).status,401)
 assert.match(await (await submit(token,'測試')).text(),/已連線/)
 assert.match(await (await submit(token,'午餐 120')).text(),/未記帳/)
 assert.equal((await book()).rows.length,1)
 assert.match(await (await submit(token,'咖啡 120')).text(),/已記帳/)
 assert.match(await (await submit(token,'咖啡 120')).text(),/未新增/)
 assert.equal((await book()).rows.length,2)
 const menu=async()=> (await call('iphone',{action:'categories',token},'')).json()
 const labels=await menu()
 assert.deepEqual(labels,['支出 · 飲料','收入 · 薪資','收入 · 獎金','收入 · 投資','收入 · 其他'])
 assert.equal((await call('quick',{action:'categories'},'')).status,401)
 const item={action:'add',choice:'收入 · 薪資',amount:123.45,note:'十二月'}
 assert.match(await (await call('iphone',{...item,token},'')).text(),/已記帳/)
 assert.equal((await book()).rows[0].note,'十二月')
 assert.equal((await book()).rows[0].type,'收入')
 assert.equal(db.prepare("SELECT pay FROM records WHERE note='十二月'").get().pay,'')
 assert.equal((await (await call('quick',item)).json()).added,false)
 await call('categories',{type:'收入',values:['飲料','紅利']})
 assert.deepEqual(await menu(),['支出 · 飲料','收入 · 飲料','收入 · 紅利'])
 assert.equal((await (await call('quick',item)).json()).added,false)
 assert.equal((await (await call('quick',{...item,amount:-1,choice:'收入 · 飲料'})).json()).added,false)
 assert.equal((await (await call('quick',{...item,choice:'收入 · 飲料',note:''})).json()).added,true)
 assert.equal((await book()).rows[0].type,'收入')
 const next=await pair()
 assert.equal((await submit(token,'測試')).status,401)
 await call('pair',{action:'revoke'})
 assert.equal((await submit(next.token,'測試')).status,401)
 await call('logout',{})
 assert.equal((await call('book')).status,401)
})

import {parseQuick} from './quick.js'
test('Taipei dates, numbers, explicit categories and payment aliases',()=>{
 const now=Date.parse('2026-12-31T16:01Z')
 const settings={payments:['現金 (Cash)','信用卡 (Credit Card)','電子支付 (LINE Pay, Apple Pay, 街口支付)']}
 assert.deepEqual(parseQuick('昨天加油 1,200 刷卡',settings,now),{type:'支出',cat:'交通',date:'2026-12-31',amount:1200,note:'加油',pay:settings.payments[1]})
 assert.equal(parseQuick('早餐 ６５元',settings,now).date,'2027-01-01')
 assert.equal(parseQuick('星巴克 90 LINE Pay',settings).pay,settings.payments[2])
 assert.equal(parseQuick('鈺惠 1000').cat,'鈺惠')
 assert.equal(parseQuick('薪水 50000').type,'收入')
 assert.equal(parseQuick('寵物 狗糧 90',{支出:['寵物']}).cat,'寵物')
 for(const x of ['午餐 -10','午餐 10.001','午餐','午餐 0','午餐 120 飲料 50','明天午餐 20','??? 10'])assert.throws(()=>parseQuick(x))
})
