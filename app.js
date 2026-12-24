import Papa from 'papaparse'
import {CLIENT_ID} from './client.js'
const icons = {"chevron-left": "<svg aria-hidden=\"true\" class=\"lucide lucide-chevron-left\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m15 18-6-6 6-6\" />\n</svg>", "arrow-down-left": "<svg aria-hidden=\"true\" class=\"lucide lucide-arrow-down-left\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M17 7 7 17\" />\n  <path d=\"M17 17H7V7\" />\n</svg>", "ellipsis": "<svg aria-hidden=\"true\" class=\"lucide lucide-ellipsis\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <circle cx=\"12\" cy=\"12\" r=\"1\" />\n  <circle cx=\"19\" cy=\"12\" r=\"1\" />\n  <circle cx=\"5\" cy=\"12\" r=\"1\" />\n</svg>", "utensils": "<svg aria-hidden=\"true\" class=\"lucide lucide-utensils\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2\" />\n  <path d=\"M7 2v20\" />\n  <path d=\"M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2zm0 0v7\" />\n</svg>", "heart-pulse": "<svg aria-hidden=\"true\" class=\"lucide lucide-heart-pulse\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" />\n  <path d=\"M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27\" />\n</svg>", "gamepad-2": "<svg aria-hidden=\"true\" class=\"lucide lucide-gamepad-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <line x1=\"6\" x2=\"10\" y1=\"11\" y2=\"11\" />\n  <line x1=\"8\" x2=\"8\" y1=\"9\" y2=\"13\" />\n  <line x1=\"15\" x2=\"15.01\" y1=\"12\" y2=\"12\" />\n  <line x1=\"18\" x2=\"18.01\" y1=\"10\" y2=\"10\" />\n  <path d=\"M17.32 5H6.68a4 4 0 0 0-3.978 3.59l-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258q-.01-.075-.017-.151A4 4 0 0 0 17.32 5\" />\n</svg>", "plus": "<svg aria-hidden=\"true\" class=\"lucide lucide-plus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M5 12h14\" />\n  <path d=\"M12 5v14\" />\n</svg>", "shopping-bag": "<svg aria-hidden=\"true\" class=\"lucide lucide-shopping-bag\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M16 10a4 4 0 0 1-8 0\" />\n  <path d=\"M3.103 6.034h17.794\" />\n  <path d=\"M3.4 5.467a2 2 0 0 0-.4 1.2V20a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6.667a2 2 0 0 0-.4-1.2l-2-2.667A2 2 0 0 0 17 2H7a2 2 0 0 0-1.6.8z\" />\n</svg>", "chart-pie": "<svg aria-hidden=\"true\" class=\"lucide lucide-chart-pie\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M21 12c.552 0 1.005-.449.95-.998a10 10 0 0 0-8.953-8.951c-.55-.055-.998.398-.998.95v8a1 1 0 0 0 1 1z\" />\n  <path d=\"M21.21 15.89A10 10 0 1 1 8 2.83\" />\n</svg>", "bus": "<svg aria-hidden=\"true\" class=\"lucide lucide-bus\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M8 6v6\" />\n  <path d=\"M15 6v6\" />\n  <path d=\"M2 12h19.6\" />\n  <path d=\"M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2s-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.1 6 18 6H4a2 2 0 0 0-2 2v10h3\" />\n  <circle cx=\"7\" cy=\"18\" r=\"2\" />\n  <path d=\"M9 18h5\" />\n  <circle cx=\"16\" cy=\"18\" r=\"2\" />\n</svg>", "chevron-right": "<svg aria-hidden=\"true\" class=\"lucide lucide-chevron-right\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m9 18 6-6-6-6\" />\n</svg>", "coffee": "<svg aria-hidden=\"true\" class=\"lucide lucide-coffee\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10 2v2\" />\n  <path d=\"M14 2v2\" />\n  <path d=\"M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1\" />\n  <path d=\"M6 2v2\" />\n</svg>", "banknote": "<svg aria-hidden=\"true\" class=\"lucide lucide-banknote\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"20\" height=\"12\" x=\"2\" y=\"6\" rx=\"2\" />\n  <circle cx=\"12\" cy=\"12\" r=\"2\" />\n  <path d=\"M6 12h.01M18 12h.01\" />\n</svg>", "square-pen": "<svg aria-hidden=\"true\" class=\"lucide lucide-square-pen\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7\" />\n  <path d=\"M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z\" />\n</svg>", "arrow-up-right": "<svg aria-hidden=\"true\" class=\"lucide lucide-arrow-up-right\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M7 7h10v10\" />\n  <path d=\"M7 17 17 7\" />\n</svg>", "layout-dashboard": "<svg aria-hidden=\"true\" class=\"lucide lucide-layout-dashboard\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <rect width=\"7\" height=\"9\" x=\"3\" y=\"3\" rx=\"1\" />\n  <rect width=\"7\" height=\"5\" x=\"14\" y=\"3\" rx=\"1\" />\n  <rect width=\"7\" height=\"9\" x=\"14\" y=\"12\" rx=\"1\" />\n  <rect width=\"7\" height=\"5\" x=\"3\" y=\"16\" rx=\"1\" />\n</svg>", "history": "<svg aria-hidden=\"true\" class=\"lucide lucide-history\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8\" />\n  <path d=\"M3 3v5h5\" />\n  <path d=\"M12 7v5l4 2\" />\n</svg>", "house": "<svg aria-hidden=\"true\" class=\"lucide lucide-house\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" />\n  <path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" />\n</svg>", "list": "<svg aria-hidden=\"true\" class=\"lucide lucide-list\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"1.8\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M3 5h.01\" />\n  <path d=\"M3 12h.01\" />\n  <path d=\"M3 19h.01\" />\n  <path d=\"M8 5h13\" />\n  <path d=\"M8 12h13\" />\n  <path d=\"M8 19h13\" />\n</svg>"};
Object.assign(icons,{"shirt": "<svg aria-hidden=\"true\" class=\"lucide lucide-shirt\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23\" />\n</svg>", "heart": "<svg aria-hidden=\"true\" class=\"lucide lucide-heart\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" />\n</svg>", "book-open": "<svg aria-hidden=\"true\" class=\"lucide lucide-book-open\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 5v16\" />\n  <path d=\"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z\" />\n</svg>", "wifi": "<svg aria-hidden=\"true\" class=\"lucide lucide-wifi\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 20h.01\" />\n  <path d=\"M2 8.82a15 15 0 0 1 20 0\" />\n  <path d=\"M5 12.859a10 10 0 0 1 14 0\" />\n  <path d=\"M8.5 16.429a5 5 0 0 1 7 0\" />\n</svg>", "landmark": "<svg aria-hidden=\"true\" class=\"lucide lucide-landmark\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10 18v-7\" />\n  <path d=\"M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z\" />\n  <path d=\"M14 18v-7\" />\n  <path d=\"M18 18v-7\" />\n  <path d=\"M3 22h18\" />\n  <path d=\"M6 18v-7\" />\n</svg>", "calendar-check": "<svg aria-hidden=\"true\" class=\"lucide lucide-calendar-check\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M8 2v3\" />\n  <path d=\"M16 2v3\" />\n  <rect x=\"3\" y=\"3\" width=\"18\" height=\"18\" rx=\"2\" />\n  <path d=\"M3 9h18\" />\n  <path d=\"m9 15 2 2 4-4\" />\n</svg>", "shield-check": "<svg aria-hidden=\"true\" class=\"lucide lucide-shield-check\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z\" />\n  <path d=\"m9 12 2 2 4-4\" />\n</svg>", "briefcase-business": "<svg aria-hidden=\"true\" class=\"lucide lucide-briefcase-business\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 12h.01\" />\n  <path d=\"M16 6V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2\" />\n  <path d=\"M22 13a18.15 18.15 0 0 1-20 0\" />\n  <rect width=\"20\" height=\"14\" x=\"2\" y=\"6\" rx=\"2\" />\n</svg>", "arrow-up": "<svg aria-hidden=\"true\" class=\"lucide lucide-arrow-up\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"m5 12 7-7 7 7\" />\n  <path d=\"M12 19V5\" />\n</svg>", "arrow-down": "<svg aria-hidden=\"true\" class=\"lucide lucide-arrow-down\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M12 5v14\" />\n  <path d=\"m19 12-7 7-7-7\" />\n</svg>", "trash-2": "<svg aria-hidden=\"true\" class=\"lucide lucide-trash-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M10 11v6\" />\n  <path d=\"M14 11v6\" />\n  <path d=\"M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6\" />\n  <path d=\"M3 6h18\" />\n  <path d=\"M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2\" />\n</svg>", "camera": "<svg aria-hidden=\"true\" class=\"lucide lucide-camera\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4z\" />\n  <circle cx=\"12\" cy=\"13\" r=\"3\" />\n</svg>", "settings-2": "<svg aria-hidden=\"true\" class=\"lucide lucide-settings-2\"\n  xmlns=\"http://www.w3.org/2000/svg\"\n  width=\"24\"\n  height=\"24\"\n  viewBox=\"0 0 24 24\"\n  fill=\"none\"\n  stroke=\"currentColor\"\n  stroke-width=\"2\"\n  stroke-linecap=\"round\"\n  stroke-linejoin=\"round\"\n>\n  <path d=\"M14 17H5\" />\n  <path d=\"M19 7h-9\" />\n  <circle cx=\"17\" cy=\"17\" r=\"3\" />\n  <circle cx=\"7\" cy=\"7\" r=\"3\" />\n</svg>"});
const $ = id => document.getElementById(id);
const icon = name => icons[name];
const pad = n => String(n).padStart(2,'0');
const localDate = d => [d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
const today = () => localDate(new Date());
const money = n => (n<0?'−':'')+'$'+Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:2});
function parseDate(raw) {
  if(typeof raw==='number') return new Date((Math.floor(raw)-25569)*86400000).toISOString().slice(0,10);
  const m = String(raw).trim().match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if(!m) return '';
  const iso = m[1]+'-'+pad(m[2])+'-'+pad(m[3]);
  return localDate(new Date(iso+'T12:00:00'))===iso ? iso : '';
}
function parseRows(rows) {
  return rows.filter(r=>r.length).map(r=>{
    const amount = Number(String(r[4]).trim().replace(/^(NT)?\$\s*/i,'').replace(/^(\d{1,3})((,\d{3})+)(\.\d+)?$/,s=>s.replaceAll(',','')));
    return {id:String(r[0]),date:parseDate(r[1]),type:r[2],cat:String(r[3]||''),amount,note:String(r[5]||''),pay:String(r[6]||'')};
  });
}
import {sampleCats,sampleIncome} from './quick.js'
let records=[];
let month=today().slice(0,7),tab=0,filter=0,type='支出',category='',busy=false,timer;
function notify(msg){
  clearTimeout(timer);$('notice').textContent=msg;$('notice').hidden=false;
  timer=setTimeout(()=>$('notice').hidden=true,5000);
}
function styleFor(c) {
  const custom = new Map(Object.entries({雜費:'shopping-bag',治裝:'shirt',鈺惠:'heart',學習:'book-open',電信網路:'wifi',道院:'landmark',訂開:'calendar-check',保險:'shield-check',公司:'briefcase-business'}));
  if(custom.has(c))return [custom.get(c),c==='鈺惠'?'#f9e1e5':'#f6e8d9'];
  for(const [re,name,color] of [
    [/餐|食|飯|菜|吃/,'utensils','#ffe3d4'],[/茶|咖啡|飲料|飲品/,'coffee','#f6e8d9'],
    [/交|車|油/,'bus','#d7ecf0'],[/購|衣|用具/,'shopping-bag','#f9e1e5'],
    [/娛樂|遊|玩/,'gamepad-2','#ede6fa'],[/家|房|住/,'house','#ffedc1'],
    [/醫|健康/,'heart-pulse','#ffe0da'],[/薪|獎|收|投資/,'banknote','#dcefe5']
  ]) if(re.test(c))return [name,color];
  return ['ellipsis','#f5efe7'];
}
function el(tag,value,cls=''){
  const node=document.createElement(tag);node.textContent=value;node.className=cls;return node;
}
let expenseCats=sampleCats,incomeCats=sampleIncome;
$('manage').insertAdjacentHTML('afterbegin',icon('settings-2'));
let draft=[];
function drawEditor(focus){
  $('draft').replaceChildren();$('problem').textContent='';
  draft.forEach((value,i)=>{
    const line=el('div','','flex'),field=el('input','');
    field.value=value;field.setAttribute('aria-label','分類 '+(i+1));
    field.oninput=()=>draft[i]=field.value;
    line.append(field);
    for(const [name,label,step] of [['arrow-up','上移',-1],['arrow-down','下移',1],['trash-2','移除',0]]){
      const b=el('button','');b.innerHTML=icon(name);b.title=label;b.setAttribute('aria-label',label+'第 '+(i+1)+' 項');
      const to=i+step;
      b.disabled=to<0||to>=draft.length||(!step&&draft.length===1);
      b.onclick=()=>{
        if(step)[draft[i],draft[to]]=[draft[to],draft[i]];
        else draft.splice(i,1);
        drawEditor();$('draft').children[Math.min(to,draft.length-1)].scrollIntoView({block:'nearest'});
      };
      line.append(b);
    }
    $('draft').append(line);
    if(i===focus)field.focus();
  });
}
$('manage').onclick=()=>{
  draft=[...(type==='收入'?incomeCats:expenseCats)];
  $('heading').textContent='編輯'+type+'分類';drawEditor();$('editor').showModal();$('draft').scrollTop=0;
};
$('add').onclick=()=>{draft.push('');drawEditor(draft.length-1)};
$('cancel').onclick=()=>$('editor').close();
$('apply').onclick=async()=>{
  const values=draft.map(v=>v.trim());
  const bad=values.findIndex((v,i)=>!v||values.indexOf(v)!==i);
  if(bad>=0){
    $('problem').textContent=values[bad]?'分類名稱重複了。':'請填寫分類名稱。';
    $('draft').children[bad].firstChild.focus();return;
  }
  $('apply').disabled=true;
  try{await api('categories',{type,values})}
  catch(e){$('problem').textContent=e.message;return}
  finally{$('apply').disabled=false}
  const previous=category;
  if(type==='收入')incomeCats=values;else expenseCats=values;
  switchType(Number(type==='收入'));
  if(values.includes(previous))$('cats').children[values.indexOf(previous)].click();
  $('editor').close();
};
const original=$('lulu').src;
function displayPhoto(src){
  $('lulu').src=src||original;$('lulu').classList.toggle('custom',!!src);
}
try{displayPhoto(localStorage.getItem('mn-photo'))}catch{}
$('camera').innerHTML=icon('camera');
$('pet').onclick=()=>{
  if($('lulu').classList.contains('custom')&&confirm('要恢復 Lulu 插畫嗎？按取消可選擇其他照片。')){
    displayPhoto(null);try{localStorage.removeItem('mn-photo')}catch{}return;
  }
  $('photo').click();
};
$('photo').onchange=async()=>{
  const file=$('photo').files[0];if(!file)return;
  $('photo').value='';
  try{
    const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas');
    const scale=Math.min(1,800/Math.max(bitmap.width,bitmap.height));
    canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
    canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
    const src=canvas.toDataURL('image/webp',.9);displayPhoto(src);
    try{localStorage.setItem('mn-photo',src);notify('照片已儲存在此瀏覽器。')}catch{notify('照片只在本次有效。')}
  }catch{notify('無法開啟照片，請選擇 JPG 或 PNG。')}
};

