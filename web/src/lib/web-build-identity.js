// Vite replaces this binding in a production build. Never fetch release.json
// to identify the executing bundle: a cached page could receive a newer file.
export function createWebBuildIdentity(binding, environment) {
  const unavailable = {schemaVersion: 1, scope: 'compiled-web-production-inputs',
    status: 'unavailable', sourceId: null, applicationVersion: null, inputFiles: null,
    basePath: null, mode: null, buildLabel: null};
  if (!binding || binding.schemaVersion !== 1 || typeof binding.sourceId !== 'string' ||
      !/^[a-f0-9]{64}$/.test(binding.sourceId) || typeof binding.applicationVersion !== 'string' ||
      !/^\d+\.\d+\.\d+(?:[-+][A-Za-z0-9.-]{1,48})?$/.test(binding.applicationVersion) ||
      !Number.isSafeInteger(binding.inputFiles) || binding.inputFiles < 1 || binding.inputFiles > 100000 ||
      typeof environment?.BASE_URL !== 'string' || !/^\/(?:[A-Za-z0-9._-]+\/)*$/.test(environment.BASE_URL) ||
      typeof environment.MODE !== 'string' || !/^[A-Za-z0-9_-]{1,48}$/.test(environment.MODE)) return unavailable;
  const label = typeof environment.VITE_BUILD_LABEL === 'string'
    ? environment.VITE_BUILD_LABEL.trim().replace(/\s+/gu, ' ').slice(0, 80).trimEnd() : '';
  return {schemaVersion: 1, scope: unavailable.scope, status: 'compiled',
    sourceId: binding.sourceId, applicationVersion: binding.applicationVersion, inputFiles: binding.inputFiles,
    basePath: environment.BASE_URL, mode: environment.MODE, buildLabel: label || null};
}

export function getWebBuildIdentity() {
  return createWebBuildIdentity(
    typeof __ALLMIIBO_WEB_SOURCE_BINDING__ === 'undefined' ? null : __ALLMIIBO_WEB_SOURCE_BINDING__,
    import.meta.env);
}
