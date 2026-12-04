import {cacheKeys,supportedPaths} from '../../public/offline-core.mjs';
const held=new WeakMap();

// A live device operation keeps update activation and removal in other tabs waiting
// until the owner has finished. The browser releases the lock if the tab closes.
export function setOfflineActivity(owner,busy){
  if(!supportedPaths.includes(import.meta.env.BASE_URL)||!navigator.locks)return;
  const previous=held.get(owner);
  if(!busy){previous?.();held.delete(owner);return}
  if(previous)return;
  let release;
  const work=new Promise(done=>{release=done});
  held.set(owner,release);
  const keys=cacheKeys(new URL(import.meta.env.BASE_URL,location.origin));
  navigator.locks.request(keys.lock+'-activity',{mode:'shared'},()=>work).catch(()=>{held.delete(owner)});
}
