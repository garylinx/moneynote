export const sampleCats='餐費 飲料 雜費 治裝 鈺惠 交通 學習 娛樂 醫療 電信網路 道院 訂開 保險 公司'.split(' ')
export const sampleIncome=['薪資','獎金','投資','其他']
const rules=[
 ['薪資',/薪水|薪資|發薪|工資/],['獎金',/獎金|年終/],['投資',/股息|配息/],
 ['飲料',/咖啡|星巴克|拿鐵|美式|紅茶|奶茶|珍奶|手搖|飲料|果汁/],
 ['餐費',/早餐|午餐|晚餐|早午餐|午飯|晚飯|便當|火鍋|宵夜|點心|麵|飯/],
 ['交通',/加油|捷運|車票|計程車|高鐵|公車|停車|uber/i],
 ['治裝',/衣服|外套|褲子|鞋子/],['學習',/買書|學費|課程/],
 ['醫療',/看病|掛號|看醫生|診所|藥費/],['娛樂',/電影|遊戲/],
 ['電信網路',/網路費|手機費|電話費/],['保險',/保費/]
]
const methods=[
 [/信用卡|刷卡/,'信用卡'],[/現金/,'現金'],[/轉帳|簽帳金融卡|ATM/i,'轉帳'],
 [/LINE\s*PAY|APPLE\s*PAY|街口支付|電子支付/i,'電子支付'],[/一卡通|悠遊卡|電子票證/,'電子票證']
]
export function parseQuick(text,settings={},now=Date.now()){
 const fail=message=>{throw new Error(message)}
 if(typeof text!=='string'||!text.trim()||text.length>200)fail('請輸入一筆，例如「午餐 120」。')
 const line=text.normalize('NFKC').trim().replace(/\s+/g,' ')
 const match=line.match(/^([^0-9+\-.,，$]+?)\s*(?:NT\s*)?\$?\s*((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,2})?)\s*(?:元|塊)?\s*([^\d]*)$/i)
 if(!match||!match[1].trim())fail('一次請記一筆，金額用數字，例如「午餐 120 刷卡」。')
 const amount=Number(match[2].replaceAll(',',''))
 if(!amount||amount>99999999)fail('請確認金額大於 0 且不超過 99,999,999。')
 let name=match[1].trim(),suffix=match[3].trim()
 if(/^(前天|上週|上周|明天|上個月)/.test(name))fail('捷徑支援今天或昨天，其他日期請用網頁記帳。')
 const date=new Date(now+8*3600000-(name.startsWith('昨天')?86400000:0)).toISOString().slice(0,10)
 name=name.replace(/^(昨天|今天)\s*/,'')
 const explicit=name.match(/^(收入|支出)/)?.[0]
 name=name.replace(/^(收入|支出)\s*/,'')
 const payments=settings.payments||['現金','信用卡','轉帳']
 let pay=payments.find(p=>p.startsWith('現金'))||payments[0]
 const method=methods.find(([re])=>re.test(suffix||name))
 if(suffix||method){
  const label=suffix||name.match(method[0])[0]
  const exact=payments.find(p=>p===label)
  if(!exact&&(!method||label.match(method[0])[0]!==label))fail('付款方式請放在金額後，例如「加油 800 刷卡」。')
  pay=exact||payments.find(p=>p.includes(method[1])||method[0].test(p))
  if(!pay)fail('找不到這種付款方式，請改用網頁。')
  if(!suffix)name=name.replace(method[0],'').trim()
 }
 const expenses=settings.支出||sampleCats,incomes=settings.收入||sampleIncome
 const hint=rules.find(([,re])=>re.test(name))?.[0]
 const prefix=list=>[...list].sort((a,b)=>b.length-a.length).find(c=>name.startsWith(c))
 const type=explicit||(!prefix(expenses)&&(prefix(incomes)||sampleIncome.includes(hint))?'收入':'支出')
 const list=type==='收入'?incomes:expenses
 const cat=prefix(list)||(list.includes(hint)&&hint)||(type==='收入'&&list.includes('其他')&&'其他')
 if(!cat)fail('無法判斷分類，請在前面加上帳本分類，例如「雜費 衛生紙 90」。')
 return {date,type,cat,amount,note:name||cat,pay}
}

export function choices(settings){
 return [['支出',settings.支出||sampleCats],['收入',settings.收入||sampleIncome]]
  .flatMap(([type,list])=>list.map(cat=>({type,cat,label:type+' · '+cat})))
}
export function fromSelection(body,settings,now=Date.now()){
 const entry=choices(settings).find(c=>c.label===body.choice)
 if(!entry)throw Error('分類已變更或未選取，請重新選擇。')
 const raw=String(body.amount??'').normalize('NFKC').trim()
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(raw))throw Error('金額請填正數，最多兩位小數。')
 const amount=Number(raw.replaceAll(',',''))
 if(amount<=0||amount>99999999)throw Error('金額需大於 0 且不超過 99,999,999。')
 const note=body.note??''
 if(typeof note!=='string'||note.length>2000)throw Error('備註請填寫 2,000 字以內的文字。')
 return {date:new Date(now+28800000).toISOString().slice(0,10),type:entry.type,cat:entry.cat,amount,note:note.trim(),pay:''}
}
