import { SYNC_LIMITS } from './sync-plan.js'
import { assertDeviceEntryName } from './portable-names.js'

// Capture browser drop entries while the event's data store is readable. The
// asynchronous directory walk must not access DataTransfer after dispatch.
export async function collectUploadDrop(dataTransfer, check = () => {}) {
  const items = Array.from(dataTransfer?.items || []).filter(item => item.kind === 'file')
  const roots = items.length ? items.map(item => ({
    entry: (item.getAsEntry || item.webkitGetAsEntry)?.call(item) || null,
    file: item.getAsFile?.() || null
  })) : Array.from(dataTransfer?.files || [], file => ({entry:null, file}))
  const fail = code => { throw Object.assign(new Error(code), {code}) }
  if (!roots.length) fail('DROP_EMPTY')
  let count = 0, bytes = 0, emptyDirectories = 0
  const files = []
  const step = (depth) => {
    check()
    if (++count > SYNC_LIMITS.maxEntries || depth > SYNC_LIMITS.maxDepth) fail('DROP_LIMIT')
  }
  const add = (file, path) => {
    check()
    if (!file || typeof file.arrayBuffer !== 'function' || !Number.isSafeInteger(file.size) || file.size < 0) fail('DROP_READ')
    const parts = path.split('/')
    if (parts.length > SYNC_LIMITS.maxDepth) fail('DROP_LIMIT')
    parts.forEach(assertDeviceEntryName)
    const isRootZip = parts.length === 1 && /\.zip$/iu.test(file.name)
    // Backup ZIPs use their own validator and limits, not the sync-file budget.
    if (!isRootZip) {
      bytes += file.size
      if (file.size > 2 * 1024 * 1024 || bytes > SYNC_LIMITS.maxBytes) fail('DROP_LIMIT')
    }
    files.push({file, relativePath:path})
  }
  const walk = async (entry, prefix, depth) => {
    step(depth)
    assertDeviceEntryName(entry.name)
    const path = prefix ? prefix + '/' + entry.name : entry.name
    if (entry.isFile && !entry.isDirectory) {
      const file = await new Promise((yes,no) => entry.file(yes,no))
      if (file?.name !== entry.name) fail('DROP_READ')
      add(file,path)
    } else if (entry.isDirectory && !entry.isFile) {
      const reader = entry.createReader()
      let hadChildren = false
      // Chromium returns at most 100 entries per call. Drain until empty.
      for (;;) {
        check()
        const page = await new Promise((yes,no) => reader.readEntries(yes,no))
        check()
        if (!page.length) break
        hadChildren = true
        for (const child of page) await walk(child,path,depth+1)
      }
      if (!hadChildren) ++emptyDirectories
    } else fail('DROP_READ')
  }
  for (const root of roots) {
    if (root.entry) await walk(root.entry,'',1)
    else {
      step(1)
      const file = root.file
      if (!file || typeof file.slice !== 'function') fail('DROP_READ')
      // A browser without directory entries can expose a directory as a File.
      // A read probe rejects an unreadable placeholder instead of uploading it.
      await file.slice(0,1).arrayBuffer()
      add(file,file.webkitRelativePath || file.name)
    }
  }
  check()
  if (!files.length) fail('DROP_EMPTY')
  const archives = files.filter(({file,relativePath}) => !relativePath.includes('/') && /\.zip$/iu.test(file.name))
  if (archives.length && (archives.length !== 1 || files.length !== 1 || emptyDirectories)) fail('DROP_MIXED_ZIP')
  return archives.length ? {kind:'zip',file:archives[0].file,emptyDirectories} : {kind:'sync',files,emptyDirectories}
}
