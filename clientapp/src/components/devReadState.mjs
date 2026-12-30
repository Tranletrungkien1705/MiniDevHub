const integer=v=>Number.isSafeInteger(v)&&v>=0;
const text=v=>typeof v==='string';
export function exactPage(data,page,size,identity){
 if(!data||data.page!==page||data.pageSize!==size||!integer(data.total)||!integer(data.totalPages)||!Array.isArray(data.items)||data.items.length>size||data.items.length>data.total)return null;
 if(page<1||size<1||data.totalPages<1||page>data.totalPages||data.totalPages!==Math.max(1,Math.ceil(data.total/size))||data.items.length!==Math.min(size,Math.max(0,data.total-(page-1)*size)))return null;
 const ids=data.items.map(identity);if(ids.some(id=>!text(id)||!id)||new Set(ids).size!==ids.length)return null;
 return data;
}
export function exactDocList(data,page,size){
 return exactPage(data,page,size,d=>d&&text(d.slug)&&text(d.title)&&text(d.category)&&text(d.appName)&&integer(d.wordCount)&&Array.isArray(d.tags)?d.slug:null);
}
export function exactDoc(data,slug){
 return data?.meta?.slug===slug&&text(data.markdownContent)&&Array.isArray(data.relatedDocs)&&integer(data.meta.wordCount)&&integer(data.meta.lineCount)&&integer(data.meta.headingCount)?data:null;
}
export function exactRelease(data,id){
 return text(id)&&id.length>0&&data?.id===id&&['releaseCode','title','waveTag','targetApps','platformVersion','summary','highlightsMarkdown','author','status'].every(k=>text(data[k]))?data:null;
}
export function exactCommits(data,app){
 if(!app||!exactPage(data,1,25,x=>x?.id)||data.items.some(c=>c.app!==app||!text(c.sha)||!(/^[0-9a-f]{40,64}$/i.test(c.sha))))return null;
 return data.items;
}
export function visibleDevRead(ticket,state){return ticket&&state?.ticket===ticket?state:null;}
