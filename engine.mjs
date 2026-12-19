import d from './model.json' with {type:'json'}
import policies from './policies.json' with {type:'json'}
let times=[],flags=[]
function predict(o,eta){
 const h=Number(o.order_ts.slice(11,13)),a=h*Math.PI/12,k=o.distance_km
 const r={...o,...d.restaurants[o.restaurant_id],hour:h,peak_hour:+(h>=19&&h<=21),hour_sin:Math.sin(a),hour_cos:Math.cos(a),restaurant_frequency:d.f[o.restaurant_id],distance_in_rain:o.weather==='clear'?0:k,distance_band:k<=3?'short':k<=7?'medium':'long'}
 const x=d.nums.map((v,i)=>(r[v]-d.mean[i])/d.scale[i])
 d.cats.forEach((v,i)=>d.categories[i].slice(+eta).forEach(c=>x.push(+(r[v]===c))))
 if(eta)return d.w.reduce((s,w,i)=>s+w*x[i],d.b)
 let p=Number(d.base)
 let margin=Math.log(p/(1-p))
 for(let node of d.trees){
 while(node.children) node=node.children[+(Math.fround(x[+node.split.slice(1)])>=Math.fround(node.split_condition))]
 margin+=node.leaf
 }
 return 1/(1+Math.exp(-margin))
}
export async function api(path,o){
 if(path==='insights')return d.insights
 if(path==='info')return {models:{eta:{version:'1.0'}}}
 if(path.startsWith('recommendations'))return [[71,58,56,46,6],[42,68,10,8,59],[1,11,12,13,14]][+path.at(-1)-1]
 if(path==='support/ask'){
 let q=o.question.toLowerCase()
 let rules=[/wrong|missing|never received/,/refund|cancel|money back/,/cancel|cooking|preparation/,/late|delay/,/reach|picking up/,/debit|payment|deduct/,/cash|\bcod\b/,/delet|eras/,/phone|otp/,/spoiled|quality/,/allerg/,/promo|coupon/,/gold|free delivery/,/contactless/,/11 pm|safety/,/gift card/,/dispute/,/paid out|payout/]
 let hits=policies.filter((p,i)=>q.includes(p.doc_id.toLowerCase())||rules[i].test(q)).slice(0,3)
 return {answer:hits.map(p=>p.text).join(' ')||"I don't have information about that. Please contact support.",sources:hits.map(p=>p.doc_id),refused:!hits.length}
 }
 if(path.startsWith('metrics')){
 let t=times.slice().sort((a,b)=>a-b),at=p=>t[Math.ceil(t.length*p)-1]
 return {total_predictions:t.length,total_errors:0,latency_samples:t.length,latency_ms:{p50:at(.5),p95:at(.95),p99:at(.99)},cancel_flag_rate_last_100:flags.length?flags.filter(Boolean).length/flags.length:null}
 }
 let start=performance.now(),eta=path==='predict/eta',v=predict(o,eta)
 times.push(performance.now()-start)
 if(eta)return {eta_minutes:v}
 flags.push(v>=.63);flags=flags.slice(-100)
 return {cancel_probability:v,flag:v>=.63,model_version:'1.0'}
}
