"use client";

import { supabase } from "@/lib/ncs-admin-business-client";

/**
 * Small, owner-authenticated same-origin fallback for the established Neon APIs.
 * Prefer the Neon owner cookie. If it expired on PC-B, use the CURRENT Supabase
 * owner session (if one exists). Never embed tokens, keys, or bypass auth.
 * No Supabase request at all when the Neon cookie is valid.
 */
async function ncsRawOwnerCloudFetch(input: string, init: RequestInit = {}): Promise<Response> {
  if (input !== "/api/ncs-supabase-new-bills-v60" && !input.startsWith("/api/ncs-core-cloud/")) throw new Error("NCS_CLOUD_SAME_ORIGIN_ONLY");
  // Both capture and commit must remain same-origin and authenticated.
  // Do not try to refresh Supabase unless the independent Neon owner cookie fails.
  const headers = new Headers(init.headers);
  const first = await fetch(input, { ...init, headers, credentials: "same-origin", cache: "no-store" });
  if (first.status !== 401) return first;
  let accessToken: string | undefined;
  try {
    const session = await Promise.race([
      supabase.auth.getSession(),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1400)),
    ]);
    accessToken = session?.data.session?.access_token;
  } catch { /* Owner must sign in again if both sessions are unavailable. */ }
  if (!accessToken) return first;
  const retryHeaders = new Headers(init.headers);
  retryHeaders.set("Authorization", `Bearer ${accessToken}`);
  return fetch(input, { ...init, headers: retryHeaders, credentials: "same-origin", cache: "no-store" });
}

// V56: only identical in-flight GETs are shared. Successful data is never cached.
// Mutations retain their original authentication, payload and response behavior.
type SharedReadV56 = {promise:Promise<Response>;controller:AbortController;waiters:Set<symbol>;settled:boolean};
type FailedReadV56 = {until:number;response?:Response;error?:unknown;attempt:number};
const readsV56=new Map<string,SharedReadV56>();
const failuresV56=new Map<string,FailedReadV56>();
function abortedV56(){return new DOMException("Request cancelled","AbortError");}
function joinReadV56(entry:SharedReadV56,signal?:AbortSignal|null):Promise<Response> {
  const token=Symbol();entry.waiters.add(token);
  return new Promise((resolve,reject)=>{
    let finished=false;
    const finish=(action:()=>void)=>{
      if(finished)return;finished=true;signal?.removeEventListener("abort",cancel);
      entry.waiters.delete(token);action();
      if(!entry.settled&&entry.waiters.size===0)entry.controller.abort();
    };
    const cancel=()=>finish(()=>reject(abortedV56()));
    signal?.addEventListener("abort",cancel,{once:true});
    entry.promise.then(response=>finish(()=>{try{resolve(response.clone());}catch(error){reject(error);}}),error=>finish(()=>reject(error)));
    if(signal?.aborted)cancel();
  });
}
export async function ncsOwnerCloudFetch(input:string,init:RequestInit={}):Promise<Response> {
  if(input !== "/api/ncs-supabase-new-bills-v60" && !input.startsWith("/api/ncs-core-cloud/"))throw new Error("NCS_CLOUD_SAME_ORIGIN_ONLY");
  if(init.signal?.aborted)throw abortedV56();
  const method=(init.method||"GET").toUpperCase();
  if(method!=="GET"||init.body!=null){
    const response=await ncsRawOwnerCloudFetch(input,init);
    if(response.ok)failuresV56.clear();
    return response;
  }
  const headers=Array.from(new Headers(init.headers).entries()).sort(([a],[b])=>a.localeCompare(b));
  // Authorization is part of the in-memory key; nothing is written to storage/logs.
  const key=JSON.stringify([input,headers]);
  const failed=failuresV56.get(key);
  if(failed&&Date.now()<failed.until){if(failed.response)return failed.response.clone();throw failed.error;}
  const existing=readsV56.get(key);if(existing)return joinReadV56(existing,init.signal);
  if(readsV56.size>=32)return ncsRawOwnerCloudFetch(input,init);
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),25000);
  const entry:SharedReadV56={promise:Promise.resolve(new Response()),controller,waiters:new Set(),settled:false};
  const rememberFailure=(failure:{response?:Response;error?:unknown})=>{
    const attempt=Math.min(6,(failed?.attempt||0)+1);
    if(failuresV56.size>=32&&!failuresV56.has(key))failuresV56.delete(failuresV56.keys().next().value!);
    failuresV56.set(key,{...failure,attempt,until:Date.now()+Math.min(300000,15000*2**(attempt-1))});
  };
  entry.promise=ncsRawOwnerCloudFetch(input,{...init,signal:controller.signal}).then(response=>{
    if(response.status===429||response.status>=500)rememberFailure({response:response.clone()});
    else failuresV56.delete(key);
    return response;
  }).catch(error=>{
    // Caller cancellation is not a server failure and never starts a backoff.
    if(!controller.signal.aborted)rememberFailure({error});
    throw error;
  }).finally(()=>{
    entry.settled=true;clearTimeout(timeout);
    if(readsV56.get(key)===entry)readsV56.delete(key);
  });
  readsV56.set(key,entry);
  return joinReadV56(entry,init.signal);
}
