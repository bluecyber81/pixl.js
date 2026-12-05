import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {createWebBuildIdentity} from '../src/lib/web-build-identity.js';

// Explicit production inputs only. No absolute host paths, mtimes, build output,
// tests, reports, installed node_modules or environment values enter SourceID.
export const SOURCE_FILES = Object.freeze([
  'index.html', 'vite.config.js', 'package.json', 'package-lock.json', 'LICENSE',
  'release_version.py', 'dateimanager_launcher.py', 'serve_local.py',
  'Start-Dateimanager.cmd', 'Start-Dateimanager-Direkt.cmd', 'Stop-Dateimanager.cmd',
  'Start-Dateimanager.ps1', 'Stop-Dateimanager.ps1',
  'scripts/build-capacity-app719.py', 'scripts/write-public-offline.mjs', 'scripts/web-source-binding.mjs', 'scripts/write-build-manifest.mjs', 'scripts/mobile-profile-view.js',
  'scripts/copy-license-notices.mjs', 'scripts/legacy-downloads.mjs', 'scripts/legacy-downloads.json',
  'scripts/package-portable.py', 'scripts/verify-portable.py', 'scripts/test-production-build.mjs'
]);
export const SOURCE_DIRECTORIES = Object.freeze(['src', 'public', 'third-party']);
const digest = value => createHash('sha256').update(value).digest('hex');

export function webSourceBinding(root) {
  root = fs.realpathSync(root);
  const release = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  if (typeof release.version !== 'string' || !/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]{1,48})?$/.test(release.version))
    throw new Error('Invalid production package version');
  const files = new Set([...SOURCE_FILES, `LIESMICH_${release.version.replaceAll('.', '_')}.txt`]);
  // Vite reads local mode configuration before compilation. Its bytes belong to
  // the source binding as well; only the hash, never its contents, is exported.
  for (const name of fs.readdirSync(root)) if (name === '.env' || name.startsWith('.env.')) files.add(name);
  function visit(relative) {
    const stat = fs.lstatSync(path.join(root, relative));
    if (stat.isSymbolicLink()) throw new Error('Production inputs must not be symbolic links');
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(path.join(root, relative)).sort()) visit(`${relative}/${name}`);
    } else if (stat.isFile()) files.add(relative);
    else throw new Error('Unexpected production input type');
  }
  for (const directory of SOURCE_DIRECTORIES) visit(directory);
  const entries = [...files].sort().map(relative => {
    const input = path.join(root, relative), stat = fs.lstatSync(input);
    if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Production input is not a regular file');
    const bytes = fs.readFileSync(input);
    return {path: relative, bytes: bytes.length, sha256: digest(bytes)};
  });
  return {schemaVersion: 1, applicationVersion: release.version, inputFiles: entries.length,
    sourceId: digest('allmiibo-web-production-inputs-v1\n' + JSON.stringify(entries))};
}

export function webSourceBindingPlugin(root) {
  let binding = null, config;
  return {
    name: 'allmiibo-compiled-web-source-binding',
    config(_config, {command}) {
      binding = command === 'build' ? webSourceBinding(root) : null;
      return {define: {__ALLMIIBO_WEB_SOURCE_BINDING__: JSON.stringify(binding)}};
    },
    configResolved(value) { config = value; },
    generateBundle() {
      if (!binding) throw new Error('Compiled source binding is missing');
      if (webSourceBinding(root).sourceId !== binding.sourceId)
        throw new Error('Production inputs changed during the build');
      const identity = createWebBuildIdentity(binding, {BASE_URL: config.base, MODE: config.mode,
        VITE_BUILD_LABEL: config.env.VITE_BUILD_LABEL});
      if (identity.status !== 'compiled') throw new Error('Unsupported compiled source identity');
      this.emitFile({type: 'asset', fileName: 'web-build-identity.json', source: JSON.stringify(identity, null, 2) + '\n'});
    }
  };
}

if (process.argv[1] && fs.existsSync(process.argv[1]) && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 2) throw new Error('Expected no arguments');
  console.log(JSON.stringify(webSourceBinding(fileURLToPath(new URL('../', import.meta.url)))));
}