function switchType(income){
  type=income?'收入':'支出';
  document.querySelectorAll('.switch button').forEach((b,i)=>{
    b.classList.toggle('on',i===income);b.setAttribute('aria-pressed',i===income);
  });
  const choices=income?incomeCats:expenseCats;
  category=choices[0];$('cats').replaceChildren();
  choices.forEach(c=>{
    const b=el('button','');b.type='button';b.innerHTML=icon(styleFor(c)[0]);b.append(c);
    b.classList.toggle('on',category===c);b.setAttribute('aria-pressed',category===c);
    b.onclick=()=>{
      category=c;
      for(const child of $('cats').children){child.classList.toggle('on',child===b);child.setAttribute('aria-pressed',child===b)}
    };
    $('cats').append(b);
  });
}
document.querySelectorAll('.switch button').forEach((b,i)=>b.onclick=()=>switchType(i));
function initForm(){
  $('entry').reset();$('date').value=today();switchType(0);
}
function changeMonth(delta){
  const [y,m]=month.split('-').map(Number);
  month=localDate(new Date(y,m-1+delta,1)).slice(0,7);filter=0;render();
}
$('prev').onclick=()=>changeMonth(-1);$('next').onclick=()=>changeMonth(1);
function setTab(i){
  tab=i;filter=0;$('search').value='';
  document.body.classList.toggle('other',!!tab);
  document.querySelectorAll('nav button').forEach((b,j)=>b.classList.toggle('on',j===tab));
  render();window.scrollTo(0,0);
}
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>setTab(i));
$('all').onclick=()=>setTab(1);
['monthly','every','custom'].forEach((id,i)=>$(id).onclick=()=>{
  filter=i;
  if(i===2){$('start').value=month+'-01';$('end').value=localDate(new Date(+month.slice(0,4),+month.slice(5),0))}
  render();
});
for(const id of ['start','end','search'])$(id).oninput=render;
function row(r){
  const line=el('div','','row'),circle=el('span','','round'),desc=el('div','');
  const [name,color]=styleFor(r.cat);circle.style.background=color;circle.innerHTML=icon(name);
  const d=r.date===today()?'今天':r.date.slice(5).replace('-','/');
  desc.append(el('b',r.note||r.cat),el('small',[filter?r.date:d,r.note?r.cat:''].filter(Boolean).join(' · ')));
  const positive=r.type==='收入';
  line.append(circle,desc,el('strong',(positive?'+':'−')+money(r.amount),positive?'plus':''));
  line.tabIndex=0;line.setAttribute('role','button');line.title='編輯紀錄';
  line.onclick=()=>openEdit(r);line.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();openEdit(r)}};
  return line;
}
function chart(data){
  const list=$('list'),byCat=new Map(),byMonth=new Map();
  for(const r of data){
    if(r.type==='支出')byCat.set(r.cat,(byCat.get(r.cat)||0)+r.amount);
    const key=r.date.slice(0,7);
    if(!byMonth.has(key))byMonth.set(key,{收入:0,支出:0});
    byMonth.get(key)[r.type]+=r.amount;
  }
  function bar(label,val,max,color){
    const line=el('div',label,'flex between'),track=el('div','','bar'),fill=el('div','');
    line.append(el('b',money(val)));fill.style.width=(100*val/(max||1))+'%';
    if(color)fill.style.background=color;track.append(fill);list.append(line,track);
  }
  list.append(el('h3','支出分類'));
  const total=[...byCat.values()].reduce((a,b)=>a+b,0);
  if(!total)list.append(el('p','尚無支出'));
  for(const [key,n] of [...byCat].sort((a,b)=>b[1]-a[1]))bar(key+' · '+Math.round(100*n/total)+'%',n,total);
  list.append(el('h3','每月收支'));
  const max=Math.max(...[...byMonth.values()].flatMap(v=>Object.values(v)));
  for(const [k,v] of byMonth){bar(k+' 收入',v.收入,max,'#90c5cf');bar(k+' 支出',v.支出,max)}
}
function render(){
  $('period').textContent=month.slice(0,4)+' 年 '+Number(month.slice(5))+' 月';
  $('caption').textContent=filter?'區間結餘':month===today().slice(0,7)?'本月結餘':'當月結餘';
  $('filters').hidden=!tab;$('range').hidden=filter!==2;$('all').hidden=!!tab;
  ['monthly','every','custom'].forEach((id,i)=>$(id).classList.toggle('on',i===filter));
  $('title').innerHTML=icon(['history','list','chart-pie'][tab])+['最近紀錄','記帳明細','統計分析'][tab];
  const q=$('search').value.trim().toLowerCase();
  const valid=records.filter(r=>r.date&&Number.isFinite(r.amount)&&['收入','支出'].includes(r.type));
  const data=valid.filter(r=>{
    if(!filter&&!r.date.startsWith(month))return false;
    if(filter===2&&(($('start').value&&r.date<$('start').value)||($('end').value&&r.date>$('end').value)))return false;
    return [r.cat,r.note].join(' ').toLowerCase().includes(q);
  }).sort((a,b)=>b.date.localeCompare(a.date)||Number(b.id)-Number(a.id));
  const total=t=>data.reduce((n,r)=>n+(r.type===t?Math.round(r.amount*100):0),0)/100;
  const inc=total('收入'),exp=total('支出');
  $('balance').textContent=money(inc-exp);$('income').textContent=money(inc);$('expense').textContent=money(exp);
  $('pet').style.opacity=$('balance').textContent.length>10?'.12':'1';
  const list=$('list');list.replaceChildren();
  if(records.length!==valid.length)list.append(el('p','有 '+(records.length-valid.length)+' 筆格式異常，未列入統計，請檢查試算表。'));
  if(!data.length)list.append(el('p','這個範圍沒有符合的紀錄。'));
  else if(tab===2)chart(data);
  else list.append(...(tab?data:data.slice(0,5)).map(row));
}
async function api(path,body){
 const res=await fetch('/api/'+path,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
 const data=await res.json()
 if(!res.ok){
  if(res.status===401&&path!=='login'&&!$('book').hidden)location.reload()
  throw Error(data.error)
 }
 return data
}
async function refresh(){
 const {rows,settings}=await api('book')
 records=rows
 expenseCats=settings['支出']||sampleCats;incomeCats=settings['收入']||sampleIncome
 render()
}
async function start(){
 try{
  await refresh();initForm();$('gate').hidden=true;$('book').hidden=false;openFromHash()
 }catch(e){
  if(e.message!=='請登入帳本'){$('status').textContent='讀取失敗，請重新整理';return}
  $('status').textContent='請使用帳本擁有者的 Google 帳號登入'
  const {nonce}=await api('nonce')
  const script=document.createElement('script')
  script.src='https://accounts.google.com/gsi/client'
  script.onerror=()=>$('status').textContent='無法載入 Google 登入，請重新整理'
  script.onload=()=>{
   google.accounts.id.initialize({client_id:CLIENT_ID,nonce,callback:async({credential})=>{
    try{await api('login',{credential});location.reload()}
    catch(e){$('status').textContent=e.message}
   }})
   google.accounts.id.renderButton($('google'),{theme:'outline',size:'large',shape:'pill',locale:'zh_TW'})
  }
  document.head.append(script)
 }
}
$('logout').onclick=async()=>{
 try{await api('logout',{});location.reload()}catch(e){notify(e.message)}
}
let pending
$('entry').onsubmit=async e=>{
 e.preventDefault();if(busy)return
 busy=true;$('entry').inert=true
 const r={date:$('date').value,type,cat:category,amount:Number($('amount').value),note:$('note').value.trim()}
 if(!pending||pending.signature!==JSON.stringify(r))pending={signature:JSON.stringify(r),id:crypto.randomUUID()}
 try{
  await api('add',{...r,id:pending.id})
  month=r.date.slice(0,7);await refresh()
  pending=null;$('amount').value='';$('note').value='';setTab(0);notify('已新增紀錄')
 }catch(e){notify(e.message+'，請核對明細')}finally{busy=false;$('entry').inert=false}
}
let current
const fields=['date','type','cat','amount','note']
function openEdit(r){
 current=r
 for(const key of fields)$('e'+key).value=r[key]
 $('catList').replaceChildren(...[...new Set([...expenseCats,...incomeCats])].map(c=>new Option(c,c)))
 $('edit').showModal()
}
$('close').onclick=()=>$('edit').close()
async function change(action){
 const r={...current}
 for(const k of fields)r[k]=$('e'+k).value.trim()
 r.amount=Number(r.amount)
 $('change').inert=true
 try{await api(action,r);$('edit').close();await refresh();notify(action==='delete'?'已刪除':'已更新')}
 catch(e){alert(e.message)}finally{$('change').inert=false}
}
$('change').onsubmit=e=>{e.preventDefault();change('edit')}
$('remove').onclick=()=>{if(confirm('確定要刪除這筆帳目？'))change('delete')}
const columns=['ID','Date','Type','Category','Amount','Description']
$('download').onclick=()=>{
 const data=records.map(r=>[r.id,...fields.map(k=>r[k])])
 const url=URL.createObjectURL(new Blob(['\uFEFF',Papa.unparse([columns,...data],{escapeFormulae:true})],{type:'text/csv;charset=utf-8'}))
 const link=document.createElement('a');link.download='雲端記帳本-'+today()+'.csv';link.href=url;link.click();setTimeout(()=>URL.revokeObjectURL(url),5000)
}
$('upload').onclick=()=>$('csv').click()
$('csv').onchange=async()=>{
 const file=$('csv').files[0];if(!file)return
 $('csv').value=''
 try{
  const {data,errors}=Papa.parse(await file.text(),{skipEmptyLines:'greedy',delimiter:','})
  const header=data.shift()||[]
  if(errors.length||![columns.join(),columns.join()+',Payment'].includes(header.join())||data.some(r=>r.length!==header.length||!r[0]))throw Error('請使用匯出的 CSV 格式並保留 ID')
  const rows=parseRows(data.map(r=>r.map(x=>x.replace(/^'(?=[=+@\-\t\r])/,'')).map((x,i)=>i===1&&/^\d{5}$/.test(x)?Number(x):x)))
  if(!rows.length||rows.length>500)throw Error('每次可匯入 1 至 500 筆')
  if(confirm('匯入 '+rows.length+' 筆？相同 ID 會略過，包含已刪除的紀錄。')){
   const {added}=await api('import',rows);await refresh();notify('新增 '+added+' 筆，略過 '+(rows.length-added)+' 筆')
  }
 }catch(e){notify(e.message)}
}
start().catch(()=>$('status').textContent='連線失敗，請重新整理')

function openFromHash(){
 if(location.hash==='#quick'&&!$('book').hidden&&!$('quick').open)openQuick()
 if(location.hash==='#iphone'&&!$('book').hidden&&!$('iphone').open)openPhone()
}
window.addEventListener('hashchange',openFromHash)
function openPhone(){
 $('iphone').showModal()
 $('quickUrl').value=location.origin+'/#quick'
 $('endpoint').value=location.origin+'/api/iphone'
 $('iphone').querySelector('.guide').scrollTop=0
 pair()
}
async function pair(action){
 const status=$('pairStatus'),create=$('createKey'),revoke=$('revokeKey')
 if(action&&!revoke.hidden&&!confirm('舊金鑰將立即失效，確定繼續？'))return
 create.disabled=revoke.disabled=true
 status.textContent='讀取中…'
 try{
  const {enabled,token}=await api('pair',action?{action}:undefined)
  if(!$('iphone').open)return
  revoke.hidden=!enabled
  create.textContent=enabled?'重新產生':'產生金鑰'
  $('pairKey').value=token||''
  $('keyRow').hidden=!token
  status.textContent=token?'請複製並貼到捷徑的 token 欄位。':enabled?'金鑰已啟用，重新產生會停用舊金鑰。':'目前未啟用'
  create.disabled=revoke.disabled=false
 }catch(e){status.textContent=e.message+'，請關閉後再開啟。'}
}
$('createKey').onclick=()=>pair('create')
$('revokeKey').onclick=()=>pair('revoke')
$('phoneButton').onclick=openPhone
$('donePhone').onclick=()=>$('iphone').close()
$('iphone').onclose=()=>{
 $('pairKey').value=''
 $('keyRow').hidden=true
 if(location.hash==='#iphone')history.replaceState(null,'',location.pathname+location.search)
}
for(const [btn,id] of [['copyUrl','endpoint'],['copyKey','pairKey'],['copyQuick','quickUrl']]){
 $(btn).onclick=async()=>{
  const label=$(btn).textContent
  try{
   await navigator.clipboard.writeText($(id).value)
   $(btn).textContent='已複製'
   setTimeout(()=>$(btn).textContent=label,1500)
  }catch{prompt('請手動複製，請勿分享。',$(id).value)}
 }
}
// Reload entries made from Shortcuts without resetting a partially entered form.
document.addEventListener('visibilitychange',async()=>{
 if(document.hidden||$('book').hidden||busy||document.querySelector('dialog[open]'))return
 try{
  const before=records,{rows}=await api('book')
  if(records===before&&!busy&&!document.querySelector('dialog[open]')){records=rows;render()}
 }catch{notify('同步失敗，請重新整理。')}
})

let quickStep=0,choice=''
function quickScreen(step){
 quickStep=step
 $('qError').textContent=''
 ;['numberStep','choiceStep','noteStep'].forEach((id,i)=>$(id).hidden=i!==step)
 $('qBack').hidden=step===0
 $('qNext').hidden=step===1
 $('qNext').textContent=step===2?'確認記帳':'選擇分類'
 const amount=money(Number($('qAmount').value))
 $('progress').textContent=['1 / 3　輸入金額','2 / 3　'+amount+'　選擇分類','3 / 3　'+amount+'　'+choice][step]
 $('quickForm').scrollTop=0
 if(step!==1)$(step?'qNote':'qAmount').focus()
}
function openQuick(){
 $('quickForm').reset()
 choice=''
 $('quick').showModal()
 quickScreen(0)
}
$('tryQuick').onclick=()=>{
 $('iphone').close()
 location.hash='quick'
 openQuick()
}
$('exitQuick').onclick=()=>$('quick').close()
$('quick').onclose=()=>{
 if(location.hash==='#quick')history.replaceState(null,'',location.pathname+location.search)
}
$('qBack').onclick=()=>quickScreen(quickStep-1)
$('quick').oncancel=e=>{if(busy)e.preventDefault()}
$('quickForm').onsubmit=async e=>{
 e.preventDefault()
 if(busy||quickStep===1)return
 busy=true
 $('exitQuick').disabled=$('qNext').disabled=$('qBack').disabled=true
 $('qError').textContent=''
 try{
  if(quickStep===0){
   const labels=await api('quick',{action:'categories'})
   const grid=$('choiceStep')
   grid.replaceChildren()
   for(const kind of ['支出','收入']){
    grid.append(el('h3',kind))
    for(const label of labels.filter(x=>x.startsWith(kind+' · '))){
     const item=el('button',label.slice(5),kind==='收入'?'credit':'')
     item.type='button'
     item.onclick=()=>{choice=label;quickScreen(2)}
     grid.append(item)
    }
   }
   quickScreen(1)
  }else{
   const result=await api('quick',{action:'add',amount:$('qAmount').value,choice,note:$('qNote').value})
   if(!result.added){$('qError').textContent=result.message;return}
   $('quick').close()
   notify(result.message)
   month=today().slice(0,7)
   try{await refresh();setTab(0)}catch{notify('已記帳，請重新整理以載入最新明細。')}
  }
 }catch(err){$('qError').textContent=err.message+'，請確認連線和帳目。'}
 finally{busy=false;$('exitQuick').disabled=$('qNext').disabled=$('qBack').disabled=false}
}
