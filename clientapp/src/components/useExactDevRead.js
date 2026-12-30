import {useEffect,useMemo,useState} from 'react';
import {visibleDevRead} from './devReadState.mjs';
export function useExactDevRead(url,revision,accept){
 const ticket=useMemo(()=>url?{url,revision}:null,[url,revision]),[state,setState]=useState(null);
 useEffect(()=>{
  if(!ticket)return;
  const ac=new AbortController();let active=true;
  fetch(ticket.url,{credentials:'include',cache:'no-store',redirect:'error',_vcRefreshRetried:true,signal:ac.signal}).then(r=>{if(!r.ok)throw Error('read failed');return r.json()}).then(raw=>{
   const payload=accept(raw);if(payload==null)throw Error('invalid identity');if(active&&!ac.signal.aborted)setState({ticket,payload,error:false});
  }).catch(()=>{if(active&&!ac.signal.aborted)setState({ticket,payload:null,error:true});});
  return()=>{active=false;ac.abort()};
 },[ticket]);
 const visible=visibleDevRead(ticket,state);
 return {data:visible?.payload??null,loading:Boolean(ticket&&!visible),error:visible?.error===true};
}
