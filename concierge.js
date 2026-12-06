const $ = id => document.getElementById(id);
const dateOnly = d => new Date(d.getFullYear(),d.getMonth(),d.getDate());
const plusDays = (d,n) => new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const parseDate = s => {const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d);};
const iso = d => [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-");
const daysBetween = (a,b) => Math.round((Date.UTC(b.getFullYear(),b.getMonth(),b.getDate())-Date.UTC(a.getFullYear(),a.getMonth(),a.getDate()))/86400000);
const prettyDate = d => new Intl.DateTimeFormat("en-US",{weekday:"short",month:"short",day:"numeric"}).format(d);
const money = cents => new Intl.NumberFormat("en-US",{style:"currency",currency:"USD"}).format(cents/100);
const normal = s => (s||"").toLowerCase().replace(/[^a-z0-9 ]/g," ").replace(/\s+/g," ").trim();
const today = dateOnly(new Date());
const demoBirthday = plusDays(today,8);
demoProfile.month = demoBirthday.getMonth()+1;
demoProfile.day = demoBirthday.getDate();
const storageKey = "walmart-gift-concierge-v1";
function readStorage() {
  try {return JSON.parse(localStorage.getItem(storageKey)) || {};} catch {return {};}
}
const saved = readStorage();
let profiles = Array.isArray(saved.profiles) ? saved.profiles : [];
let selected = "";
let viewedId=null;
let autoSave=saved.autoSave!==false;
let state;
const freshState=()=>({group:0,preferences:[],avoid:[],categories:[],reference:null,mode:"single",service:"",occasion:"",
  budget:null,deadline:"",zip:"",pending:"",hasBrief:false,results:[],chosen:null,seen:new Set(),pick:null});
function persist() {
  try {
    localStorage.setItem(storageKey,JSON.stringify({profiles,autoSave,lead:Number($("lead").value),holidays:$("holidays").checked}));
    return true;
  } catch {
    return false;
  }
}
function element(tag,text,cls) {
  const el=document.createElement(tag);
  if(text!==undefined) el.textContent=text;
  if(cls) el.className=cls;
  return el;
}
function button(label,run,cls) {
  const el=element("button",label,cls);
  el.type="button";
  el.addEventListener("click",run);
  return el;
}
const displayName = person => person.name.replace(/ \(demo\)$/i, "");
const giftNames = value => (value||"").split(/[,\n]/).map(item=>item.trim()).filter(Boolean);
function pastGifts(person) {
  if(!person) return [];
  const history=Array.isArray(person.history)?person.history:[];
  const byName=new Map(history.filter(gift=>gift?.name).map(gift=>[normal(gift.name),gift]));
  for(const name of giftNames(person.past)) {
    if(!byName.has(normal(name))) byName.set(normal(name),{name,date:""});
  }
  return [...byName.values()].sort((a,b)=>(b.date||"").localeCompare(a.date||""));
}
function allProfiles() {
  const names=new Set(profiles.map(person=>normal(displayName(person))));
  return [...profiles,...demoProfiles.filter(person=>!names.has(normal(displayName(person))))];
}
function pickPerson(id) {
  if(id!==selected) {
    if(viewedId===selected) viewedId=null;
    state=freshState();
    selected=id;
  }
  refreshProfile();
}
function openFriends() {
  refreshProfile();
  openDrawer("profile-panel");
}
function viewFriend(id) {
  viewedId=id;
  openFriends();
}
function showFriendOverview(person) {
  const panel=$("friend-overview");
  panel.replaceChildren();
  if(!person) {
    panel.append(element("p","Choose a friend to see their gift history, or add someone new.","hint"));
    return;
  }
  panel.append(element("h3",displayName(person)),element("p",
    person.demo?"Sample profile":person.month&&person.day?`Birthday · ${birthdayLabel(person)}`:"Saved on this device","hint"));
  if(person.demo&&person.month&&person.day) panel.append(element("p",`Birthday · ${birthdayLabel(person)}`,"hint"));
  const interests=giftNames(person.interests);
  const flags=tagsIn(person.interests).map(tag=>traitNames[tag]||tag);
  const tags=[...new Map([...interests,...flags].map(value=>[normal(value),value])).values()];
  panel.append(element("h4","Interests and gift traits"));
  if(tags.length) {
    const tagsRow=element("ul",undefined,"friend-tags");
    for(const tag of tags) tagsRow.append(element("li",tag));
    panel.append(tagsRow);
  } else panel.append(element("p","No interests saved yet.","hint"));
  if(person.dislikes) panel.append(element("p",`Usually avoids ${person.dislikes}.`,"hint"));
  panel.append(element("h4","Saved gift ideas"));
  const ideas=savedIdeas(person);
  if(ideas.length) {
    const list=element("ul",undefined,"gift-history");
    for(const idea of ideas) {
      const row=element("li");
      row.append(element("strong",idea.title),element("span",`Saved ${prettyDateWithYear(idea.date)}`,"hint"));
      list.append(row);
    }
    panel.append(list);
  } else panel.append(element("p","No gift ideas saved yet.","hint"));
  panel.append(element("h4","Gifts already given"));
  const history=pastGifts(person);
  if(history.length) {
    const list=element("ul",undefined,"gift-history");
    for(const gift of history) {
      const row=element("li");
      row.append(element("strong",gift.name));
      const detail=[gift.date?prettyDateWithYear(gift.date):"",gift.note||""].filter(Boolean).join(" · ");
      if(detail) row.append(element("span",detail,"hint"));
      list.append(row);
    }
    panel.append(list);
  } else panel.append(element("p","No gifts logged yet.","hint"));
  if(person.reaction) panel.append(element("p",person.reaction,"hint"));
  const choices=element("div",undefined,"actions field");
  choices.append(button("Find a gift",()=>{
    handleMessage(`Find a gift for ${displayName(person)}`);
  },"primary"));
  choices.append(button("Log a past gift",()=>{
    $("chat").value=`I gave ${displayName(person)} `;
    $("chat").focus();
  }));
  if(!person.demo) choices.append(button("Delete profile",()=>removeFriend(person)));
  panel.append(choices);
}
function birthdayLabel(person) {
  return new Intl.DateTimeFormat("en-US",{month:"long",day:"numeric"})
    .format(new Date(2024,person.month-1,person.day));
}
function prettyDateWithYear(date) {
  return new Intl.DateTimeFormat("en-US",{month:"short",day:"numeric",year:"numeric"}).format(parseDate(date));
}
function removeFriend(person) {
  profiles=profiles.filter(entry=>entry.id!==person.id);
  if(viewedId===person.id) viewedId=null;
  if(selected===person.id) pickPerson("");
  persist();
  refreshProfile();
  showOccasions();
  const content=pushMessage(`Removed ${displayName(person)}’s saved profile.`);
  const undo=button("Undo",()=>{
    if(profiles.some(entry=>entry.id===person.id||normal(displayName(entry))===normal(displayName(person)))) return;
    profiles=[...profiles,person];
    persist();
    refreshProfile();
    showOccasions();
    undo.remove();
    pushMessage(`Restored ${displayName(person)}’s profile.`);
  });
  content.append(undo);
}
function profileId() {
  return globalThis.crypto?.randomUUID?.()??String(Date.now());
}
function friendRequest(message) {
  const cleaned=message.replace(/^please /,"").replace(/ (?:in the past|before|last time|please)$/,"");
  const viewPatterns=[
    /^(?:show(?: me)?|view|open|pull up|look up|bring up|see|can i see) (?:the )?(?:profile|gift history|past gifts|saved gifts) (?:of|for) (.+)$/,
    /^(?:(?:show(?: me)?|view|open|pull up|look up|bring up|see|can i see) )?(.+?) s (?:profile|gift history|past gifts|saved gifts)$/,
    /^what (?:gifts )?(?:have i|did i) (?:given|give|bought|buy|gotten|get) (.+)$/,
    /^what (?:does|would) (.+?) (?:like|enjoy)$/,
    /^who is (.+)$/
  ];
  const typedView=viewPatterns.map(pattern=>cleaned.match(pattern)?.[1]).find(Boolean);
  const subject=allProfiles().find(person=>{
    const name=normal(displayName(person));
    return cleaned.startsWith(name+" ")&&/^(?:needs|wants|would like) (?:a|an|some|something)\b/.test(cleaned.slice(name.length+1));
  });
  if(!typedView&&subject) return {view:false,person:subject,target:normal(displayName(subject))};
  const shopping=message.match(/\b(?:shop(?:ping)? for|find (?:me )?(?:a )?(?:gift|something) for|get (?:a )?(?:gift|something) for|(?:gift|present|something|game) for|(?:give|buy|get) (?=(?:my friend )?[^ ]+ (?:a )?(?:gift|present)\b)) (.+)/);
  const target=(typedView||shopping?.[1]||"").replace(/^to /,"").replace(/^(?:my |a )?(?:friend|brother|sister|cousin|partner|colleague|coworker) /,"");
  if(!target||/^(?:who|that|for|someone|them|him|her|my|a|the|you)\b/.test(target)) return null;
  const matches=allProfiles().filter(person=>{
    const name=normal(displayName(person));
    return name&&(target===name||(!typedView&&target.startsWith(name+" ")));
  }).sort((a,b)=>displayName(b).length-displayName(a).length);
  return {view:Boolean(typedView),person:matches[0],target};
}
function profile() {
  return allProfiles().find(person=>person.id===selected);
}
function refreshProfile() {
  const picker=$("recipient");
  picker.replaceChildren(new Option("Choose a friend",""));
  for(const p of allProfiles()) picker.add(new Option(p.name,p.id));
  const viewing=allProfiles().find(person=>person.id===(viewedId??selected));
  picker.value=viewing?.id||"";
  showFriendOverview(viewing);
}
function giftDates(month,day) {
  let year=today.getFullYear();
  const forYear=y=>{
    const validDay=Math.min(day,new Date(y,month,0).getDate());
    return new Date(y,month-1,validDay);
  };
  let d=forYear(year);
  if(d<today) d=forYear(++year);
  return d;
}
function holidayDates() {
  const fixed = [
    {title:"Christmas",month:12,day:25},
    {title:"Valentine’s Day",month:2,day:14}
  ].map(h=>({title:h.title,date:giftDates(h.month,h.day)}));
  const weekdayOccurrence=(year,month,weekday,n)=>{
    const first=new Date(year,month-1,1);
    return new Date(year,month-1,1+(weekday-first.getDay()+7)%7+7*(n-1));
  };
  const moving=[
    {title:"Mother’s Day (U.S.)",month:5,weekday:0,n:2},
    {title:"Father’s Day (U.S.)",month:6,weekday:0,n:3}
  ].map(h=>{
    const thisYear=weekdayOccurrence(today.getFullYear(),h.month,h.weekday,h.n);
    return {title:h.title,date:thisYear>=today?thisYear:weekdayOccurrence(today.getFullYear()+1,h.month,h.weekday,h.n)};
  });
  return [...fixed,...moving];
}
function exportReminder(event) {
  const d=iso(event.date).replace(/-/g,"");
  const after=iso(plusDays(event.date,1)).replace(/-/g,"");
  const lead=Number($("lead").value);
  const stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+Z$/,"Z");
  const escapeIcs=text=>text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g,"\\n");
  const summary=escapeIcs(`Gift reminder · ${event.title}`);
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Gift Concierge//Local Demo//EN","CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",`UID:${globalThis.crypto?.randomUUID?.() || Date.now()}@gift-concierge.local`,`DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d}`,`DTEND;VALUE=DATE:${after}`,`SUMMARY:${summary}`,
    "BEGIN:VALARM",`TRIGGER:-P${lead}D`,"ACTION:DISPLAY",`DESCRIPTION:${summary}`,
    "END:VALARM","END:VEVENT","END:VCALENDAR"];
  const url=URL.createObjectURL(new Blob([lines.join("\r\n")+"\r\n"],{type:"text/calendar;charset=utf-8"}));
  const link=document.createElement("a");
  link.href=url;link.download="gift-reminder.ics";document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function showOccasions() {
  const box=$("occasions");
  box.replaceChildren();
  const entries=allProfiles().filter(p=>p.month&&p.day)
    .map(p=>({title:`${p.name}’s birthday`,date:giftDates(p.month,p.day),id:p.id,kind:"birthday"}));
  if($("holidays").checked) {
    for(const h of holidayDates()) entries.push({...h,kind:"holiday"});
  }
  const upcoming=entries.filter(e=>daysBetween(today,e.date)<=90).sort((a,b)=>a.date-b.date);
  if(!upcoming.length) box.append(element("p","No occasions in this window.","hint"));
  for(const event of upcoming) {
    const row=element("div",undefined,"event");
    const remaining=daysBetween(today,event.date);
    const due=remaining<=Number($("lead").value);
    row.append(element("strong",event.title),element("p",
      `${prettyDate(event.date)} · ${remaining===0?"Today":`${remaining} days away`}${due?" · Reminder due":""}`,"hint"));
    const actions=element("div",undefined,"actions");
    actions.append(button("Find a gift",()=>{
      selected=event.id||"";
      resetConversation();
      state.deadline=iso(event.date);
      state.occasion=event.kind==="birthday"?"birthday":event.title;
      askField("style",`Let’s find something for ${event.title}. What kind of game would they enjoy?`);
      $("chat").focus();
    }),button("Add to calendar",()=>exportReminder(event)));
    row.append(actions);box.append(row);
  }
}
function showTrends() {
  for(const trend of trendRadar) {
    const row=element("div",undefined,"trend");
    const heading=element("div",undefined,"trend-label");
    const bars=element("span",undefined,"bars");
    bars.setAttribute("role","img");
    bars.setAttribute("aria-label",`Example weekly scores ${trend.weeks.join(", ")}`);
    for(const week of trend.weeks) {
      const bar=element("span");
      bar.style.height=`${week}%`;
      bars.append(bar);
    }
    heading.append(element("strong",trend.title),bars);
    const change=trend.weeks.at(-1)-trend.weeks[0];
    row.append(heading,element("p",`${change>=0?"+":""}${change} points over 8 demo weeks`,"hint"),
      button("Explore trend",()=>handleMessage(trend.title)));
    $("trends").append(row);
  }
}
const featureWords = {
  party:/\bparty\b|\bgroup\b|game night/,
  quick:/\bquick\b|fast|short rules|easy|simple|long rules/,
  funny:/funny|laugh|silly|humou?r/,
  family:/family|kids/,
  matching:/match/,
  word:/\bword\b|clues/,
  strategy:/strateg/,
  cooperative:/cooperativ|teamwork/,
  movie:/movie/,
  board:/\b(?:board|tabletop|card) games?\b/,
  video:/\b(?:video|console|pc) games?\b|\bgaming\b/
};
const traitNames={party:"Party games",quick:"Quick to learn",funny:"Funny games",family:"Family games",matching:"Matching games",
  word:"Word games",strategy:"Strategy",cooperative:"Cooperative play",movie:"Movie nights",board:"Board games",video:"Video games"};
