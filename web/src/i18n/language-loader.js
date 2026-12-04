// Load complete language bundles before the caller changes any visible locale.
// A rejected download is evicted so an explicit retry can succeed offline later.
export function createLanguageLoader(loaders, install) {
  const loaded=new Set(),pending=new Map();
  const normalize=locale=>Object.hasOwn(loaders,locale)?locale:'en';
  function load(locale) {
    if(loaded.has(locale))return Promise.resolve();
    if(pending.has(locale))return pending.get(locale);
    const task=Promise.resolve().then(()=>loaders[locale]()).then(bundle=>{
      install(locale,bundle);loaded.add(locale);
    });
    pending.set(locale,task);
    const clear=()=>{if(pending.get(locale)===task)pending.delete(locale);};
    task.then(clear,clear);return task;
  }
  return async locale=>{
    const target=normalize(locale);
    await Promise.all(target==='en'?[load('en')]:[load('en'),load(target)]);
    return target;
  };
}