const itemCategory=item=>item.category||"board";
function tagsIn(text) {
  return Object.entries(featureWords).filter(([,regex])=>regex.test(normal(text))).map(([tag])=>tag);
}
function parseMessage(text) {
  const input=normal(text);
  const dollars=text.match(/(?:\$\s*|(?:budget(?:\s+is|\s+of)?|under|below|less than|up to|maximum|max|at most|spend)\s+\$?\s*)(\d+(?:\.\d{1,2})?)|\b(\d+(?:\.\d{1,2})?)\s*(?:dollars?|bucks?)\b/i);
  const plainBudget=state.pending==="budget"?text.match(/^\s*\$?(\d+(?:\.\d{1,2})?)\s*(?:dollars?|bucks?)?\.?\s*$/i):null;
  const budget=Number(dollars?.[1]||dollars?.[2]||plainBudget?.[1]);
  if(Number.isFinite(budget)&&budget<=10000) state.budget=budget;
  const explicitDate=text.match(/\b\d{4}-\d{2}-\d{2}\b/);
  const inDays=input.match(/\bin (\d{1,3}) days?\b/);
  const weekday=input.match(/\b(by|on|before) (sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/) || (state.pending==="deadline"&&/^(sunday|monday|tuesday|wednesday|thursday|friday|saturday)$/.test(input)?[input,"on",input]:null);
  if(explicitDate&&iso(parseDate(explicitDate[0]))===explicitDate[0]) state.deadline=explicitDate[0];
  else if(input==="no rush") state.deadline=iso(plusDays(today,14));
  else if(input.includes("day after tomorrow")) state.deadline=iso(plusDays(today,2));
  else if(input.includes("tomorrow")) state.deadline=iso(plusDays(today,1));
  else if(input.includes("today")||input.includes("tonight")) state.deadline=iso(today);
  else if(inDays) state.deadline=iso(plusDays(today,Number(inDays[1])));
  else if(weekday) {
    const index=["sunday","monday","tuesday","wednesday","thursday","friday","saturday"].indexOf(weekday[2]);
    state.deadline=iso(plusDays(today,(index-today.getDay()+7)%7-(weekday[1]==="before"?1:0)));
  }
  const zip=text.match(/\b\d{5}\b/);
  if(zip&&stores[zip[0]]) state.zip=zip[0];
  const numbers={two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
  const group=input.match(/\b(?:for|with|group of) (\d{1,2}|two|three|four|five|six|seven|eight|nine|ten)(?: (?:people|players|friends|adults|kids))?\b|\b(\d{1,2}) players\b/);
  if(group) state.group=Number(group[1]||group[2])||numbers[group[1]]||0;
  if(/bundle|gift set|gift basket/.test(input)) state.mode="bundle";
  if(/single gift|just one gift|individual gift/.test(input)) state.mode="single";
  if(/pickup only|pickup|pick up|pick it up/.test(input)) state.service=/or (?:ship|deliver)|either/.test(input)?"any":"pickup";
  if(/ship only|delivery only|shipping only|ship it|deliver it/.test(input)||/^(?:shipping|delivery|ship|deliver)$/.test(input)) state.service="shipping";
  if(/either|any fulfillment|pickup or delivery|delivery or pickup/.test(input)) state.service="any";
  if(input.includes("birthday")) state.occasion="birthday";
  const negative=new Set();
  for(const part of input.matchAll(/\b(?:no|not|avoid|without|hate(?:s)?|dislike(?:s)?)\s+(.+?)(?=\b(?:but|and want|and like|prefer)\b|$)/g)) {
    for(const tag of tagsIn(part[1])) if(!(tag==="quick"&&/long rules/.test(part[1]))) negative.add(tag);
  }
  const preferenceText=input.replace(/\b(?:no|not|avoid|without|hate(?:s)?|dislike(?:s)?)\s+(.+?)(?=\b(?:but|and want|and like|prefer)\b|$)/g,
    match=>match.includes("long rules")?" quick ":" ");
  const positive=tagsIn(preferenceText).filter(tag=>!negative.has(tag));
  const explicitCategories=positive.filter(tag=>tag==="board"||tag==="video");
  state.categories=explicitCategories.length?explicitCategories:state.categories.filter(tag=>!negative.has(tag));
  state.preferences=[...new Set([...positive,...state.preferences.filter(tag=>!negative.has(tag)&&
    (!explicitCategories.length||!["board","video"].includes(tag)))])];
  state.avoid=[...new Set([...negative,...state.avoid.filter(tag=>!positive.includes(tag))])];
  const named=[...products.filter(p=>p.type==="game"),...references]
    .sort((a,b)=>b.name.length-a.name.length)
    .find(p=>new RegExp(`(^| )${normal(p.name)}( |$)`).test(input));
  if(named) state.reference=named;
  if(input.includes("forget the reference")||input.includes("different idea")) state.reference=null;
}
function readQuery() {
  const amount=state.budget;
  const p=profile();
  return {
    profile:p, amount:Math.round(amount*100), deadline:parseDate(state.deadline), zip:state.zip,
    tags:[...new Set([...state.preferences,...tagsIn(p?.interests),...(/liked|loved|enjoyed/.test(normal(p?.reaction))?tagsIn(p?.reaction):[]),...(normal(p?.dislikes).includes("long rules")?["quick"]:[])])],
    avoid:[...new Set([...state.avoid,...tagsIn(normal(p?.dislikes).replace(/long rules/g,""))])],
    categories:state.categories.length?state.categories:tagsIn(p?.interests).filter(tag=>(tag==="board"||tag==="video")&&!state.avoid.includes(tag)),
    past:pastGifts(p).map(gift=>normal(gift.name))
  };
}
function fulfillment(items,query) {
  const {zip,deadline}=query;
  const days=daysBetween(today,deadline);
  const options=[];
  if(state.service!=="pickup"&&items.every(item=>item.eta<=days)) {
    const latest=Math.max(...items.map(item=>item.eta));
    options.push({mode:"Delivery",arrival:plusDays(today,latest),fee:499,distance:0});
  }
  if(state.service!=="shipping"&&days>=0) {
    for(const store of stores[zip]) {
      if(items.every(item=>item.pickup.includes(store.id))) {
        options.push({mode:"Pickup",arrival:today,fee:0,distance:store.distance,store:store.name});
      }
    }
  }
  return options.sort((a,b)=>a.arrival-b.arrival||a.fee-b.fee||a.distance-b.distance);
}
function evaluate(items,query) {
  const price=items.reduce((sum,item)=>sum+item.price,0);
  const options=fulfillment(items,query).filter(option=>price+option.fee<=query.amount);
  const best=options[0];
  if(!best) return null;
  return {items,best,options,price,total:price+best.fee};
}
function eligibleGame(item,query) {
  if(query.past.includes(normal(item.name))) return false;
  const category=itemCategory(item);
  if(state.categories.length&&!state.categories.includes(category)) return false;
  if(!query.categories.length&&category==="video"&&item.id!==state.reference?.id) return false;
  if(query.categories.length===1&&!query.categories.includes(category)&&item.id!==state.reference?.id) return false;
  if(query.avoid.includes(category)) return false;
  if(state.group&&(item.min>state.group||item.max<state.group)) return false;
  return !query.avoid.some(tag=>item.style.includes(tag));
}
function score(item,query) {
  const match=query.tags.reduce((sum,tag)=>sum+(item.style.includes(tag)||itemCategory(item)===tag?(state.preferences.includes(tag)?4:2):0),0);
  const theme=state.reference?.style||[];
  const similarity=theme.length?
    theme.filter(tag=>item.style.includes(tag)).length/new Set([...theme,...item.style]).size:0;
  const trend=trendRadar.find(row=>item.trend===row.id);
  const momentum=trend?(trend.weeks.at(-1)-trend.weeks[0])/100:0;
  return match+4*similarity+momentum;
}
function referenceStatus(query) {
  const ref=state.reference;
  if(!ref) return "";
  if(ref.id==="outside") return `${ref.name} is outside this demo assortment.`;
  if(query.past.includes(normal(ref.name))) return `${ref.name} is already on the recipient’s gift list.`;
  if(ref.price>query.amount) return `${ref.name} exceeds the budget.`;
  if(!eligibleGame(ref,query)) return `${ref.name} does not fit the group size or preferences.`;
  const options=fulfillment([ref],query);
  if(!options.length) return `${ref.name} has no simulated ${state.service==="any"?"fulfillment":state.service==="shipping"?"delivery":"pickup"} option by the deadline.`;
  if(!options.some(option=>ref.price+option.fee<=query.amount)) return `${ref.name} exceeds the budget once modeled fees are included.`;
  return "";
}
function candidates(query) {
  const games=products.filter(item=>item.type==="game"&&eligibleGame(item,query));
  if(state.mode==="single") return games.map(game=>[game]);
  const snacks=products.filter(item=>item.type==="snack"&&!query.past.includes(normal(item.name)));
  const extras=products.filter(item=>item.type==="wrap"&&!query.past.includes(normal(item.name)));
  return games.flatMap(game=>snacks.flatMap(snack=>[
    [game,snack],...extras.map(extra=>[game,snack,extra])
  ]));
}
function rank(query,referenceIssue) {
  const options=candidates(query).map(items=>evaluate(items,query)).filter(Boolean);
  for(const option of options) {
    const main=option.items[0];
    const referenceBonus=main.id===state.reference?.id&&!referenceIssue?8:0;
    const addon=option.items.slice(1).reduce((sum,item)=>sum+.5+item.style.filter(tag=>main.style.includes(tag)).length*.16,0);
    option.score=score(main,query)+referenceBonus+addon;
  }
  options.sort((a,b)=>b.score-a.score||a.best.arrival-b.best.arrival||a.total-b.total);
  const unique=new Set();
  return options.filter(option=>{
    const id=option.items[0].id;
    if(unique.has(id)||state.seen.has(id)) return false;
    unique.add(id);
    return true;
  }).slice(0,3);
}
function fulfillmentLabel(option) {
  if(option.mode==="Pickup") return `Pickup ${prettyDate(option.arrival)} · ${option.store}, ${option.distance} mi`;
  return `Delivery by ${prettyDate(option.arrival)} · ${money(option.fee)} fee`;
}
function reasons(product,query) {
  const matches=query.tags.filter(tag=>product.style.includes(tag)||itemCategory(product)===tag).map(tag=>traitNames[tag]||tag);
  const common=state.reference?.style.filter(tag=>product.style.includes(tag))||[];
  const parts=[];
  if(matches.length) parts.push(`Fits ${matches.join(", ")}`);
  if(common.length&&product.id!==state.reference?.id) parts.push(`Shares ${common.join(", ")} with your reference gift`);
  if(state.group) parts.push(`Works for ${state.group}`);
  return parts.join(" · ")||product.description;
}
function moveToLatest() {
  requestAnimationFrame(()=>{
    const thread=$("thread");
    const last=$("conversation").lastElementChild;
    if(!last) return;
    const area=thread.getBoundingClientRect();
    const message=last.getBoundingClientRect();
    if(message.bottom<=area.bottom-10) return;
    if(message.height>thread.clientHeight-40) {
      thread.scrollTop+=message.top-area.top-12;
    } else {
      thread.scrollTop=thread.scrollHeight;
    }
  });
}
function pushMessage(text,who="concierge") {
  const row=element("div",undefined,who==="shopper"?"message you":"message");
  if(who!=="shopper") {
    const avatar=element("span","✦","avatar");
    avatar.setAttribute("aria-hidden","true");
    row.append(avatar);
  }
  const content=element("div",undefined,"assistant-content");
  if(text) content.append(element("div",text,"bubble"));
  row.append(content);
  $("conversation").append(row);
  if(who==="shopper") $("intro").hidden=true;
  moveToLatest();
  return content;
}
function setQuick(choices=[]) {
  $("quick-replies").replaceChildren(...choices.map(choice=>typeof choice==="string"?
    button(choice,()=>handleMessage(choice)):button(choice.label,choice.run)));
  if(choices.length) moveToLatest();
}
function showInline(id,message) {
  const content=pushMessage(message);
  content.classList.add("wide");
  content.append($(id));
  moveToLatest();
}
function resetConversation(keepRecipient=true) {
  if(!keepRecipient) {
    selected="";
    viewedId=null;
  }
  state=freshState();
  $("tools-bin").append($("occasion-panel"));
  $("conversation").replaceChildren();
  $("intro").hidden=false;
  $("chat").value="";
  $("chat").placeholder="A gift for my friend who loves game night…";
  refreshProfile();
  const p=profile();
  pushMessage(p?`Shopping for ${p.name}? Tell me what the occasion is or what kind of gift you have in mind.`:
    "Hey! Who are we shopping for, and what are they into? If you’re drawing a blank, tell me the occasion and we’ll start there.");
  setQuick(["Birthday gift","A game-night bundle","Upcoming occasions",
    {label:"Open Friends",run:openFriends},{label:"Try Maya’s demo",run:runDemo}]);
  $("thread").scrollTop=0;
}
function runDemo() {
  selected="maya";
  resetConversation();
  handleMessage("A funny birthday gift for Maya, for four people. She liked Viral Party Challenge.");
}
const cartItems = [];
function refreshCartButton() {
  const count=cartItems.reduce((total,row)=>total+row.result.items.length,0);
  $("view-cart").textContent=count?`Cart (${count})`:"Cart";
}
function addToCart(result,option=result.best,recipient=profile(),note="") {
  rememberChoice(result,option,recipient);
  const key=[recipient?.id||"guest",...result.items.map(item=>item.id).sort()].join("|");
  if(cartItems.some(row=>row.key===key)) {
    pushMessage("That selection is already in your cart.");
  } else {
    cartItems.push({key,result,option,note,person:recipient,recipient:recipient?displayName(recipient):""});
    refreshCartButton();
    pushMessage(`Added ${giftLabel(result)} to your cart.`);
  }
  renderCartContents();
  if($("radar").hidden&&$("profile-panel").hidden) openCart();
}
function openCart() {
  $("cart-preview").hidden=true;
  renderCartContents();
  openDrawer("cart-panel");
}
function renderCartContents() {
  const panel=$("cart-contents");
  panel.replaceChildren();
  if(!cartItems.length) {
    panel.append(element("p","Your demo cart is empty.","hint"));
    return;
  }
  let total=0;
  for(const row of cartItems) {
    const {result,option}=row;
    const portion=result.price+option.fee;
    total+=portion;
    const line=element("div",undefined,"cart-selection");
    line.append(element("h3",giftLabel(result)),
      element("p",`${row.recipient?`For ${row.recipient} · `:""}${money(portion)} · ${fulfillmentLabel(option)}`,"hint"));
    const actions=element("div",undefined,"actions");
    actions.append(button("Select gift",()=>{
      rememberChoice(result,option,row.person);
      pushMessage(`Selected ${giftLabel(result)}. You can save it to a friend in chat.`);
    }),button("Remove",()=>{
      const index=cartItems.indexOf(row);
      if(index!==-1) cartItems.splice(index,1);
      refreshCartButton();
      renderCartContents();
    }));
    if(row.note) line.append(element("p",`Gift message: ${row.note}`,"hint"));
    line.append(actions);
    panel.append(line);
  }
  panel.append(element("p",`Estimated total ${money(total)}`,"price"),
    element("p","Totals include the modeled fees for each selection.","hint"));
}
function renderCart(result,option=result.best,p=profile(),draft) {
  rememberChoice(result,option,p);
  const card=$("cart-preview");
  const list=element("ul",undefined,"cart-lines");
  for(const item of result.items) list.append(element("li",`${item.name} · ${money(item.price)}`));
  card.replaceChildren(element("h3","Gift preview"),list,element("p",`${fulfillmentLabel(option)} · Total ${money(result.price+option.fee)}`,"hint"));
  const alternate=result.options.filter(candidate=>candidate!==option);
  if(alternate.length) {
    const choices=element("div",undefined,"actions field");
    for(const candidate of alternate) {
      choices.append(button(`Use ${fulfillmentLabel(candidate)}`,()=>renderCart(result,candidate,p,$("gift-note").value)));
    }
    card.append(choices);
  }
  const label=element("label","Gift message","field");
  const message=element("textarea");
  message.id="gift-note";
  message.rows=3;
  message.value=draft??(state.occasion==="birthday"?
    `Happy birthday${p?`, ${displayName(p)}`:""}! Hope this makes your next game night a good one.`:
    "Hope this makes your next game night even more fun!");
  label.append(message);
  card.append(label,button("Add to cart",()=>addToCart(result,option,p,message.value.trim()),"primary"));
  card.hidden=false;
  renderCartContents();
  openDrawer("cart-panel");
}
function giftLabel(result) {
  return result.items.map(item=>item.name).join(" + ");
}
function rememberChoice(result,option,recipient) {
  state.chosen={result,option,recipient};
}
function savedIdeas(person) {
  return Array.isArray(person?.ideas)?person.ideas:[];
}
function saveIdea(choice,person) {
  const title=giftLabel(choice.result);
  const key=choice.result.items.map(item=>item.id).sort().join("|");
  if(savedIdeas(person).some(idea=>idea.key===key)) {
    pushMessage(`${title} is already in ${displayName(person)}’s saved gift ideas.`);
    return;
  }
  const before=person.id&&!person.demo?person:null;
  const idea={key,title,date:iso(today)};
  const updated={...person,id:before?.id||profileId(),demo:false,name:displayName(person),ideas:[...savedIdeas(person),idea]};
  if(selected===person.id) selected=updated.id;
  if(viewedId===person.id) viewedId=updated.id;
  profiles=[...profiles.filter(entry=>entry.id!==updated.id),updated];
  const durable=persist();
  refreshProfile();
  const message=pushMessage(durable?`Saved ${title} as a gift idea for ${updated.name}.`:`Added ${title} to ${updated.name}’s ideas for this session. Browser storage is unavailable.`);
  const actions=element("div",undefined,"actions");
  actions.append(button("View saved idea",()=>{
    const current=allProfiles().find(entry=>normal(displayName(entry))===normal(updated.name));
    if(current) viewFriend(current.id);
  }));
  const undo=button("Undo",()=>{
    const current=profiles.find(entry=>entry.id===updated.id);
    if(!current||!savedIdeas(current).some(entry=>entry===idea)) return;
    profiles=profiles.filter(entry=>entry.id!==updated.id);
    if(current!==updated||before) {
      profiles.push({...current,ideas:savedIdeas(current).filter(entry=>entry!==idea)});
    } else {
      const demo=allProfiles().find(entry=>normal(displayName(entry))===normal(updated.name));
      if(selected===updated.id) selected=demo?.id||"";
      if(viewedId===updated.id) viewedId=demo?.id||null;
    }
    persist();
    refreshProfile();
    undo.remove();
    pushMessage(`Removed ${title} from ${updated.name}’s saved ideas.`);
  });
  actions.append(undo);
  message.append(actions);
}
function matchGiftChoice(hint,choices,useCurrent=true) {
  const key=normal(hint);
  const implicit=/^(?:it|(?:this|that|the)(?: (?:gift|bundle|one|item|game))?)$/.test(key);
  if(implicit) return (useCurrent?state.chosen:null)||(choices.length===1?choices[0]:null);
  const order={
    first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,one:1,two:2,three:3
  };
  const ordinal=key.match(/^(?:the )?(first|second|third|fourth|fifth|sixth|one|two|three|\d{1,2})(?: (?:one|option|gift|bundle|item))?$/);
  if(ordinal) return choices[(order[ordinal[1]]||Number(ordinal[1]))-1];
  const exact=choices.filter(choice=>[giftLabel(choice.result),...choice.result.items.map(item=>item.name)].some(title=>normal(title)===key));
  if(exact.length===1) return exact[0];
  const partial=choices.filter(choice=>normal(giftLabel(choice.result)).includes(key));
  return partial.length===1?partial[0]:null;
}
function finishGiftCommand(command,choice) {
  if(command.kind!=="save"&&!choice.option) {
    pushMessage("I have this in your saved ideas. Choose an available recommendation to add it to the demo cart.");
    return;
  }
  if(command.kind==="cart") return addToCart(choice.result,choice.option,choice.recipient);
  if(command.kind==="preview") return renderCart(choice.result,choice.option,choice.recipient);
  rememberChoice(choice.result,choice.option,choice.recipient);
  saveIdea(choice,command.person);
}
function currentChoices() {
  if(state.results.length) return state.results;
  return cartItems.map(row=>({result:row.result,option:row.option,recipient:row.person}));
}
function routeGiftCommand(message) {
  if(state.pick) {
    const {command,choices}=state.pick;
    if(/^(?:cancel|never mind)$/.test(message)) {
      state.pick=null;
      pushMessage("Okay, I’ll leave it as it is.");
      return true;
    }
    const match=matchGiftChoice(message,choices,false);
    if(match) {
      state.pick=null;
      finishGiftCommand(command,match);
      return true;
    }
    if(/^(?:the )?(?:\d+|first|second|third|fourth|fifth|sixth)(?: (?:one|option|gift))?$/.test(message)) {
      pushMessage("I don’t see that option. Try its name or one of the numbers shown below.");
      return true;
    }
    state.pick=null;
  }
  const cart=message.match(/^(?:please |can you |could you |i d like to )?(?:add|put) (.+?) (?:to|in|into) (?:my |the )?cart(?: please)?$/);
  const preview=message.match(/^(?:please )?(?:preview|show me) (.+?)$/);
  const save=message.match(/^(?:please |can you |could you |i d like to )?(?:add|save) (.+?) (?:to|for) (.+?)(?: s profile| profile| please)?$/);
  if(!cart&&!preview&&!save) return false;
  let choices=currentChoices();
  if(!preview&&save&&!cart&&/^(?:my |the )?cart\b/.test(save[2])) return false;
  if(preview&&!choices.length&&!state.chosen) return false;
  const hint=(cart||preview||save)[1];
  const command={kind:cart?"cart":preview?"preview":"save"};
  if(command.kind==="save") {
    if(/^(?:(?:my|the) )?(?:wish ?list|saved|profile|gift history|favorites?)$/.test(save[2])) {
      pushMessage("Whose profile should I save it to? Try “save this gift for Maya.”");
      return true;
    }
    command.person=describeFriend(save[2]);
    if(!command.person) {
      pushMessage("Tell me which friend to save it for, such as “save this gift for Maya.”");
      return true;
    }
  }
  let match=matchGiftChoice(hint,choices);
  const specific=!/^(?:it|(?:this|that|the)(?: (?:gift|bundle|one|item|game))?|(?:the )?(?:first|second|third|fourth|fifth|sixth|\d+)(?: (?:one|option|gift|bundle|item))?)$/.test(hint);
  if(!match&&specific&&!preview) {
    const fromCart=cartItems.map(row=>({result:row.result,option:row.option,recipient:row.person}));
    match=matchGiftChoice(hint,fromCart,false);
  }
  if(!match&&specific&&command.kind==="save") {
    const item=products.find(product=>normal(product.name)===hint);
    if(item) match={result:{items:[item]},option:null,recipient:command.person};
  }
  if(match) {
    finishGiftCommand(command,match);
    return true;
  }
  if(preview&&specific) return false;
  if(!choices.length) {
    pushMessage("Tell me which gift to use by name, or choose one of the recommendations first.");
    return true;
  }
  state.pick={command,choices};
  const person=command.kind==="save"?` for ${displayName(command.person)}`:"";
  pushMessage(`Which gift should I use${person}? You can type its name or number.`);
  setQuick(choices.map((choice,index)=>({
    label:`${index+1}. ${giftLabel(choice.result)}`,
    run:()=>{
      state.pick=null;
      finishGiftCommand(command,choice);
    }
  })));
  return true;
}
function refineResults(message) {
  if(!state.results.length||state.pending) return false;
  if(/\b(?:more (?:ideas|choices|options|suggestions)|show (?:me )?more|anything else|other (?:gifts|ideas|options))\b/.test(message)) {
    for(const choice of state.results) state.seen.add(choice.result.items[0].id);
    showRanked(true);
    return true;
  }
  if(/\b(?:cheaper|less expensive|lower cost)\b/.test(message)&&!/\d/.test(message)) {
    const typical=state.chosen?.result.total??state.results[0].result.total;
    if(!Number.isFinite(typical)||typical<=0) return false;
    state.budget=(typical-1)/100;
    state.seen.clear();
    pushMessage(`I’ll look for a total below ${money(typical)}.`);
    advance();
    return true;
  }
  return false;
}

function showRanked(more=false) {
  const query=readQuery();
  const issue=referenceStatus(query);
  const results=rank(query,issue);
  const mode=state.mode==="bundle"?"bundles":"gifts";
  const context=state.service==="pickup"?"I checked pickup only. ":state.service==="shipping"?"I checked delivery only. ":"";
  if(!results.length) {
    if(more) {
      pushMessage("You’ve seen all the matches with these settings. Try a wider budget, a different date, or another kind of gift.");
      return;
    }
    state.results=[];
    state.chosen=null;
    pushMessage(`${issue?issue+" ":""}${context}I’m coming up empty with ${money(query.amount)} by ${prettyDate(query.deadline)}. Which can we flex: the budget, the date, or how you get it?`);
    setQuick([{label:"Change the budget",run:()=>askField("budget")},{label:"Change the date",run:()=>askField("deadline")},"Either pickup or delivery"]);
    return;
  }
  const lead=issue?`${issue} Here ${results.length===1?"is something similar":"are a few similar ideas"}.`:
    `I’d start with ${results[0].items[0].name}.`;
  const host=pushMessage(`${lead} ${context}I found ${results.length} ${mode==="gifts"&&results.length===1?"gift":mode==="bundles"&&results.length===1?"bundle":mode} under or at ${money(query.amount)} by ${prettyDate(query.deadline)} for ${query.zip}.`);
  host.classList.add("wide");
  const grid=element("div",undefined,"cards");
  const recipient=query.profile;
  state.results=results.map(result=>({result,option:result.best,recipient}));
  state.chosen=null;
  for(const [index,result] of results.entries()) {
    const product=result.items[0];
    const card=element("article",undefined,"card");
    card.append(element("span",state.mode==="bundle"?"Gift bundle":issue?"Alternative":index===0?"My first pick":"Gift idea","eyebrow"),
      element("h3",result.items.map(item=>item.name).join(" + ")),
      element("p",reasons(product,query),"hint"),
      element("p",money(result.total),"price"),
      element("p",fulfillmentLabel(result.best),"hint"));
    if(product.category==="video") card.append(element("p","Fictional demo video game","hint"));
    const actions=element("div",undefined,"actions");
    actions.append(button("Add to cart",()=>addToCart(result,result.best,recipient),"primary"),
      button("Preview gift",()=>renderCart(result,result.best,recipient),"ghost"));
    card.append(actions);
    grid.append(card);
  }
  host.append(grid);
  setQuick([state.mode==="bundle"?"Just one gift":"Make it a bundle",
    state.service==="pickup"?"Either pickup or delivery":"Pickup only",
    {label:"Change the budget",run:()=>askField("budget")},{label:"Change the date",run:()=>askField("deadline")},{label:"Open Friends",run:openFriends}]);
  moveToLatest();
}
const prompts = {
  style:{question:"What usually goes over well with them: quick laughs, something strategic, or a low-key game for the family?",choices:["Quick laughs","Strategy","Family game","Surprise me"],hint:"Tell me what they like…"},
  budget:{question:"What’s your max for the whole gift, including any delivery fee?",choices:["$25","$35","$50"],hint:"For example, $35"},
  deadline:{question:"When do you need it in hand?",choices:["Today","Tomorrow","In 7 days","No rush"],hint:"Try tomorrow, by Friday, or YYYY-MM-DD"},
  zip:{question:"What ZIP should I check? The demo has Berkeley (94704) and Oakland (94612).",choices:["94704","94612"],hint:"Enter a demo ZIP…"},
  service:{question:"Would you pick it up nearby, or should I stick to delivery?",choices:["Either pickup or delivery","Pickup only","Delivery only"],hint:"Pickup, delivery, or either?"}
};
function askField(field,clarify="") {
  state.pending=field;
  if(field==="budget") state.budget=null;
  if(field==="deadline"||field==="zip"||field==="service") state[field]="";
  const prompt=prompts[field];
  pushMessage(clarify || prompt.question);
  setQuick(prompt.choices);
  $("chat").placeholder=prompt.hint;
}
function advance() {
  if(!state.hasBrief) return askField("style");
  if(state.budget===null) return askField("budget");
  if(!state.deadline) return askField("deadline");
  if(!state.zip) return askField("zip");
  if(!state.service) return askField("service");
  state.pending="";
  $("chat").placeholder="Try ‘cheaper’, ‘pickup only’, or ‘make it a bundle’…";
  showRanked();
}
function birthdayFromChat(text) {
  const months=["january","february","march","april","may","june","july","august","september","october","november","december"];
  const standard=text.match(/^\s*\d{4}-(\d{2})-(\d{2})\s*$/);
  const numeric=standard||text.match(/^\s*(\d{1,2})[/-](\d{1,2})(?:[/-]\d{2,4})?\s*$/);
  const named=normal(text).match(/\b([a-z]+) (\d{1,2})(?:st|nd|rd|th)?\b/);
  const month=numeric?Number(numeric[1]):named?months.findIndex(m=>m===named[1]||m.slice(0,3)===named[1])+1:0;
  const day=Number(numeric?.[2]||named?.[2]||0);
  if(month>=1&&month<=12&&day>=1&&day<=new Date(2024,month,0).getDate()) return {month,day};
  return null;
}
function describeFriend(name) {
  const reference=name.trim().replace(/^(?:my|our) (?:friend|brother|sister|partner|cousin|coworker|colleague)\s+/i,"");
  const key=normal(reference);
  if(["he","him","she","her","his","they","them","their"].includes(key)) return profile();
  const existing=allProfiles().find(person=>normal(displayName(person))===key);
  if(existing) return existing;
  const valid=/^\p{L}[\p{L}'’.-]*(?:[ -]\p{L}[\p{L}'’.-]*){0,2}$/u.test(reference);
  const generic=/^(?:i|it|we|you|everyone|someone|somebody|nobody|anyone|people|kids|my|our|the|a|this|that|who|what|which|if|does|can|could|would|should|maybe|probably|gift|something)\b/;
  if(!valid||generic.test(key)||reference.length>40) return null;
  const nameForDisplay=reference===reference.toLowerCase()?
    reference.replace(/(^|[ -])\p{L}/gu,letter=>letter.toUpperCase()):reference;
  return {name:nameForDisplay,month:0,day:0,interests:"",dislikes:"",past:"",history:[]};
}
function splitFacts(text) {
  return text.split(/[!?;\n]+|\.(?=\s|$)/)
    .flatMap(clause=>clause.split(/,?\s+and\s+(?=(?:[\p{L}’'-]+(?:\s+[\p{L}’'-]+){0,2}\s+(?:likes?|loves?|prefers?|enjoys?|dislikes?|hates?|doesn.t|is into|was born)\b|(?:his|her|their|[\p{L}’-]+[’']s) birthday\b|i (?:gave|gifted|got|bought)\b))/iu))
    .map(clause=>clause.replace(/^\s*(?:also,?\s+|and\s+|please remember(?: that)?\s+|remember(?: that)?\s+)/i,"").trim())
    .filter(Boolean);
}
function splitGiftDate(raw) {
  const text=raw.trim();
  const dated=text.match(/\s+on\s+(\d{4}-\d{2}-\d{2}|[A-Za-z]+\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?)$/i);
  if(dated) {
    const dateText=dated[1];
    if(/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
      const date=parseDate(dateText);
      if(iso(date)===dateText && date<=today) return {title:text.slice(0,dated.index),date:dateText};
    } else {
      const birthday=birthdayFromChat(dateText);
      const year=Number(dateText.match(/\b\d{4}\b/)?.[0]||today.getFullYear());
      if(birthday) {
        const date=new Date(year,birthday.month-1,birthday.day);
        if(date<=today && date.getMonth()===birthday.month-1) return {title:text.slice(0,dated.index),date:iso(date)};
      }
    }
  }
  const relative=text.match(/\s+(yesterday|(?:for )?last Christmas|for Christmas|last year|last birthday|for (?:his|her|their) birthday)$/i);
  if(relative) {
    const phrase=relative[1].toLowerCase();
    if(phrase==="yesterday") return {title:text.slice(0,relative.index),date:iso(plusDays(today,-1))};
    if(phrase.includes("christmas")) {
      let date=new Date(today.getFullYear(),11,25);
      if(date>=today) date=new Date(today.getFullYear()-1,11,25);
      return {title:text.slice(0,relative.index),date:iso(date)};
    }
    return {title:text.slice(0,relative.index),date:"",note:relative[1]};
  }
  return {title:text,date:""};
}
function completedGift(clause) {
  const match=clause.match(/^i (?:gave|gifted|bought|got) (.+)$/i);
  if(!match) return null;
  const body=match[1];
  const known=allProfiles().find(person=>normal(body).startsWith(normal(displayName(person))+" "));
  const reversed=body.match(/^(.+?) (?:to|for) ((?:(?:my|our) (?:friend|brother|sister|partner|cousin|coworker|colleague) )?[\p{L}'’.-]+(?:[ -][\p{L}'’.-]+){0,2})$/iu);
  const forward=body.match(/^(?<relationship>(?:(?:my|our) (?:friend|brother|sister|partner|cousin|coworker|colleague) )?)(?<name>[\p{L}'’.-]+)\s+(?<gift>.+)$/iu)?.groups;
  const plausibleName=name=>Boolean(name&&(/^(?:him|her|them)$/i.test(name)||/^(?:my|our) /i.test(name)||/^\p{Lu}/u.test(name)||
    allProfiles().some(person=>normal(displayName(person))===normal(name))));
  const calendarTerm=name=>/^(?:christmas|valentine|new year|mother|father|birthday|holiday|thanksgiving|easter|his|her|their)\b/i.test(name);
  const fromForward=forward&&Boolean(forward.relationship||plausibleName(forward.name));
  const fromReverse=reversed&&plausibleName(reversed[2])&&!calendarTerm(reversed[2]);
  const name=known?displayName(known):fromReverse?reversed[2]:fromForward?forward.name:"";
  const candidate=known?body.slice(displayName(known).length).trim():fromReverse?reversed[1]:fromForward?forward.gift:"";
  if(!name||!candidate||/^(?:a|an|the|some|permission|advice|something|nothing)$/i.test(name)) return null;
  const reaction=candidate.match(/\s+and (?:he|she|they) (loved|liked|enjoyed|did not like|didn['’]t like) it$/i);
  const gift=splitGiftDate(reaction?candidate.slice(0,reaction.index):candidate);
  if(reaction) gift.note=[gift.note,`${reaction[1][0].toUpperCase()}${reaction[1].slice(1)} it`].filter(Boolean).join(" · ");
  gift.name=gift.title.replace(/^(?:a copy of|a|an|the)\s+/i,"").trim();
  if(!gift.name||gift.name.length>100||/^(?:it|this|that|something|gift|present)$/i.test(gift.name)) return null;
  delete gift.title;
  return {name,gift};
}
function rememberedTerms(text) {
  return text.replace(/[,.:]+$/,"").split(/\s*(?:,|\band\b)\s*/i)
    .map(term=>term.trim()).filter(term=>term&&term.length<=100)
    .filter(term=>!/^(?:it|that|this|something|them|him|her|a gift)$/i.test(term));
}
function patchPreference(draft,field,terms) {
  const opposing=field==="interests"?"dislikes":"interests";
  const names=new Set(terms.map(normal));
  const merged=new Map(giftNames(draft[field]).map(value=>[normal(value),value]));
  for(const term of terms) if(!merged.has(normal(term))) merged.set(normal(term),term);
  draft[field]=[...merged.values()].join(", ");
  draft[opposing]=giftNames(draft[opposing]).filter(value=>!names.has(normal(value))).join(", ");
}
function rememberChatFacts(text) {
  if(!autoSave||text.trim().endsWith("?")) return false;
  const relationship="(?:my|our) (?:friend|brother|sister|partner|cousin|coworker|colleague)";
  const relative=new RegExp(`\\b${relationship} ([\\p{L}’'-]+(?:[ -][\\p{L}’'-]+){0,2}),? who ((?:likes?|loves?|prefers?|enjoys?|dislikes?|hates?|is into) .+)$`,"iu");
  const preference=/^(.+?)\s+(likes?|loves?|prefers?|enjoys?|is into|dislikes?|hates?|doesn['’]t like|does not like|doesn['’]t enjoy|does not enjoy|avoids?)\s+(.+)$/i;
  const birthday=/^(?:(his|her|their) birthday is|(.+?)[’']s birthday is|(.+?) was born on)\s+(.+)$/i;
  const updates=new Map();
  const initial=splitFacts(text)[0]||"";
  const context=friendRequest(normal(initial));
  const explicit=initial.match(/\b(?:gift|present) for (?:(?:my|our) (?:friend|brother|sister|partner|cousin|coworker|colleague) )?([\p{Lu}][\p{L}'’-]*(?: [\p{Lu}][\p{L}'’-]*){0,2})(?=$|[,.:!?]|\s+(?:who|by|under|with)\b)/u);
  const namingNewRecipient=Boolean(context&&!context.view)||/\b(?:gift|present) for\b/i.test(initial);
  let active=context?.person||(explicit?describeFriend(explicit[1]):namingNewRecipient?null:profile());
  const put=(name,apply)=>{
    const person=/^(?:he|him|she|her|his|they|them|their)$/i.test(name.trim())?active:describeFriend(name);
    if(!person) return;
    const key=normal(displayName(person));
    const entry=updates.get(key)||{before:person.id&&!person.demo?person:null,draft:{...person,demo:false,name:displayName(person)},summary:[]};
    apply(entry.draft,entry.summary);
    if(!entry.summary.length) return;
    updates.set(key,entry);
    active=entry.draft;
  };
  for(const clause of splitFacts(text)) {
    const relativeFact=clause.match(relative);
    const like=(relativeFact?`${relativeFact[1]} ${relativeFact[2]}`:clause).match(preference);
    const born=clause.match(birthday);
    const gift=completedGift(clause);
    if(like) {
      const [,name,verb,value]=like;
      const values=value.split(/\s+(?:but|and)\s+(?=(?:likes?|loves?|prefers?|enjoys?|dislikes?|hates?|doesn['’]t like|does not like|avoids?|not)\b)/i);
      const secondary=/^(likes?|loves?|prefers?|enjoys?|dislikes?|hates?|doesn['’]t like|does not like|avoids?|not)\s+(.+)$/i;
      for(const [index,phrase] of values.entries()) {
        const continuation=index?phrase.match(secondary):null;
        const polarity=continuation?.[1]||verb;
        const field=/dislike|hate|doesn|does not|avoid|^not$/i.test(polarity)?"dislikes":"interests";
        const terms=rememberedTerms(continuation?.[2]||phrase);
        if(terms.length&&!/\b(?:maybe|might|probably|possibly|i think)\b/i.test(phrase)) {
          put(name,(draft,summary)=>{
            const old=JSON.stringify([draft.interests,draft.dislikes]);
            patchPreference(draft,field,terms);
            if(old!==JSON.stringify([draft.interests,draft.dislikes])) summary.push(`${field==="interests"?"likes":"avoids"} ${terms.join(", ")}`);
          });
        }
      }
    } else if(born) {
      const parsed=birthdayFromChat(born[4]);
      if(parsed) put(born[1]||born[2]||born[3],(draft,summary)=>{
        if(parsed.month===draft.month&&parsed.day===draft.day) return;
        Object.assign(draft,parsed);
        summary.push(`birthday ${birthdayLabel(draft)}`);
      });
    } else if(gift) {
      put(gift.name,(draft,summary)=>{
        const history=pastGifts(draft);
        const old=history.find(item=>normal(item.name)===normal(gift.gift.name));
        if(old && (!gift.gift.date||gift.gift.date===old.date) && (!gift.gift.note||gift.gift.note===old.note)) return;
        const record=old?{...old,...gift.gift,date:gift.gift.date||old.date,note:gift.gift.note||old.note}:gift.gift;
        draft.history=[record,...history.filter(item=>normal(item.name)!==normal(record.name))];
        draft.past=draft.history.map(item=>item.name).join(", ");
        summary.push(`past gift ${record.name}`);
      });
    }
  }
  if(!updates.size) return false;
  const isShopping=/\b(?:gift|present|shop) for\b|\b(?:i want to|help me|need to) (?:give|buy|find|get)\b/i.test(text);
  for(const {before,draft,summary} of updates.values()) {
    const stored={...draft,id:before?.id||profileId()};
    const previous=profile();
    profiles=[...profiles.filter(person=>person.id!==stored.id),stored];
    if(viewedId===draft.id) viewedId=stored.id;
    if(normal(displayName(stored))===normal(displayName(active))) {
      if(previous&&normal(displayName(previous))===normal(displayName(stored))) {
        selected=stored.id;
        refreshProfile();
      } else pickPerson(stored.id);
    }
    const savedHere=persist();
    const content=pushMessage(savedHere?
      `Saved for ${stored.name}: ${summary.join(" · ")}.`:
      `I’ll use this for ${stored.name} in this chat. Your browser blocked saving it for next time.`);
    const actions=element("div",undefined,"actions");
    actions.append(button("View profile",()=>viewFriend(stored.id)),button("Undo",()=>{
      if(profiles.find(person=>person.id===stored.id)!==stored) {
        pushMessage("That profile has a newer update. You can make a correction in chat.");
        return;
      }
      profiles=profiles.filter(person=>person.id!==stored.id);
      if(before) profiles.push(before);
      const restored=allProfiles().find(person=>normal(displayName(person))===normal(stored.name));
      if(viewedId===stored.id) viewedId=restored?.id||null;
      if(selected===stored.id) pickPerson(restored?.id||"");
      refreshProfile();
      showOccasions();
      persist();
      actions.remove();
      pushMessage(`Undid the update for ${stored.name}.`);
    }));
    content.append(actions);
  }
  showOccasions();
  if(!isShopping) {
    const name=displayName(active);
    setQuick([{label:`Find a gift for ${name}`,run:()=>handleMessage(`Find a gift for ${name}`)}, "Upcoming occasions"]);
    $("chat").placeholder=`Tell me more about ${name}…`;
  }
  return !isShopping;
}

function handleMessage(raw) {
  const text=raw.trim();
  if(!text) return;
  const message=normal(text);
  pushMessage(text,"shopper");
  if(routeGiftCommand(message)) return;
  if(refineResults(message)) return;
  if(/^(?:please )?(?:save this recipient|save (?:this|a) profile|save this person)$/.test(message)) {
    openFriends();
    pushMessage("Just say something like “Steven likes board games.” I can save it straight from chat.");
    return;
  }
  if(rememberChatFacts(text)) return;
  if(/^(?:friends|my friends|saved friends|show (?:me )?(?:my )?friends)$/.test(message)) return openFriends();
  if(/^(?:open (?:my |the )?cart|view (?:my )?cart|show (?:me )?(?:my )?cart|what s in (?:my |the )?cart|cart)$/.test(message)) return openCart();
  if(message==="continue shopping") return advance();
  const lookup=friendRequest(message);
  if(lookup?.person) {
    if(lookup.view) return viewFriend(lookup.person.id);
    const switched=lookup.person.id!==selected;
    pickPerson(lookup.person.id);
    if(switched) {
      const interests=giftNames(lookup.person.interests).slice(0,3).join(", ");
      const host=pushMessage(`I’ve pulled up ${displayName(lookup.person)}. ${interests?`They like ${interests}. `:""}I’ll skip anything in their gift history.`);
      const actions=element("div",undefined,"actions");
      actions.append(button(`View ${displayName(lookup.person)}’s profile`,()=>viewFriend(lookup.person.id)));
      host.append(actions);
    }
    if(lookup.person.interests||lookup.person.reaction) state.hasBrief=true;
  } else if(lookup?.view) {
    pushMessage(`I couldn’t find a saved profile for “${lookup.target}.” You can choose a friend or add a new one here.`);
    return openFriends();
  } else if(lookup&&/\bfor my (?:friend|brother|sister|cousin|partner|colleague|coworker)\b/.test(message)&&selected) {
    pickPerson("");
    pushMessage("I’ll treat this as a new recipient.");
  }
  if(/^(?:show (?:me )?)?(?:upcoming occasions|reminders|birthdays|holidays|upcoming birthdays)(?: please)?$/.test(message)) {
    showOccasions();
    showInline("occasion-panel","Here’s what’s coming up. We can start a gift search from any of these.");
    setQuick(["Gift memory","Birthday gift"]);
    return;
  }
  if(/^(?:show (?:me )?)?(?:gift memory|profiles|use a profile|save a recipient|add a recipient)(?: please)?$/.test(message)) {
    return openFriends();
  }
  if(/^(?:show (?:me )?)?(?:gift radar|trends|what s trending)$/.test(message)) {
    openRadar();
    return;
  }
  const pending=state.pending;
  state.seen.clear();
  parseMessage(text);
  if(!state.hasBrief&&(state.preferences.length||state.reference||
      state.mode==="bundle"||message==="surprise me"||(profile()&&message==="find a gift")||
      (pending==="style"&&!["birthday gift","a gift","gift"].includes(message)))) state.hasBrief=true;

  const zip=text.match(/\b\d{5}\b/)?.[0];
  if(zip&&!stores[zip]) return askField("zip","I only have demo inventory for 94704 and 94612. Which one should we use?");
  if(pending==="budget"&&state.budget===null) return askField("budget","What’s the most you’d like to spend? A number like 35 works.");
  if(state.deadline&&parseDate(state.deadline)<today) {
    state.deadline="";
    return askField("deadline","That date has passed. What’s the new deadline?");
  }
  if(pending==="deadline"&&!state.deadline) return askField("deadline","When should it be in hand? Try ‘tomorrow’, ‘by Friday’, or a date like YYYY-MM-DD.");
  if(pending==="service"&&!state.service) return askField("service","Which works for you: pickup, delivery, or either?");
  if(pending==="zip"&&!state.zip) return askField("zip");
  if(/^(?:something )?cheaper(?: please)?$/.test(message)&&state.budget!==null) return askField("budget","Sure. What new total should I stay under?");
  advance();
}
function openDrawer(id) {
  const drawers=[["radar","open-radar"],["profile-panel","open-friends"],["cart-panel","view-cart"]];
  for(const [panel,trigger] of drawers) {
    const open=panel===id;
    $(panel).hidden=!open;
    $(trigger).setAttribute("aria-expanded",String(open));
  }
  $("workspace").classList.toggle("drawer-open",Boolean(id));
}
function openRadar() {
  openDrawer("radar");
}
$("open-radar").addEventListener("click",()=>openDrawer($("radar").hidden?"radar":""));
$("close-radar").addEventListener("click",()=>{
  openDrawer("");
  $("open-radar").focus();
});
$("open-friends").addEventListener("click",()=> {
  if($("profile-panel").hidden) openFriends();
  else openDrawer("");
});
$("close-friends").addEventListener("click",()=>{
  openDrawer("");
  $("open-friends").focus();
});
document.addEventListener("keydown",event=>{
  if(event.key!=="Escape") return;
  const trigger=!$("profile-panel").hidden?"open-friends":!$("radar").hidden?"open-radar":!$("cart-panel").hidden?"view-cart":"";
  if(trigger) {
    openDrawer("");
    $(trigger).focus();
  }
});
$("view-cart").addEventListener("click",()=>{
  if($("cart-panel").hidden) openCart();
  else openDrawer("");
});
$("close-cart").addEventListener("click",()=>{
  openDrawer("");
  $("view-cart").focus();
});
$("chat-form").addEventListener("submit",event=>{
  event.preventDefault();
  const text=$("chat").value;
  $("chat").value="";
  handleMessage(text);
});
$("reset").addEventListener("click",()=>resetConversation(false));
$("recipient").addEventListener("change",()=>{
  viewedId=$("recipient").value;
  refreshProfile();
});
$("auto-save").checked=autoSave;
$("auto-save").addEventListener("change",()=>{
  autoSave=$("auto-save").checked;
  persist();
});
for(const id of ["lead","holidays"]) $(id).addEventListener("change",()=>{persist();showOccasions();});
$("lead").value=[3,7,14,30].includes(saved.lead)?String(saved.lead):"14";
$("holidays").checked=saved.holidays!==false;
resetConversation(false);
showOccasions();
showTrends();
refreshCartButton();
