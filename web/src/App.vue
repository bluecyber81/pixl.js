<template>

  <el-config-provider :locale="elementLocale"><main class="filemanager">
    <a class="skip-link" href="#file-workspace" @click="show_workspace('files')">{{ $t('workflow.skipToFiles') }}</a>
    <header class="app-header">
      <div class="brand-lockup"><span class="brand-mark" aria-hidden="true"><svg viewBox="0 0 32 32" fill="none"><rect x="4" y="6" width="24" height="20" rx="5"/><path d="M10 12h12M10 17h7M22 21h.01"/></svg></span>
        <div><p class="app-eyebrow">ALLMIIBO · LCD / OLED</p><h1>{{ $t('workflow.appTitle') }}</h1><p class="app-subtitle">{{ $t('tools.subtitle') }}</p></div>
      </div>
      <div class="header-tools">
      <ThemeSwitcher />
      <div class="header-language">
      <el-dropdown ref="languageMenu" trigger="click" class="international" popper-class="language-menu-popup" @command="handle_set_language">
        <el-button size="small" type="primary" @keydown.esc="$refs.languageMenu.handleClose()">{{ $t('lang.choose') }}</el-button>
        <template #dropdown><el-dropdown-menu>
          <el-dropdown-item :disabled="languageMode === 'auto'" command="auto">
            {{ $t('lang.auto') }}
          </el-dropdown-item>
          <el-dropdown-item :disabled="languageMode === 'zh_CN'" command="zh_CN" divided>
            {{ $t('lang.zhcn') }}
          </el-dropdown-item>
          <el-dropdown-item :disabled="languageMode === 'zh_TW'" command="zh_TW" divided>
            {{ $t('lang.zhtw') }}
          </el-dropdown-item>
          <el-dropdown-item :disabled="languageMode === 'en'" command="en" divided>
            {{ $t('lang.en') }}
          </el-dropdown-item>
          <el-dropdown-item :disabled="languageMode === 'es'" command="es" divided>
            {{ $t('lang.es') }}
          </el-dropdown-item>
          <el-dropdown-item :disabled="languageMode === 'ru_RU'" command="ru_RU" divided>
            {{ $t('lang.ru') }}
          </el-dropdown-item>
          <el-dropdown-item :disabled="languageMode === 'de_DE'" command="de_DE" divided>
            {{ $t('lang.de') }}
          </el-dropdown-item>
          <el-dropdown-item :disabled="languageMode === 'sv_SE'" command="sv_SE" divided>
            {{ $t('lang.sv') }}
          </el-dropdown-item>
          <el-dropdown-item :disabled="languageMode === 'ja_JP'" command="ja_JP" divided>
            {{ $t('lang.ja') }}
          </el-dropdown-item>
        </el-dropdown-menu></template>
      </el-dropdown>
    </div>
<el-button :type="connBtnType || 'primary'" size="small" @click="on_btn_ble_connect" :disabled="remoteActive || streamActive || disconnecting || connectionDisconnectLocked || (!!browserIssue && !connected && !connecting)">{{
              connBtnText
            }}</el-button></div>
    </header>
    <div class="version-context"><span>{{ $t('info.browserVersion') }} <strong>{{ browserVersionLabel }}</strong></span><span v-if="connected">{{ $t('info.deviceFirmware') }} <strong>{{ firmwareVersion || $t('info.unknown') }}</strong></span></div>
    <section class="quick-status" :aria-label="$t('workflow.quickStatus')">
      <div class="quick-status-main"><span class="connection-pill" :class="{online:connected}">{{ $t(connectionSummaryKey) }}<span v-if="connected && deviceNickname" class="connected-nickname"> · {{ deviceNickname }}</span></span>
      <span v-if="connected" class="quick-location">{{ current_dir || $t('workflow.chooseDrive') }}</span>
      <span v-else class="quick-location">{{ $t(demoMode ? 'workflow.previewShort' : 'workflow.connectHint') }}</span></div>
      <span v-if="quickFreeSpace" class="quick-storage">{{ statusDriveInfo.label }}: {{ $t('workflow.freeSpace',{bytes:quickFreeSpace}) }}</span>
      <div class="status-links">
        <a class="guide-link" :href="guideUrl + '#flash'" target="_blank" rel="noopener noreferrer">{{ $t('workflow.lcdGuide') }}</a>
        <a class="guide-link" :href="guideUrl + '#oled'" target="_blank" rel="noopener noreferrer">{{ $t('workflow.oledGuide') }}</a>
        <button type="button" @click="show_device_panel">{{ $t('workflow.deviceDetails') }}</button>
      </div>
    </section>
    <BluetoothModeSwitch v-if="bluetoothModeGuideVisible" :locale="language" :current="currentBluetoothMode" :blocked="modeSwitchBlocked" :remote-file-handoff="modeRemoteFileHandoff" :perform="perform_mode_step" />
    <p v-if="recoveryNotice" class="notice recovery-status" role="status">{{ recoveryNotice }}</p>
    <p v-if="browserIssue" class="notice" role="status">{{ $t('tools.' + browserIssue) }}
      <a v-if="browserIssue === 'appleBluetooth'" :href="guideUrl + '#iphone'">{{ $t('tools.appleBluetoothHelp') }}</a>
    </p>
    <div v-if="connected && activeWorkspace==='files'" class="connected-quick-actions" :aria-label="language.startsWith('de')?'Schnellzugriff':'Quick access'">
      <button type="button" @click="show_workspace('backup')">{{ language.startsWith('de')?'Vergleich & Sicherung':'Compare & backup' }}</button>
      <button type="button" @click="show_device_panel">{{ language.startsWith('de')?'Diagnose':'Diagnostics' }}</button>
    </div>
    <div class="app-layout">
    <nav v-panel-height:nav class="workspace-nav" :aria-label="$t('workflow.workspaces')">
      <button type="button" @click="show_workspace('files')" :aria-current="activeWorkspace === 'files' ? 'page' : undefined" aria-controls="file-workspace"><span class="workspace-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M3 7h7l2 2h9v11H3z"/><path d="M3 7V4h7l2 3h7"/></svg></span><span><strong>{{ studio.files }}</strong><small>{{ studio.filesBrief }}</small></span><span class="workspace-arrow" aria-hidden="true">↗</span></button>
      <button type="button" @click="show_workspace('transfer')" :aria-current="activeWorkspace === 'transfer' ? 'page' : undefined" aria-controls="transfer-workspace"><span class="workspace-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5"/></svg></span><strong>{{ studio.transfer }}</strong></button>
      <button type="button" @click="show_workspace('remote')" :aria-current="activeWorkspace === 'remote' ? 'page' : undefined" aria-controls="remote-workspace"><span class="workspace-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><rect x="3" y="5" width="18" height="14" rx="4"/><path d="M7 12h6m-3-3v6m6-4h.01m3 3h.01"/></svg></span><span><strong>{{ studio.remote }}</strong><small>{{ studio.remoteBrief }}</small></span><span class="workspace-arrow" aria-hidden="true">↗</span></button>
      <button type="button" @click="show_workspace('extras')" :aria-current="activeWorkspace === 'extras' ? 'page' : (!['files','transfer','remote'].includes(activeWorkspace) ? 'location' : undefined)" aria-controls="extras-workspace"><span class="workspace-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></span><strong>{{ studio.extras }}</strong></button>
      <div class="studio-extra-nav" role="group" :aria-label="studio.tools">
        <p class="studio-extra-caption">{{ studio.tools }}</p>
        <button type="button" @click="show_workspace('backup')" :aria-current="activeWorkspace === 'backup' ? 'page' : undefined" aria-controls="backup-workspace"><span class="workspace-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M4 5h16v15H4zM4 9h16M9 5v4m-1 6h8m-4-3v6"/></svg></span><span><strong>{{ studio.backup }}</strong><small>{{ studio.backupBrief }}</small></span></button>
        <button type="button" @click="show_workspace('update')" :aria-current="activeWorkspace === 'update' ? 'page' : undefined" aria-controls="update-workspace"><span class="workspace-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M4 10a8 8 0 0 1 14-4l2 2m0-5v5h-5M20 14a8 8 0 0 1-14 4l-2-2m0 5v-5h5"/></svg></span><span><strong>{{ studio.update }}</strong><small>{{ studio.updateBrief }}</small></span></button>
        <button type="button" @click="show_workspace('stream')" :aria-current="activeWorkspace === 'stream' ? 'page' : undefined" aria-controls="stream-workspace"><span class="workspace-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 16 6-6 4 4 3-3 5 5"/><circle cx="16" cy="8" r="1.5"/></svg></span><span><strong>{{ studio.stream }}</strong><small>{{ studio.streamBrief }}</small></span></button>
        <button type="button" @click="show_workspace('device')" :aria-current="activeWorkspace === 'device' ? 'page' : undefined" aria-controls="device-overview"><span class="workspace-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M3 13h4l3-7 4 12 3-5h4"/><rect x="2" y="3" width="20" height="18" rx="4"/></svg></span><span><strong>{{ studio.device }}</strong><small>{{ studio.deviceBrief }}</small></span></button>
        <button type="button" @click="show_workspace('catalogue')" :aria-current="activeWorkspace === 'catalogue' ? 'page' : undefined" aria-controls="catalogue-workspace"><span class="workspace-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3zm0 9 8-4.5M12 12 4 7.5M12 12v9"/></svg></span><span><strong>{{ studio.catalogue }}</strong><small>{{ studio.catalogueBrief }}</small></span></button>
      </div>
      <DeviceStorageCard :connected="connected" :nickname="deviceNickname" :firmware-version="firmwareVersion" :drive="statusDriveInfo" :directory="current_dir" :entries="folderEntryCount" :locale="language" :upload-disabled="write_disabled()" :cleanup-supported="lcdCleanupSupported" :cleanup="storageCleanup" :cleanup-observed-at="storageCleanupObservedAt" @upload="on_btn_upload" />
    </nav>
    <div class="workspace-body">
    <section v-show="activeWorkspace === 'transfer'" id="transfer-workspace" ref="transferWorkspace" tabindex="-1" class="workspace-panel action-workspace">
      <h2>{{ studio.transfer }}</h2>
      <TransferStart :locale="language" :connected="connected" :connecting="connecting" :unsupported="!!browserIssue" :busy="busy || remoteActive || streamActive || disconnecting" :read-only="connected && deviceWriteBlocked" :directory="current_dir" @connect="on_btn_ble_connect" @folder="show_workspace('files')" @files="on_btn_upload" @demo="show_transfer_demo" @catalogue="show_workspace('catalogue')" />
      <p>{{ language.startsWith('de') ? 'Zielordner' : 'Destination folder' }} <strong>{{ current_dir || $t('workflow.chooseDrive') }}</strong></p>
      <div class="workspace-actions">
        <el-button type="primary" @click="on_btn_upload" :disabled="write_disabled()">{{ $t('menu.upload') }}</el-button>
        <el-button @click="open_sync" :disabled="btn_disabled() || upload_diag_visible">{{ $t('info.syncOpen') }}</el-button>
        <el-button @click="open_zip" :disabled="btn_disabled() || upload_diag_visible">{{ $t('workflow.zipTitle') }}</el-button>
        <el-button @click="show_workspace('files')">{{ language.startsWith('de') ? 'Ordner wählen' : 'Choose folder' }}</el-button>
      </div>
      <TransferJobs v-if="visitedWorkspaces.has('transfer')" :locale="language" :revision="evidenceRevision" :binding="transferJobBinding" :refresh-key="syncJobRefresh" :dialog-open="syncDialog" :in-flight="activeTransferJob" :device-binding="transferJobIdentity" :resume="syncResume" :blocked="busy || disconnecting || remoteActive || streamActive || syncDialog || zipDialog || upload_diag_visible" :verify="verify_transfer_job" @load-selection="open_transfer_selection" @busy="jobAuditBusy=$event" @stored="evidenceRevision++" @unsaved="jobAuditUnsaved=$event">
        <template #unsaved>
          <p v-if="evidenceWriteWarning" role="status">{{ evidenceWriteWarning }}</p>
          <div v-if="unsavedUploadOutcome"><button type="button" @click="persist_upload_outcome()">{{ language.startsWith('de') ? 'Auftragsbeleg lokal sichern' : 'Save job evidence locally' }}</button><button type="button" @click="export_pending_outcome">{{ language.startsWith('de') ? 'Auftragsbeleg exportieren' : 'Export job evidence' }}</button></div>
        </template>
      </TransferJobs>
      <UploadRunComparison v-if="visitedWorkspaces.has('transfer')" :locale="language" />
    </section>
    <section v-show="activeWorkspace === 'extras'" id="extras-workspace" ref="extrasWorkspace" tabindex="-1" class="workspace-panel action-workspace">
      <h2>{{ studio.extras }}</h2>
      <div class="extras-actions">
          <button type="button" @click="show_workspace('backup')" :aria-current="activeWorkspace === 'backup' ? 'page' : undefined" aria-controls="backup-workspace"><span class="studio-tool-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M4 5h16v15H4zM4 9h16M9 5v4m-1 6h8m-4-3v6"/></svg></span><span><strong>{{ studio.backup }}</strong><small>{{ studio.backupBrief }}</small></span></button>
          <button type="button" @click="show_workspace('update')" :aria-current="activeWorkspace === 'update' ? 'page' : undefined" aria-controls="update-workspace"><span class="studio-tool-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M4 10a8 8 0 0 1 14-4l2 2m0-5v5h-5M20 14a8 8 0 0 1-14 4l-2-2m0 5v-5h5"/></svg></span><span><strong>{{ studio.update }}</strong><small>{{ studio.updateBrief }}</small></span></button>
          <button type="button" @click="show_workspace('stream')" :aria-current="activeWorkspace === 'stream' ? 'page' : undefined" aria-controls="stream-workspace"><span class="studio-tool-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="m3 16 6-6 4 4 3-3 5 5"/><circle cx="16" cy="8" r="1.5"/></svg></span><span><strong>{{ studio.stream }}</strong><small>{{ studio.streamBrief }}</small></span></button>
          <button type="button" @click="show_workspace('device')" :aria-current="activeWorkspace === 'device' ? 'page' : undefined" aria-controls="device-overview"><span class="studio-tool-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M3 13h4l3-7 4 12 3-5h4"/><rect x="2" y="3" width="20" height="18" rx="4"/></svg></span><span><strong>{{ studio.device }}</strong><small>{{ studio.deviceBrief }}</small></span></button>
          <button type="button" @click="show_workspace('catalogue')" :aria-current="activeWorkspace === 'catalogue' ? 'page' : undefined" aria-controls="catalogue-workspace"><span class="studio-tool-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3zm0 9 8-4.5M12 12 4 7.5M12 12v9"/></svg></span><span><strong>{{ studio.catalogue }}</strong><small>{{ studio.catalogueBrief }}</small></span></button>
          <button type="button" @click="show_figure_import" aria-controls="catalogue-workspace"><span class="studio-tool-icon" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3zm0 9 8-4.5M12 12 4 7.5M12 12v9"/></svg></span><strong>{{ $t('workflow.startFigure') }}</strong></button>
      </div>
      <div id="versions-downloads" ref="downloadsEntry" tabindex="-1"><VersionsDownloads :busy="busy || diagnosticsBusy || upload_diag_visible" @prepare-lcd-test="prepare_dfu_update()" :offline-blocked="publicOfflineBusy" v-if="visitedWorkspaces.has('extras')" :delivery="archiveLinks" :connected="connected" :version="firmwareVersion" :boot="bootInfo" :reference="currentDfuReference" :locale="language" /></div>
    </section>
    <ScreenAwake :active="screenAwakeActive" :locale="language" />
    <p v-if="collectionBusy" class="background-work" role="status">{{ language === 'de_DE' ? 'Sammlungsprüfung oder Figurenübertragung läuft …' : 'Collection check or figure transfer running …' }} <button type="button" @click="show_workspace('catalogue')">{{ language === 'de_DE' ? 'Vorgang anzeigen' : 'Show operation' }}</button></p>
    <p v-if="searchBusy" class="background-work" role="status">{{ language === 'de_DE' ? 'Gerätesuche läuft…' : 'Device search running…' }} <button type="button" @click="show_workspace('files')">{{ language === 'de_DE' ? 'Suche anzeigen' : 'Show search' }}</button></p>
    <details v-show="activeWorkspace === 'remote'" id="remote-workspace" ref="remoteWorkspace" class="remote-workspace"><summary>{{ language === 'de_DE' ? 'Fernbedienung · Menü und Dateien' : 'Remote control · menu and files' }}</summary><RemoteControl :visible="activeWorkspace === 'remote'" ref="modeRemote" v-if="visitedWorkspaces.has('remote')" :locale="language" :blocked="connected || connecting || disconnecting || busy || streamActive" :handoff-file-connection="on_remote_file_handoff" @active="remoteActive = $event" /></details>
    <details v-show="activeWorkspace === 'stream'" id="stream-workspace" ref="streamWorkspace" class="workspace-panel"><summary>{{ language === 'de_DE' ? 'Bild & Video · BLE-Bildempfang' : 'Image & video · BLE image receiver' }}</summary><BleImageSender v-if="activeWorkspace === 'stream'" ref="modeStream" :locale="language" :blocked="connected || connecting || disconnecting || busy || remoteActive" @active="streamActive = $event" @sending="streamSending = $event" @exporting="streamExporting = $event" /></details>
    <section v-if="transfer && !upload_diag_visible && !zipDialog && !syncDialog" class="transfer-panel">
      <span class="visually-hidden" role="status" aria-live="polite">{{ $t('tools.' + transfer.phase) }}</span>
      <strong>{{ $t('tools.' + transfer.phase) }}</strong>
      <span class="transfer-path">{{ transfer.path }}</span>
      <progress v-if="backupReadTime && transfer.phase === 'verifying'" :value="transfer.timing.completed" :max="transfer.timing.total" :aria-label="$t('tools.verifying')"></progress>
      <progress v-else :value="Number.isSafeInteger(transfer.total) ? transferPercent : undefined" max="100" :aria-label="$t('tools.transfer')"></progress>
      <template v-if="!backingUp || transfer.phase === 'reading'">
        <span v-if="Number.isSafeInteger(transfer.total)">{{ transferPercent }}%</span>
        <span>{{ format_size(transfer.done) }}<template v-if="Number.isSafeInteger(transfer.total)"> / {{ format_size(transfer.total) }}</template></span>
        <span v-if="Number.isSafeInteger(transfer.filesTotal)">{{ $t('workflow.backupFiles',{done:transfer.filesDone,total:transfer.filesTotal}) }}</span>
      </template>
      <span v-if="backupReadTime && transfer.phase === 'listing'">{{ $t('workflow.backupListing',{folders:transfer.foldersListed,files:transfer.filesTotal}) }}</span>
      <span v-if="backupReadTime && transfer.phase === 'verifying'">{{ $t('workflow.backupVerifying',{done:transfer.timing.completed,total:transfer.timing.total}) }}</span>
      <span v-if="transferStats?.bytesPerSecond != null">{{ format_size(Math.round(transferStats.bytesPerSecond)) }}/s</span>
      <template v-if="backupReadTime">
        <span>{{ $t('workflow.backupElapsed',{time:formatReadDuration(backupReadTime.jobSeconds)}) }}</span>
        <strong v-if="!cancellingBackup && backupReadTime.remainingSeconds != null">{{ $t('workflow.backupRemaining',{time:formatReadDuration(backupReadTime.remainingSeconds)}) }}</strong>
        <small v-else-if="!cancellingBackup && backupReadTime.waiting && transfer.phase !== 'archiving'">{{ $t('workflow.backupWaiting') }}</small>
        <small v-else-if="!cancellingBackup && transfer.phase === 'reading'">{{ $t('workflow.backupEstimating') }}</small>
      </template>
      <template v-else-if="!backingUp">
        <span v-if="transferStats?.etaSeconds != null">{{ $t('info.remaining', { seconds: Math.ceil(transferStats.etaSeconds) }) }}</span>
        <span v-if="transferStats?.stalled">{{ $t('info.waiting') }}</span>
        <small class="transfer-estimate-hint">{{ $t('info.estimateHint') }}</small>
      </template>
      <button v-if="zipBusy || syncing || backingUp || pendingUploads || pendingDownloads" type="button" @click="cancel_transfer" :disabled="transferCancelling">{{ $t('tools.cancel') }}</button>
      <span v-if="cancellingBackup">{{ $t('tools.cancelling') }}</span>
      <span v-if="cancellingUploads">{{ $t('info.finishingCommit') }}</span>
    </section>
    <section v-if="syncResume" class="backup-resume sync-resume" aria-live="polite">
      <strong>{{ $t('info.uploadPaused') }}</strong>
      <p><template v-if="syncResume.folderName">{{ syncResume.folderName }} · </template>{{ syncResume.plan.rootPath }} · {{ $t('info.uploadCheckpoint', { done: syncResume.job.completed.length, total: syncResume.selectedPaths.length }) }}</p>
      <p>{{ $t('info.uploadResumeHint') }}</p>
      <p v-if="syncWorkingFolder?.stagePath">{{ $t('info.folderStage', {path:syncWorkingFolder.stagePath}) }}</p>
      <button type="button" class="sync-resume-continue" @click="resume_sync" :disabled="deviceWriteBlocked || !syncResumeMatches || busy || disconnecting || upload_diag_visible || syncDialog || zipDialog">{{ $t('info.uploadContinue') }}</button>
      <button type="button" :disabled="busy" @click="forget_sync">{{ $t('info.uploadForget') }}</button>
    </section>
    <section v-if="backupCanResume" class="backup-resume">
      <strong>{{ $t('workflow.resumeTitle') }}</strong>
      <p>{{ backupResumeInfo.rootPath }} · {{ $t('workflow.cached', {count:backupResumeInfo.files,bytes:format_size(backupResumeInfo.bytes)}) }}</p>
      <p>{{ $t('workflow.resumeHint') }}</p>
      <details><summary>{{ $t('workflow.resumeLimitsTitle') }}</summary><p>{{ $t('workflow.resumeLimits') }}</p></details>
      <button type="button" @click="on_backup(true)" :disabled="deviceWriteBlocked || !backupResumeMatches || busy || disconnecting || upload_diag_visible">{{ $t('workflow.resume') }}</button>
      <button type="button" @click="discard_backup_checkpoint" :disabled="busy || backupResumeInfo.busy">{{ $t('workflow.discard') }}</button>
    </section>
    <section v-if="lastBackup" class="backup-ready" role="status">
      <span class="backup-archive">
        <strong>{{ $t(backupReadSummary ? 'tools.readyArchive' : 'tools.previousArchive') }}</strong> {{ lastBackup.filename }}
        <small v-if="backupReadSummary">
          {{ $t('tools.backupFresh', { count: backupReadSummary.freshFiles, bytes: format_size(backupReadSummary.freshBytes) }, backupReadSummary.freshFiles) }}
          · {{ $t('tools.backupReused', { count: backupReadSummary.reusedFiles, bytes: format_size(backupReadSummary.reusedBytes) }, backupReadSummary.reusedFiles) }}
        </small>
        <small>{{ $t(lastBackup.savedConfirmed ? 'tools.backupSaved' : lastBackup.downloadRequested ? 'tools.backupDownloadPending' : 'tools.backupUnsaved') }}</small>
        <small v-if="lastBackup.saveStatus === 'cancelled'">{{ $t('tools.backupSaveCancelled') }}</small>
      </span>
      <button type="button" @click="lastBackup = null" :disabled="lastBackup.saving">{{ $t('info.discard') }}</button>
      <button v-if="lastBackup.downloadRequested && !lastBackup.savedConfirmed" type="button" @click="confirm_backup_saved" :disabled="lastBackup.saving">{{ $t('tools.confirmBackupSaved') }}</button>
      <button type="button" @click="save_last_backup" :disabled="lastBackup.saving">{{ $t(lastBackup.saving ? 'tools.savingBackup' : 'tools.saveBackup') }}</button>
    </section>
    <section v-if="lastDownload" class="backup-ready" role="status">
      <span>{{ $t('info.downloadReady') }} {{ lastDownload.filename }}</span>
      <button type="button" @click="save_last_download">{{ $t('info.saveFile') }}</button>
      <button type="button" @click="lastDownload = null">{{ $t('info.discard') }}</button>
    </section>
    <div v-if="lastTransfer" class="backup-hint" role="status">
      <p>{{ $t('info.lastTransfer') }}: {{ $t('info.kind_' + lastTransfer.kind) }} · {{ $t('info.result_' + lastTransfer.status) }} · {{ format_size(lastTransfer.bytes) }}<span v-if="lastTransfer.verified"> · SHA-256 ✓</span></p>
      <template v-if="lastTransfer.measurement?.scope === 'completed-browser-folder-sync'">
        <p>{{ language.startsWith('de') ? 'Ausführung (inkl. Prüfung/Commit)' : 'Execution (incl. checks/commit)' }}: {{ (lastTransfer.measurement.executionMs/1000).toFixed(3) }} s<span v-if="lastTransfer.measurement.executionBytesPerSecond != null"> · {{ lastTransfer.measurement.executionBytesPerSecond }} B/s</span></p>
        <p v-if="lastTransfer.measurement.comparisonMs != null || lastTransfer.measurement.selectionToCompletionMs != null">
          <span v-if="lastTransfer.measurement.comparisonMs != null">{{ language.startsWith('de') ? 'Vergleich' : 'Comparison' }}: {{ (lastTransfer.measurement.comparisonMs/1000).toFixed(3) }} s </span>
          <span v-if="lastTransfer.measurement.selectionToCompletionMs != null">· {{ language.startsWith('de') ? 'Ab Auswahl (inkl. Wartezeit)' : 'Since selection (incl. wait)' }}: {{ (lastTransfer.measurement.selectionToCompletionMs/1000).toFixed(3) }} s<span v-if="lastTransfer.measurement.selectionBytesPerSecond != null"> · {{ lastTransfer.measurement.selectionBytesPerSecond }} B/s</span></span>
        </p>
        <p v-if="lastTransfer.measurement.groups">{{ language.startsWith('de') ? 'Bestätigte Gruppen: Zwischenordner / geschützt / Fenster' : 'Confirmed groups: staged / guarded / windowed' }}: {{ lastTransfer.measurement.groups.stagedGroups }} / {{ lastTransfer.measurement.groups.guardedGroups }} / {{ lastTransfer.measurement.groups.windowedGroups }} · {{ language.startsWith('de') ? 'Achtergruppen' : 'eight-file groups' }}: {{ lastTransfer.measurement.groups.bySize[7] }} · {{ language.startsWith('de') ? 'Einser-/Zweierfenster' : 'one-/two-frame windows' }}: {{ lastTransfer.measurement.groups.oneFrameWindows }} / {{ lastTransfer.measurement.groups.twoFrameWindows }}</p>
        <p v-else>{{ language.startsWith('de') ? 'Keine gültige Gruppenmessung verfügbar.' : 'No valid group measurement available.' }}</p>
        <template v-if="lastTransfer.measurement.selection">
          <p>{{ language.startsWith('de') ? 'Bestätigte Dateien · gruppiert / einzeln' : 'Confirmed files · grouped / single' }}: {{ lastTransfer.measurement.selection.groupedFiles }} / {{ lastTransfer.measurement.selection.singleFiles }}</p>
          <p v-for="reason in lastTransfer.measurement.selection.fallbackReasons" :key="reason.code">{{ language.startsWith('de') ? reason.de : reason.en }}<span v-if="reason.files"> ({{ reason.files }})</span></p>
        </template>
        <button type="button" @click="save_transfer_measurement">{{ language.startsWith('de') ? 'Uploadmessung als CSV speichern' : 'Save upload measurement as CSV' }}</button>
      </template>
      <p v-if="lastTransfer.kind === 'sync' && lastTransfer.postVerification">
        <template v-if="lastTransfer.postVerification.status === 'verified'">{{ language.startsWith('de') ? 'Unabhängig geprüfte Dateien (Inhalt und Raw128)' : 'Files independently verified (content and Raw128)' }}: {{ lastTransfer.postVerification.files }}</template>
        <template v-else>{{ language.startsWith('de') ? 'Unabhängige Rückleseprüfung' : 'Independent readback' }}: {{ lastTransfer.postVerification.status === 'cancelled' ? (language.startsWith('de') ? 'abgebrochen' : 'cancelled') : (language.startsWith('de') ? 'fehlgeschlagen' : 'failed') }}</template>
        · {{ (lastTransfer.postVerification.elapsedMs / 1000).toLocaleString(language.startsWith('de') ? 'de-DE' : 'en-GB', {minimumFractionDigits: 3, maximumFractionDigits: 3}) }} s
      </p>
      <UploadPhaseSummary v-if="lastTransfer.kind === 'sync' && lastTransfer.phaseObservation" :observation="lastTransfer.phaseObservation" :locale="language" />
    </div>
    <section v-if="recoveryNotes.length" class="notice error" role="alert">
      <strong>{{ $t('info.recoveryTitle') }}</strong><p>{{ $t('info.recoveryHint') }}</p>
      <pre v-for="(note, index) in recoveryNotes" :key="index" class="recovery-note">{{ note }}</pre>
      <button type="button" @click="recoveryNotes = []">{{ $t('info.discard') }}</button>
    </section>
    <p v-if="enteringDfu" class="notice" role="status">{{ $t('info.enteringDfu') }}</p>
    <section v-show="activeWorkspace === 'files'" class="files-workspace" id="file-workspace" ref="fileWorkspace" tabindex="-1" :aria-label="$t('workflow.filesTitle')">
      <p v-if="renameNotice" class="notice" role="status">{{ $t('rename.' + renameNotice.state, renameNotice) }}</p>
      <section class="studio-metrics" :aria-label="studio.status">
        <div class="studio-metric studio-metric-device"><div class="studio-metric-label"><span class="studio-metric-symbol" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 8h10v7H7zM9 18h6"/></svg></span>{{ studio.firmware }}</div><strong>{{ connected && firmwareVersion ? firmwareVersion : $t(connectionSummaryKey) }}</strong><small v-if="connected && deviceNickname">{{ deviceNickname }}</small><small v-else>{{ studio.connection }}</small></div>
        <div class="studio-metric studio-metric-storage"><div class="studio-metric-label"><span class="studio-metric-symbol" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 9 5-9 5-9-5zm-9 9 9 5 9-5M3 16l9 5 9-5"/></svg></span>{{ studio.free }}</div><strong>{{ connected && quickFreeSpace ? quickFreeSpace : '—' }}</strong><small v-if="connected && statusDriveInfo">{{ statusDriveInfo.label }}:<template v-if="folderEntryCount != null"> · {{ folderEntryCount }} {{ studio.entries }}</template></small><small v-else>{{ studio.noStorage }}</small></div>
        <div class="studio-metric studio-metric-check"><div class="studio-metric-label"><span class="studio-metric-symbol" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m12 3 8 3v7c0 5-8 8-8 8s-8-3-8-8V6z"/><path d="m8 12 3 3 5-6"/></svg></span>{{ studio.proof }}</div><template v-if="lastVerifiedUpload"><strong>{{ lastVerifiedUpload.postVerification.files }} {{ studio.verified }}</strong><small>{{ studio.readback }}</small></template><template v-else><strong>—</strong><small>{{ studio.noProof }}</small></template></div>
      </section>
      <div class="collection-layout"><div class="collection-main">
      <div class="section-heading"><div><p class="section-eyebrow">{{ $t('workflow.collection') }}</p><h2>{{ $t('workflow.filesTitle') }}</h2></div><div v-show="connected || demoMode" class="file-navigation"><el-button size="small" @click="on_btn_up" :disabled="btn_disabled()">{{ $t('menu.up')  }}</el-button><el-button size="small" @click="on_btn_refresh" :disabled="!connected || busy">{{ $t('menu.refresh') }}</el-button></div></div>
      <div v-if="!connected && !demoMode" class="connection-guide"><TransferStart :locale="language" :connected="connected" :connecting="connecting" :unsupported="!!browserIssue" :busy="busy || remoteActive || streamActive || disconnecting" :read-only="connected && deviceWriteBlocked" :directory="current_dir" @connect="on_btn_ble_connect" @folder="show_workspace('files')" @files="on_btn_upload" @demo="show_transfer_demo" @catalogue="show_workspace('catalogue')" /></div>
      <div v-if="demoMode" class="preview-controls"><button type="button" @click="toggle_preview">{{ $t('tools.previewClose') }}</button><p role="status">{{ $t('tools.previewNotice') }}</p></div>
      <div v-show="connected || demoMode" class="file-toolbar"><el-button v-if="table_selection.length" size="small" @click="on_backup('selection')"
          :disabled="btn_disabled() || deviceWriteBlocked || upload_diag_visible || backupReferenceLoading">{{ $t('tools.backupSelection') }}</el-button><el-button-group><el-button size="small" type="primary" @click="on_btn_upload"
              :disabled="write_disabled()">{{ $t('menu.upload')  }}</el-button><el-button size="small" @click="on_btn_new_folder"
              :disabled="write_disabled()">{{ $t('menu.newfolder')  }}</el-button></el-button-group><el-button-group><el-button size="small" type="danger" @click="on_btn_remove"
              :disabled="write_disabled() || !table_selection.length">{{ $t('menu.del')  }}</el-button></el-button-group>
        <template v-if="table_selection.length">
          <span class="selection-counter">{{ $t('workflow.selectedCount',{count:table_selection.length}) }}</span>
          <el-button size="small" :disabled="busy" @click="table_selection = []">{{ $t('workflow.clearSelection') }}</el-button>
        </template>
      </div>
    <el-row>
      <el-col :span="24">
        <div class="folder-path">
          <nav class="folder-breadcrumbs" :aria-label="$t('workflow.folderPath')"><ol>
            <li v-for="(crumb, index) in breadcrumbs" :key="crumb.path">
              <span v-if="index" class="path-separator" aria-hidden="true">/</span>
              <span v-if="crumb.path === current_dir" aria-current="page">{{ crumb.name || $t('workflow.drives') }}</span>
              <button v-else type="button" :disabled="!connected || busy" @click="navigate_breadcrumb(crumb.path)">{{ crumb.name || $t('workflow.drives') }}</button>
            </li>
          </ol></nav>
        </div>
      </el-col>
    </el-row>
    <details class="device-search" @toggle="deviceSearchOpened ||= $event.target.open">
      <summary>{{ language === 'de_DE' ? 'Auf dem Gerät suchen' : 'Search on the device' }}</summary>
      <DeviceSearch v-if="deviceSearchOpened" :connected="connected" :blocked="(busy && !searchBusy) || upload_diag_visible || syncDialog || zipDialog || meta_diag_visible" :generation="sessionGeneration" :directory="current_dir" :locale="language" :catalogue="collectionCatalogue" :get-session="device_search_session" @busy="searchBusy = $event" @navigate="navigate_search_result" @download="download_search_result" />
    </details>
    <div class="file-filters">
      <label class="search-label">{{ $t('tools.search') }}<input type="search" v-model="searchQuery" @input="on_filter_change" :placeholder="$t('tools.search')"></label>
      <label>{{ $t('tools.filter') }} <select v-model="typeFilter" @change="on_filter_change">
        <option value="all">{{ $t('tools.all') }}</option><option value="REG">{{ $t('tools.files') }}</option><option value="DIR">{{ $t('tools.folders') }}</option>
      </select></label>
      <span class="entry-count">{{ $t('tools.counts', { visible: filteredRows.length, total: tableData.length }) }}</span>
      <button v-if="searchQuery || typeFilter !== 'all'" type="button" @click="reset_filters">{{ $t('workflow.resetFilters') }}</button>
    </div>
    <p v-if="listingError && connected && !table_loading" class="notice error" role="alert">{{ $t('workflow.listingFailed') }}</p>
    <p v-if="(connected || demoMode) && !table_loading && !listingError && !filteredRows.length" class="backup-hint" role="status">{{ $t(tableData.length ? 'workflow.noMatches' : current_dir ? 'workflow.emptyFolder' : 'workflow.noDrives') }}</p>
    <p v-if="connected && current_dir" class="backup-hint">{{ $t('tools.backupHint') }}</p>
    <div>
      <div class="file-list-frame" v-if="pagedRows.length || table_loading" v-loading="table_loading" :element-loading-text="$t('status.loading')">
        <div class="file-list-mobile-sort" v-if="filteredRows.length > 1">
          <label>{{ $t('fileList.sort') }}
            <select :value="sortKey" @change="on_sort_change({ prop: $event.target.value, order: sortOrder })">
              <option v-for="column in fileListColumns" :key="column.key" :value="column.key">{{ $t(column.label) }}</option>
            </select>
          </label>
          <button type="button" :aria-label="$t(sortOrder === 'ascending' ? 'fileList.sortDescending' : 'fileList.sortAscending')" @click="toggle_file_sort(sortKey)">
            <span aria-hidden="true">{{ sortOrder === 'ascending' ? '↑' : '↓' }}</span>
          </button>
        </div>
        <table class="directory-list" :aria-label="$t('workflow.filesTitle')">
          <thead><tr>
            <th scope="col" class="file-list-check"><label class="file-select-target"><input type="checkbox" :aria-label="$t('fileList.selectPage')"
              :checked="selectedPageCount > 0 && selectedPageCount === selectablePageRows.length"
              :indeterminate="selectedPageCount > 0 && selectedPageCount < selectablePageRows.length"
              :disabled="!connected || busy || !selectablePageRows.length" @change="select_file_page($event.target.checked)"></label></th>
            <th v-for="column in fileListColumns" :key="column.key" scope="col" :class="'file-list-' + column.key" :aria-sort="sortKey === column.key ? sortOrder : undefined">
              <button type="button" class="file-sort" @click="toggle_file_sort(column.key)">{{ $t(column.label) }}<span v-if="sortKey === column.key" aria-hidden="true">{{ sortOrder === 'ascending' ? '↑' : '↓' }}</span></button>
            </th>
            <th scope="col" class="file-list-actions">{{ $t('fileList.actions') }}</th>
          </tr></thead>
          <tbody><tr v-for="(row, index) in pagedRows" :key="row.name" :class="{ 'file-is-selected': selectedRows.has(row) }">
            <td class="file-list-check"><label class="file-select-target"><input type="checkbox" :checked="selectedRows.has(row)" @change="select_file_entry(row, $event.target.checked)" :aria-label="$t('fileList.select', { name: row.name })"
              :disabled="!connected || busy || row.type === 'DRIVE'"></label></td>
            <td class="file-list-name">
              <button type="button" class="file-name-action" :data-file-name="row.name" :data-kind="row.type" :title="row.name"
                :disabled="(!connected && !(demoMode && row.demoFigure)) || (busy && !previewBusy)" @click="select_file_row(index, row, $event)" @dblclick="download_preview_selection">
                <span class="file-list-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
                  <g v-if="row.type === 'DIR'"><path d="M3 7V5h6l2 2h9v3H3z" fill="currentColor" opacity=".5"/><path d="M2.5 9h19l-2 10h-17z" fill="currentColor"/></g>
                  <g v-else-if="row.type === 'DRIVE'"><path d="M5 5h14l2 10v4H3v-4zM3 14h18"/><path d="M16 16.5h2"/></g>
                  <g v-else><path d="M5 3h9l5 5v13H5zM14 3v5h5M8 13h7m-7 3h5"/></g>
                </svg></span>
                <span class="file-name-copy"><span>{{ row.name }}</span><small class="file-mobile-detail">{{ file_type_label(row) }}<template v-if="row.type !== 'DIR' && row.size"> · {{ row.size }}</template></small></span>
              </button>
              <span v-if="row.notes" class="file-mobile-note">{{ row.notes }}</span>
            </td>
            <td class="file-list-size">{{ row.type === 'DIR' ? '—' : row.size }}</td>
            <td class="file-list-type">{{ file_type_label(row) }}</td>
            <td v-if="fileListHasNotes" class="file-list-notes">{{ row.notes }}</td>
            <td class="file-list-actions"><div class="file-inline-actions">
              <button type="button" v-if="row.type !== 'DRIVE'" class="file-rename" :aria-label="$t('fileList.rename', { name: row.name })" :title="$t('contxmenu.rename')"
                :disabled="!connected || busy || deviceWriteBlocked" @click="on_row_command('rename', row, $event.currentTarget)">
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m4 16-1 5 5-1L20 8l-4-4zM13 7l4 4"/></svg>
              </button>
              <el-dropdown trigger="click" :persistent="false" :disabled="!connected || busy" @command="command => on_row_command(command, row)">
                <button type="button" class="row-menu" :aria-label="$t('fileList.more', { name: row.name })" :title="$t('fileList.actions')" :disabled="!connected || busy"><span aria-hidden="true">•••</span></button>
                <template #dropdown><el-dropdown-menu>
                  <el-dropdown-item :disabled="deviceWriteBlocked" command="rename" v-if="row.type !== 'DRIVE'">{{ $t('contxmenu.rename') }}</el-dropdown-item>
                  <el-dropdown-item command="meta" v-if="row.type !== 'DRIVE'" :disabled="row.metadataValid === false">{{ $t('contxmenu.prop') }}</el-dropdown-item>
                  <el-dropdown-item :disabled="deviceWriteBlocked" command="remove" v-if="row.type !== 'DRIVE'">{{ $t('contxmenu.del') }}</el-dropdown-item>
                  <el-dropdown-item :disabled="deviceWriteBlocked" command="format" v-if="row.type === 'DRIVE'">{{ $t('contxmenu.format') }}</el-dropdown-item>
                </el-dropdown-menu></template>
              </el-dropdown>
            </div></td>
          </tr></tbody>
        </table>
      </div>
      <div class="table-footer" v-if="tableData.length">
        <label class="page-size">{{ $t('workflow.pageSize') }} <select :value="pageSize" @change="set_page_size($event.target.value)" :disabled="busy"><option v-for="size in [25,50,100]" :key="size" :value="size">{{ size }}</option></select></label>
      <nav class="pagination" :aria-label="$t('tools.pages')" v-if="pageCount > 1">
        <button type="button" @click="change_page(page - 1)" :disabled="page <= 1 || busy">{{ $t('tools.previous') }}</button>
        <span>{{ $t('tools.page', { page, total: pageCount }) }}</span>
        <button type="button" @click="change_page(page + 1)" :disabled="page >= pageCount || busy">{{ $t('tools.next') }}</button>
      </nav>
      </div>
    </div>

      </div>
      <aside v-panel-height:preview :key="previewSelection?.path" ref="selectionContext" tabindex="-1" :aria-label="language === 'de_DE' ? 'Dateivorschau' : 'File preview'" class="selection-context" :class="{'has-selection': !!previewSelection}" @keydown.esc="dismiss_file_preview">
        <button v-if="previewSelection" type="button" class="mobile-preview-close" @click="dismiss_file_preview">{{ language === 'de_DE' ? 'Vorschau schließen' : 'Close preview' }} ×</button>
        <SelectionPreview v-if="previewSelection" :selection="previewSelection" :locale="language" :catalogue="collectionCatalogue" :blocked="busy || !preview_selection_current()" @download="download_preview_selection" @properties="open_preview_properties" />
        <section v-else class="selection-preview empty-selection" :aria-label="language === 'de_DE' ? 'Ausgewählte Figur' : 'Selected figure'">
          <p class="preview-eyebrow">{{ language === 'de_DE' ? 'AUSWAHL' : 'SELECTION' }}</p>
          <div class="preview-empty"><span aria-hidden="true">◇</span><h3>{{ language === 'de_DE' ? 'Deine Figur im Blick' : 'Your figure at a glance' }}</h3><p>{{ language === 'de_DE' ? 'Wähle eine Amiibo-Datei. Bild, Serie und Informationen erscheinen hier.' : 'Select an amiibo file. Its image, series and information appear here.' }}</p></div>
        </section>
      </aside></div>
    </section>
    <details v-show="activeWorkspace === 'backup'" class="workspace-panel" ref="backupWorkspace" id="backup-workspace" @toggle="keep_migration_visible">
      <summary>{{ $t('workflow.backupTitle') }}<span>{{ $t('workflow.backupBrief') }}</span></summary>
      <div class="workspace-content"><p class="workspace-description">{{ $t('workflow.backupScope') }}</p>
      <a class="guide-link" :href="guideUrl + '#littlefs'" target="_blank" rel="noopener noreferrer">{{ $t('workflow.migrationGuide') }}</a>
      <p class="workspace-location">{{ $t('workflow.sourceFolder') }} <strong>{{ current_dir || $t('workflow.chooseDrive') }}</strong></p>
      <p v-if="table_loading" class="backup-hint" role="status">{{ $t('workflow.backupDriveOpening') }}</p>
      <p v-else-if="(listingError || backupDriveOpenError) && connected" class="notice error" role="alert">{{ $t('workflow.backupDriveFailed') }}</p>
      <div v-if="connected && !current_dir" class="workspace-actions backup-drive-picker">
        <el-button v-for="drive in availableBackupDrives" :key="drive.label" type="primary"
          :disabled="busy || disconnecting || upload_diag_visible" @click="open_backup_drive(drive.label)">
          {{ $t('workflow.openDrive', { drive: drive.label }) }}
        </el-button>
        <el-button v-if="!availableBackupDrives.length" :disabled="busy || disconnecting || upload_diag_visible"
          @click="on_btn_refresh">{{ $t('workflow.refreshDrives') }}</el-button>
      </div>
      <div class="workspace-actions"><el-button size="small" type="primary" @click="on_backup" :disabled="btn_disabled() || recoveryBackupBlocked || upload_diag_visible || backupReferenceLoading || (!deviceWriteBlocked && storeBackup && (storedBusy || !!storedHead || !!storedError))">{{ backupActionLabel }}</el-button><el-button size="small" @click="open_zip" :disabled="btn_disabled() || upload_diag_visible">{{ $t('workflow.zipTitle') }}</el-button><el-button size="small" @click="open_sync" :disabled="btn_disabled() || upload_diag_visible">{{ $t('info.syncOpen') }}</el-button></div>
      <label><input type="checkbox" :checked="storeBackup" :disabled="deviceWriteBlocked || busy || storedBusy" @change="toggle_stored_backup($event.target.checked)"> {{ $t('workflow.storeOption') }}</label>
      <BackupExportOptions v-if="visitedWorkspaces.has('backup')" :locale="language" :busy="busy || storedBusy" :root-path="current_dir" :result="lastBackup" @options="set_backup_export_options" @loading="backupReferenceLoading = $event" />
      <BackupLibrary v-if="visitedWorkspaces.has('backup')" :locale="language" :latest="lastBackup" :connected="connected" :blocked="deviceWriteBlocked || busy || upload_diag_visible || zipDialog || syncDialog" @prepare-restore="open_saved_backup" />
      <BackupComparison v-if="activeWorkspace === 'backup'" :locale="language" />
      <div v-if="storeBackup && !deviceWriteBlocked" class="backup-resume">
        <p>{{ $t('workflow.storeInfo') }}</p>
        <p v-if="persistStatus">{{ $t('workflow.' + persistStatus) }}</p>
        <p v-if="storedError" role="alert">{{ $t('workflow.' + storedError) }}</p>
        <template v-if="storedHead">
          <strong>{{ $t(storedHead.invalid ? 'workflow.storeInvalid' : storedHead.status === 'exported' ? 'workflow.storeExported' : 'workflow.storeIncomplete') }}</strong>
          <p v-if="!storedHead.invalid">{{ storedHead.context.rootPath }} · {{ storedHead.context.firmwareVersion }} · {{ $t('workflow.storeProgress',{count:storedHead.files,bytes:format_size(storedHead.bytes)}) }}</p>
          <p v-if="!storedHead.invalid && !storedBackupMatches">{{ $t('workflow.storeReconnect') }}</p>
          <button type="button" @click="on_backup('stored')" :disabled="!storedBackupMatches || busy || storedBusy || disconnecting || upload_diag_visible">{{ $t('workflow.resume') }}</button>
          <button type="button" @click="discard_stored_backup" :disabled="busy || storedBusy">{{ $t('workflow.discard') }}</button>
        </template>
        <button type="button" @click="refresh_stored_backup()" :disabled="busy || storedBusy">{{ $t('workflow.storeRefresh') }}</button>
      </div>
    <MigrationAssistant :firmware-version="firmwareVersion" ref="migrationAssistant" v-if="visitedWorkspaces.has('backup')" :connected="connected" :blocked="deviceWriteBlocked || busy && !migrationBusy" :generation="sessionGeneration" :language="language" :get-session="migration_session" :confirm-restore="confirm_migration_restore" :confirm-format="confirm_migration_format" :confirm-initialize="confirm_migration_initialize" :confirm-restart="confirm_migration_restart" @busy="on_migration_busy" @restored="refresh_current" />
      </div>
    </details>
    <details v-show="activeWorkspace === 'update'" class="workspace-panel" ref="updateWorkspace" id="update-workspace">
      <summary>{{ $t('workflow.updateTitle') }}<span>{{ $t('workflow.updateBrief') }}</span></summary>
      <div class="workspace-content">
      <p v-if="connected && deviceNickname" class="device-nickname-context"><strong>{{ $t('info.nicknameDevice', {name:deviceNickname}) }}</strong> {{ $t('info.nicknameDfu') }}</p>
      <section v-if="requestedDfuPackage" class="guided-check-panel">
        <h3>{{ requestedDfuPackage.board }} · App{{ requestedDfuPackage.counter }} · {{ requestedDfuPackage.version }}</h3>
        <p v-if="!connected">{{ language.startsWith('de') ? 'Öffne am Allmiibo „Bluetooth-Dateiübertragung“ und verbinde das Gerät im Dateimanager.' : 'Open Bluetooth file transfer on the Allmiibo and connect it in the file manager.' }}</p>
        <button type="button" :disabled="!connected || busy || diagnosticsBusy || upload_diag_visible" @click="prepare_dfu_update(requestedDfuPackage)">{{ language.startsWith('de') ? 'Gerät prüfen und mit App' + requestedDfuPackage.counter + ' zum Updater zurückkehren' : 'Check device and return to the updater with App' + requestedDfuPackage.counter }}</button>
      </section>
      <FirmwareBoardChoice v-if="visitedWorkspaces.has('update')" :connected="connected" :version="firmwareVersion" :boot="bootInfo" :locale="language">
      <template #lcd>
      <ConnectedLcd :connected="connected" :version="firmwareVersion" :boot="bootInfo" :locale="language" />
      <CurrentLcdDownloads :busy="busy || diagnosticsBusy || upload_diag_visible" @prepare-lcd-test="prepare_dfu_update()" :reference="currentDfuReference" :connected="connected" :version="firmwareVersion" :boot="bootInfo" :locale="language" />
      <p><a href="?workspace=extras#versions-downloads" @click.prevent="open_versions_downloads">{{ language.startsWith('de') ? 'Versionen & Downloads' : 'Versions & downloads' }}</a></p>
      <p><a :href="language.startsWith('de') ? 'guide/index.html#app719' : 'guide/en.html#app719'">{{ language.startsWith('de') ? 'App719 · Gerätekennung und Anleitung' : 'App719 · device version and guide' }}</a></p>
      <details class="tool-section"><summary>{{ language.startsWith('de') ? 'Archiv / Wiederherstellung' : 'Archive / recovery' }}</summary>
        <h3>LCD DE4.4-t22 / App716 · {{ language.startsWith('de') ? 'Experimentelle Testfirmware' : 'Experimental test firmware' }}</h3>
        <p>{{ language.startsWith('de') ? 'Nur für LCD mit PackedFS, Z21 und S112 7.3.0. Das signierte Paket aktualisiert die Anwendung. Bei einem Wechsel von SPIFFS zuerst die Dateien sichern und den Migrationsassistenten verwenden.' : 'For LCD with PackedFS, Z21 and S112 7.3.0. The signed package updates the application. When migrating from SPIFFS, back up your files first and use the migration assistant.' }}</p>
        <p><a href="firmware/Allmiibo_LCD_DE4_4_t22_App716_NUR_APP_TEST.zip" download>App716 · ZIP</a> · <a :href="'dfu/web.html?package=de4.4-t22-lcd-app-test' + (connected ? currentDfuReference : '')">{{ language.startsWith('de') ? 'App716 im Web-DFU öffnen' : 'Open App716 in Web DFU' }}</a> · <a href="https://bluecyber81.github.io/pixl.js/downloads/web3.69.1/Allmiibo_LCD_App716_Quellcode.zip" download>{{ language.startsWith('de') ? 'Firmware-Quellen' : 'Firmware source' }}</a></p>
        <p><a :href="archiveLinks.lcdKit" download>{{ language.startsWith('de') ? 'LCD DE3.89 / App662 · Prüfpaket (ZIP)' : 'LCD DE3.89 / App662 · test kit (ZIP)' }}</a> · <a :href="archiveLinks.testKit" download>{{ language.startsWith('de') ? 'OLED DE3.87 / App86 · Prüfpaket (ZIP)' : 'OLED DE3.87 / App86 · test kit (ZIP)' }}</a></p>
        <p>DE4.4 / App707 · 2.22.0-DE4.4-t13</p>
        <h3>LCD DE4.4-t14 / App708 · {{ language.startsWith('de') ? 'Testversion' : 'Test release' }}</h3>
        <p>{{ language.startsWith('de') ? 'App708 ergänzt drei Schnellzugriffe, Recovery beim Start und zusätzliche Diagnosedaten. Für LCD mit PackedFS, Z21 und S112 7.3.0.' : 'App708 adds three quick links, recovery at startup and additional diagnostics. For LCD with PackedFS, Z21 and S112 7.3.0.' }}</p>
        <p><a :href="lcdTestPackageUrl" download>{{ language.startsWith('de') ? 'App708 fürs Handy (ZIP)' : 'Download App708 for phone (ZIP)' }}</a> · <a :href="'dfu/web.html?package=de4.4-t14-lcd-app-test' + (connected ? currentDfuReference || '' : '')">{{ language.startsWith('de') ? 'App708 im Web-DFU öffnen' : 'Open App708 in Web DFU' }}</a></p>
        <h3>LCD DE4.3-b7 / App688 · {{ language.startsWith('de') ? 'Testversion' : 'Test release' }}</h3>
        <p>{{ language.startsWith('de') ? 'Beim Speichern prüft und kopiert App688 vorhandene Datensätze in einem Durchgang. Der Dateimanager überträgt kleine neue Dateien auf diesem Gerät in Gruppen von bis zu vier. Für LCD mit Packed LittleFS, Z21 und S112 7.3.0. Auf einem LCD dauerten zwei Uploads mit denselben 13 Dateien 10,033 und 9,276 Sekunden. Inhalt und Metadaten stimmten in beiden Läufen.' : 'When saving, App688 verifies and copies existing records in one pass. The file manager uploads small new files to this firmware in groups of up to four. For LCD devices with Packed LittleFS, Z21 and S112 7.3.0. On one LCD, two uploads of the same 13 files took 10.033 and 9.276 seconds. File content and metadata matched in both runs.' }}</p>
        <p><a href="firmware/Allmiibo_LCD_DE4_3_b7_App688_NUR_APP_TEST.zip" download>{{ language.startsWith('de') ? 'App688 fürs Handy herunterladen (ZIP)' : 'Download App688 for your phone (ZIP)' }}</a> · <a :href="'dfu/web.html?package=de4.3-b7-lcd-app-test' + (connected ? currentDfuReference || '' : '')">{{ language.startsWith('de') ? 'App688 im Web-DFU öffnen' : 'Open App688 in Web DFU' }}</a></p>
        <h3>LCD DE4.3-b4 / App685 · {{ language.startsWith('de') ? 'Testversion' : 'Test release' }}</h3>
        <p>{{ language.startsWith('de') ? 'Die LCD-App berechnet beim Schreiben beide Prüfsummen in einem Durchgang und behält die vollständige Ordnerprüfung bei. Für LCD mit Packed LittleFS, Z21 und S112 7.3.0. Auf einem LCD wurden 13 Dateien in 10,31 Sekunden geschrieben. Inhalt und Metadaten stimmten, der kleinste gemeldete freie Stack betrug 3.376 Byte.' : 'This LCD app calculates both checksums in one pass when writing and keeps the full directory check. For LCD devices with Packed LittleFS, Z21 and S112 7.3.0. On one LCD, 13 files uploaded in 10.31 seconds. File content and metadata matched, with a reported stack low-water mark of 3,376 bytes free.' }}</p>
        <p><a href="firmware/Allmiibo_LCD_DE4_3_b4_App685_NUR_APP_TEST.zip" download>{{ language.startsWith('de') ? 'App685 fürs Handy herunterladen (ZIP)' : 'Download App685 for your phone (ZIP)' }}</a> · <a :href="'dfu/web.html?package=de4.3-b4-lcd-app-test' + (connected ? currentDfuReference || '' : '')">{{ language.startsWith('de') ? 'App685 im Web-DFU öffnen' : 'Open App685 in Web DFU' }}</a></p>
        <h3>LCD DE4.3-b3 / App684 · {{ language.startsWith('de') ? 'Öffentliche Testversion' : 'Public test release' }}</h3>
        <p>{{ language.startsWith('de') ? 'Diese signierte LCD-App für Z21 und S112 7.3.0 fasst Schreibvorgänge im Dateispeicher zusammen. Der Dateimanager überträgt bis zu vier kleine Dateien gemeinsam. Auf einem LCD wurden das Update und ein kurzer Upload samt Dateiinhalt und Metadaten geprüft.' : 'This signed LCD app for Z21 and S112 7.3.0 groups writes to file storage. The file manager transfers up to four small files together. An update and a short upload, including file contents and metadata, were verified on one LCD.' }}</p>
        <p><a href="firmware/Allmiibo_LCD_DE4_3_b3_App684_NUR_APP_TEST.zip" download>{{ language.startsWith('de') ? 'App684 fürs Handy herunterladen (ZIP)' : 'Download App684 for your phone (ZIP)' }}</a> · <a :href="'dfu/web.html?package=de4.3-b3-lcd-app-test' + (connected ? currentDfuReference || '' : '')">{{ language.startsWith('de') ? 'App684 im Web-DFU öffnen' : 'Open App684 in Web DFU' }}</a></p>
        <h3>LCD DE4.3-b2 / App683 · {{ language.startsWith('de') ? 'Öffentliche Testversion' : 'Public test release' }}</h3>
        <p>{{ language.startsWith('de') ? 'Frühere Testversion für LCD mit Z21 und S112 7.3.0. Ein kurzer Upload und das Fortsetzen nach einem Bluetooth-Abbruch wurden am LCD geprüft.' : 'Earlier test release for LCD with Z21 and S112 7.3.0. A short upload and resuming after a Bluetooth disconnect were checked on one LCD.' }}</p>
        <p><a href="firmware/Allmiibo_LCD_DE4_3_b2_App683_NUR_APP_TEST.zip" download>{{ language.startsWith('de') ? 'App683 fürs Handy herunterladen (ZIP)' : 'Download App683 for your phone (ZIP)' }}</a> · <a :href="'dfu/web.html?package=de4.3-b2-lcd-app-test' + (connected ? currentDfuReference || '' : '')">{{ language.startsWith('de') ? 'App683 im Web-DFU öffnen' : 'Open App683 in Web DFU' }}</a></p>
        <h3>LCD DE4.2-b1 / App679 · Beta</h3>
        <p>{{ language.startsWith('de') ? 'App679 unterstützt den Gruppen-Upload kleiner Dateien ebenfalls. Das App-Update setzt Z21 und S112 7.3.0 voraus.' : 'App679 also supports grouped small-file uploads. The app update requires Z21 and S112 7.3.0.' }}</p>
        <p><a :href="archiveLinks.transferBeta" download>{{ language.startsWith('de') ? 'App679 fürs Handy herunterladen (ZIP)' : 'Download App679 for your phone (ZIP)' }}</a> · <a :href="'dfu/web.html?package=de4.2-b1-lcd-app-test' + (connected ? currentDfuReference || '' : '')">{{ language.startsWith('de') ? 'App679 im Web-DFU öffnen' : 'Open App679 in Web DFU' }}</a></p>
      </details>
      <p class="workspace-description">{{ $t('workflow.updateScope') }}</p>
      <a class="guide-link" :href="guideUrl + '#flash'" target="_blank" rel="noopener noreferrer">{{ $t('workflow.flashGuide') }}</a>
      <div class="update-steps"><div><span aria-hidden="true">1</span><p>{{ $t('workflow.updateStepDevice') }}</p><el-button type="info" size="small" @click="on_btn_enter_dfu"
              :disabled="!connected || busy || deviceWriteBlocked">{{ $t('menu.enterdfu') }}</el-button></div>
      <div><span aria-hidden="true">2</span><p>{{ $t('workflow.updateStepPage') }}</p><a class="dfu-page-link" :href="dfuPageUrl" target="_blank" rel="noopener noreferrer">{{ $t('menu.dfupage') }} <span aria-hidden="true">↗</span></a></div></div>
      <UpdateCheck :session="{ connected, firmwareVersion, bootState, dfuReference: currentDfuReference, recoveryLocked: deviceWriteBlocked }" :boot="bootInfo" :locale="language" />
      <div class="info-actions"><button type="button" @click="refresh_boot_info" :disabled="!connected || busy || upload_diag_visible">{{ $t('workflow.updateRead') }}</button><button type="button" @click="show_device_panel">{{ $t('workflow.deviceDetails') }}</button></div>
      </template>
      <template #oled-controls>
        <p>{{ $t('workflow.updateStepDevice') }}</p>
        <el-button type="info" size="small" @click="on_btn_enter_dfu" :disabled="!connected || busy || deviceWriteBlocked">{{ $t('menu.enterdfu') }}</el-button>
      </template>
      </FirmwareBoardChoice>
      </div>
    </details>
    <details v-show="activeWorkspace === 'device'" class="device-panel" ref="devicePanel" id="device-overview" @toggle.self="devicePanelOpen = $event.currentTarget.open">
      <summary>{{ $t('info.title') }}</summary>
      <p>{{ $t('info.localBluetooth') }}</p>
      <form v-if="connected" class="device-nickname-form" @submit.prevent="save_device_nickname()">
        <label for="device-nickname">{{ $t('info.nicknameLabel') }}</label>
        <input id="device-nickname" v-model="nicknameDraft" :disabled="!nicknameReady || disconnecting" autocomplete="off" :placeholder="$t('info.nicknameExample')" aria-describedby="device-nickname-hint">
        <button type="submit" :disabled="!nicknameReady || disconnecting || !nicknameDraft.trim() || nicknameDraft === deviceNickname">{{ $t('info.nicknameSave') }}</button>
        <button v-if="deviceNickname" type="button" :disabled="!nicknameReady || disconnecting" @click="save_device_nickname(true)">{{ $t('info.nicknameRemove') }}</button>
        <small id="device-nickname-hint">{{ $t('info.nicknameHint') }}</small>
        <p v-if="nicknameStatus" role="status">{{ $t('info.' + nicknameStatus) }}</p>
      </form>
      <InterruptedTransferCapture v-if="visitedWorkspaces.has('device')" :connected="connected" :firmware-version="firmwareVersion" :generation="sessionGeneration" :locale="language" :blocked="busy && !interruptedCaptureBusy || connecting || disconnecting || upload_diag_visible || diagnosticsBusy || diagnosticsDialog || syncDialog || zipDialog || meta_diag_visible || remoteActive || streamActive" :read-capture="read_interrupted_transfer" @export="open_interrupted_capture_report" @unsaved="captureUnsaved = $event" @stored="evidenceRevision++" />
      <button type="button" @click="show_workspace('transfer')">{{ language.startsWith('de') ? 'Übertragungsaufträge und Belege öffnen' : 'Open transfer jobs and evidence' }}</button>
      <p v-if="evidenceWriteWarning" role="status">{{ evidenceWriteWarning }}</p>
      <div v-if="unsavedUploadOutcome"><button type="button" @click="persist_upload_outcome()">{{ language.startsWith('de') ? 'Auftragsbeleg lokal sichern' : 'Save job evidence locally' }}</button><button type="button" @click="export_pending_outcome">{{ language.startsWith('de') ? 'Auftragsbeleg exportieren' : 'Export job evidence' }}</button></div>
      <DiagnosticOverview v-if="visitedWorkspaces.has('device')" :connected="connected" :firmware-version="firmwareVersion" :blocked="busy && !fullDiagnosticBusy || upload_diag_visible || diagnosticsBusy" :loading="fullDiagnosticBusy" :snapshot="fullDiagnosticSnapshot" :progress="fullDiagnosticProgress" :read-clock="readClock" :interrupted="fullDiagnosticInterrupted" :locale="language" @read="read_all_diagnostics" @export="save_diagnostics" />
      <LcdTestPanel v-if="visitedWorkspaces.has('device') && lcdTestSupported" :connected="connected" :firmware-version="firmwareVersion" :generation="sessionGeneration" :locale="language" :blocked="busy && !bleTestBusy || upload_diag_visible || diagnosticsBusy || disconnecting" :read-diagnostics="read_ble_test_diagnostics" :set-extension="set_ble_test_extension" :run-storage-test="run_lcd_storage_test" :run-read-comparison="run_lcd_read_comparison" @busy="bleTestBusy = $event" @export="open_lcd_test_report" />
      <details class="guided-check-panel" @toggle="guidedCheckOpened ||= $event.target.open">
        <summary>{{ language === 'de_DE' ? 'Geräteprüfung: Rückkehr und Aufwachen' : 'Device check: list return and wake-up' }}</summary>
        <GuidedDeviceCheck v-if="guidedCheckOpened" :snapshot="fullDiagnosticSnapshot" :firmware-version="firmwareVersion" :connected="connected" :reading="fullDiagnosticBusy" :export-busy="diagnosticsBusy" :locale="language" @export="open_guided_report" />
      </details>
      <details class="guided-check-panel guided-comparison" @toggle="guidedComparisonOpened ||= $event.target.open">
        <summary>{{ language === 'de_DE' ? 'Gespeicherte Geräteprüfungen vergleichen' : 'Compare saved device checks' }}</summary>
        <GuidedReportComparison v-if="guidedComparisonOpened" :locale="language" />
      </details>
      <MenuRunComparison v-if="visitedWorkspaces.has('device')" :locale="language" />
      <HardwareProfile v-if="visitedWorkspaces.has('device')" :locale="language" :connected="connected" :blocked="busy || upload_diag_visible || diagnosticsBusy" :firmware-version="firmwareVersion" :boot="bootInfo" :storage-bytes="storageLayoutBytes" :flash="flashInfo" :flash-state="flashState" :label-confirmed="batteryLabelConfirmed" :profile-ready="nicknameReady" :profile-error="hardwareProfileError" @read="read_flash_diagnostics" @associate="associate_battery_label" />
      <DisplayPhoto v-if="visitedWorkspaces.has('device')" :connected="connected" :firmware-version="firmwareVersion" :generation="sessionGeneration" :blocked="busy || upload_diag_visible || diagnosticsBusy" :locale="language" :read-photo="read_display_photo" @busy="displayPhotoBusy = $event" />
      <CardSlotInspection v-if="activeWorkspace === 'device'" :locale="language" :blocked="busy || upload_diag_visible" />
      <BatteryVoltageHistory v-if="visitedWorkspaces.has('device')" :key="sessionGeneration" :locale="language"
        :connected="connected" :blocked="batteryHistoryBlocked" :blocked-reason="!devicePanelOpen || activeWorkspace !== 'device' ? 'view' : 'busy'" :read-power="read_battery_history" />
      <StartupDiagnostics v-if="visitedWorkspaces.has('device')" :firmware-version="firmwareVersion" :connected="connected" :blocked="busy && !startupBusy || upload_diag_visible" :generation="sessionGeneration" :locale="language" :read-diagnostics="read_startup_diagnostics" :packed-space="startupPackedSpace" @busy="startupBusy = $event" @export="open_startup_report" />
      <dl class="device-info-grid">
        <div><dt>{{ $t('info.application') }}</dt><dd>{{ browserVersionLabel }}</dd></div>
        <div><dt>{{ $t('info.firmware') }}</dt><dd>{{ firmwareVersion || $t('info.unknown') }}</dd></div>
        <div><dt>{{ $t('info.connection') }}</dt><dd>{{ $t(disconnecting ? 'info.disconnecting' : connected ? 'info.connected' : 'info.disconnected') }}</dd></div>
        <div><dt>{{ $t('info.mode') }}</dt><dd>{{ $t('info.' + (transportInfo?.chunkMode || 'not-negotiated')) }}</dd></div>
        <div><dt>{{ $t('info.reportedCapacity') }}</dt><dd>{{ transportInfo?.reportedGattValueCapacity ?? $t('info.unknown') }}</dd></div>
        <div><dt>{{ $t('info.effectiveCapacity') }}</dt><dd>{{ transportInfo?.effectiveGattValueCapacity ?? $t('info.unknown') }}</dd></div>
        <div><dt>{{ $t('info.sent') }}</dt><dd>{{ format_size(transportInfo?.txBytes || 0) }}</dd></div>
        <div><dt>{{ $t('info.received') }}</dt><dd>{{ format_size(transportInfo?.rxBytes || 0) }}</dd></div>
      </dl>
      <p class="backup-hint">{{ $t('info.capacityHint') }}</p>
      <DriveRequestObservations v-if="visitedWorkspaces.has('device')" :connected="connected" :locale="language" :counts="transportInfo?.driveSpaceObservations" />
      <details class="guided-check-panel">
        <summary>{{ language.startsWith('de') ? 'Kleiner Uploadvergleich' : 'Small upload comparison' }}</summary>
        <label for="upload-group-policy">{{ language.startsWith('de') ? 'Gruppen bei Ordneruploads' : 'Groups in folder uploads' }}</label>
        <select id="upload-group-policy" :value="uploadGroupPolicy" @change="set_group_upload_policy($event.target.value)" :disabled="busy || upload_diag_visible || diagnosticsBusy">
          <option value="auto">{{ language.startsWith('de') ? 'Automatisch (Standard)' : 'Automatic (default)' }}</option>
          <option value="disabled">{{ language.startsWith('de') ? 'Gruppen aus · nur für Vergleich' : 'Groups off · comparison only' }}</option>
        </select>
        <p>{{ language.startsWith('de') ? 'Gilt nur für diese geöffnete Seite. Automatisch nutzt Gruppen erst nach Geräte- und Fähigkeitsprüfung. Ausschalten ändert keine Geräteeinstellung und keine Inhaltsprüfung.' : 'Applies only to this open page. Automatic uses groups only after device and capability checks. Turning groups off changes no device setting or content verification.' }}</p>
      </details>
      <div class="drive-info" v-for="drive in driveInfo" :key="drive.label">
        <strong>{{ drive.label }}:</strong>
        <span v-if="drive.status === 0">{{ $t('drive.free', { free: format_size(drive.freeBytes), total: format_size(drive.totalBytes) }) }}</span>
        <span v-else>{{ $t('info.unavailable') }}</span>
        <progress v-if="drive.status === 0 && drive.totalBytes" :value="drive.totalBytes - drive.freeBytes" :max="drive.totalBytes" :aria-label="$t('info.used')"></progress>
      </div>
      <p v-if="driveInfo.length" class="backup-hint">{{ $t('info.snapshot') }}</p>
      <div class="info-actions">
        <button type="button" @click="refresh_device_info" :disabled="!connected || busy || upload_diag_visible">{{ $t('info.refresh') }}</button>
        <button type="button" @click="refresh_runtime_info" :disabled="!connected || busy || upload_diag_visible">{{ $t('info.runtimeRead') }}</button>
        <button type="button" @click="refresh_boot_info" :disabled="!connected || busy || upload_diag_visible">{{ $t('info.bootRead') }}</button>
        <button type="button" @click="refresh_power_info" :disabled="!connected || busy || upload_diag_visible">{{ $t('workflow.powerRead') }}</button>
        <button type="button" @click="save_diagnostics" :disabled="diagnosticsBusy || fullDiagnosticBusy">{{ $t('info.export') }}</button>
      </div>
      <div class="runtime-status" role="status" aria-live="polite" aria-atomic="true">
        <p v-if="runtimeState === 'loading'">{{ $t('info.runtimeLoading') }}</p>
        <p v-else-if="runtimeState === 'failed'" class="notice error">{{ $t('info.runtimeFailed') }}</p>
        <p v-else-if="runtimeState === 'unavailable'">{{ $t('info.runtimeUnavailable') }}</p>
      </div>
      <section v-if="runtimeInfo" class="runtime-info">
        <p>{{ $t('info.runtimeScope') }}</p>
        <p class="sample-note">{{ $t('info.' + memory_sample_key(runtimeInfo.memorySamples), { count: runtimeInfo.memorySamples }) }}</p>
        <dl class="device-info-grid">
          <div><dt>{{ $t('info.heapFree') }}</dt><dd>{{ format_optional_size(runtimeInfo.heapFreeBytes) }} / {{ format_optional_size(runtimeInfo.heapPoolBytes) }}</dd></div>
          <div><dt>{{ $t('info.heapLargest') }}</dt><dd>{{ format_optional_size(runtimeInfo.largestFreeBlockBytes) }}</dd></div>
          <div><dt>{{ $t('info.heapMinimum') }}</dt><dd>{{ format_optional_size(runtimeInfo.sampledMinFreeBytes) }}</dd></div>
          <div><dt>{{ $t('info.stackMark') }}</dt><dd>{{ format_optional_size(runtimeInfo.stackMinFreeBytes) }} / {{ format_optional_size(runtimeInfo.stackReservedBytes) }}</dd></div>
          <div><dt>{{ $t('info.heapSamples') }}</dt><dd>{{ runtimeInfo.memorySamples ?? $t('info.unknown') }}</dd></div>
          <div><dt>{{ $t('info.runtimeDisconnects') }}</dt><dd>{{ runtimeInfo.disconnects ?? $t('info.unknown') }}</dd></div>
          <div><dt>{{ $t('info.runtimeTimeouts') }}</dt><dd>{{ runtimeInfo.timeouts ?? $t('info.unknown') }}</dd></div>
          <div><dt>{{ $t('info.runtimeQueue') }}</dt><dd>{{ runtimeInfo.queueOverflows ?? $t('info.unknown') }}</dd></div>
          <div><dt>{{ $t('info.runtimeAllocations') }}</dt><dd>{{ runtimeInfo.allocationFailures ?? $t('info.unknown') }}</dd></div>
          <div><dt>{{ $t('info.runtimeVfs') }}</dt><dd>{{ runtimeInfo.vfsErrors ?? $t('info.unknown') }} · {{ runtimeInfo.lastVfsError ?? '—' }}</dd></div>
          <div><dt>{{ $t('info.runtimeBleCause') }}</dt><dd>{{ runtimeInfo.lastLocalBleCause ?? '—' }} / {{ runtimeInfo.lastHciReason ?? '—' }}</dd></div>
        </dl><p class="backup-hint">{{ $t('info.runtimeVfsHint') }} {{ runtime_vfs_detail(runtimeInfo.lastVfsError) }}</p>
        <p class="backup-hint">{{ $t('info.runtimeLimits') }} {{ $t(runtimeInfo.stackMinFreeBytes == null ? 'info.stackMissing' : 'info.stackHint') }}</p>
      </section>
      <p v-if="bootState === 'loading'" role="status">{{ $t('info.bootLoading') }}</p>
      <p v-if="bootState === 'unavailable'" role="status">{{ $t('info.bootUnavailable') }}</p>
      <p v-if="bootState === 'failed'" role="status">{{ $t('info.bootFailed') }}</p>
      <section v-if="bootInfo" class="runtime-info">
        <h3>{{ $t('info.bootTitle') }}</h3><p>{{ $t('info.bootScope') }}</p>
        <p v-if="!bootInfo.geometryValid || !bootInfo.bootAddressValid || !bootInfo.bootVectorsValid || !bootInfo.paramsLayoutKnown" class="notice error">{{ $t('info.bootIncomplete') }}</p>
        <p v-if="bootInfo.addressConflict" class="notice error">{{ $t('info.bootConflict') }}</p>
        <dl class="device-info-grid">
          <div><dt>{{ $t('info.bootChip') }}</dt><dd>{{ format_hex(bootInfo.chipPart) }} / {{ format_hex(bootInfo.chipVariantRaw) }}</dd></div>
          <div><dt>{{ $t('info.bootMemory') }}</dt><dd>{{ format_optional_size(bootInfo.flashBytes) }} / {{ format_optional_size(bootInfo.ramBytes) }}</dd></div>
          <div><dt>{{ $t('info.bootSoftDevice') }}</dt><dd>{{ bootInfo.softDeviceVariant ?? $t('info.unknown') }} / {{ bootInfo.softDeviceVersion ?? $t('info.unknown') }} / {{ format_hex(bootInfo.softDeviceFwid) }}</dd></div>
          <div><dt>{{ $t('info.bootAddress') }}</dt><dd>{{ format_hex(bootInfo.bootAddress) }} · {{ $t('info.bootSource_' + bootInfo.bootAddressSource) }}</dd></div>
          <div><dt>{{ $t('info.bootSettings') }}</dt><dd>{{ bootInfo.settingsVersion ?? $t('info.unknown') }} · {{ $t(bootInfo.settingsCrcValid ? 'info.bootCrcValid' : 'info.bootCrcUnvalidated') }}</dd></div>
          <div><dt>{{ $t('info.bootCounter') }}</dt><dd>{{ bootInfo.bootloaderCounter ?? $t('info.unknown') }}</dd></div>
          <div><dt>{{ $t('info.bootAppCounter') }}</dt><dd>{{ bootInfo.applicationCounter ?? $t('info.unknown') }}</dd></div>
          <div><dt>{{ $t('info.bootHash') }}</dt><dd>{{ bootInfo.bootRegionSha256 ?? $t('info.unknown') }}<br>{{ format_optional_size(bootInfo.bootRegionBytes) }}</dd></div>
        </dl><p class="backup-hint">{{ $t('info.bootLimits') }}</p>
      </section>
      <section v-if="powerState !== 'unknown'" class="power-diagnostics">
        <h3>{{ $t('workflow.powerTitle') }}</h3>
        <p v-if="powerState === 'loading'" role="status">{{ $t('workflow.powerLoading') }}</p>
        <p v-else-if="powerState === 'unavailable'" role="status">{{ $t('workflow.powerUnavailable') }}</p>
        <p v-else-if="powerState === 'failed'" class="notice error" role="status">{{ $t('workflow.powerFailed') }}</p>
        <dl v-if="powerInfo" class="device-grid">
          <div><dt>{{ $t('workflow.powerReset') }}</dt><dd>{{ format_hex(powerInfo.resetReasonRaw) }}</dd></div>
          <div><dt>{{ powerPresentation.voltageLabel }}</dt><dd>{{ format_battery_voltage(powerInfo.batteryMillivolts) }}</dd></div>
          <div><dt>{{ $t('workflow.powerMode') }}</dt><dd>{{ $t(!powerInfo.sampleCollected ? 'info.unknown' : powerInfo.lipoMode ? 'workflow.powerLipo' : 'workflow.powerOther') }}</dd></div>
          <div><dt>{{ $t('workflow.powerCharging') }}</dt><dd>{{ $t(!powerInfo.voltageValid || !powerInfo.lipoMode ? 'info.unknown' : powerInfo.chargingActive ? 'workflow.powerActive' : 'workflow.powerInactive') }}</dd></div>
          <div><dt>{{ powerPresentation.sleepLabel }}</dt><dd>{{ powerInfo.sampleCollected ? powerInfo.configuredSleepSeconds + ' s' : $t('info.unknown') }}</dd></div>
          <div><dt>{{ language.startsWith('de') ? 'Herkunft der Einstellungen' : 'Settings origin' }}</dt><dd>{{ powerPresentation.settingsLabel }}</dd></div>
        </dl>
        <p v-if="powerInfo" class="backup-hint">{{ powerPresentation.note }}</p>
        <p v-if="powerInfo" class="backup-hint">{{ power_freshness_text() }}</p>
        <p class="backup-hint">{{ $t('workflow.powerLimits') }}</p>
      </section>
      <p class="backup-hint">{{ $t('info.privacy') }}</p>
    </details>
    <section v-show="activeWorkspace === 'catalogue'" ref="catalogueWorkspace" id="catalogue-workspace" tabindex="-1" class="extra-tools" :aria-label="$t('workflow.extraTools')"><h2>{{ $t('workflow.extraTools') }}</h2><p>{{ $t('workflow.catalogueHint') }}</p>
    <button class="catalogue-toggle" type="button" :aria-expanded="catalogueOpen" aria-controls="figure-catalogue" @click="catalogueOpen = !catalogueOpen">{{ $t('info.catalogueOpen') }}</button>
    <CollectionAssistant v-if="visitedWorkspaces.has('catalogue')" ref="figureImport" :read-clock="readClock" :connected="connected" :blocked="(busy && !collectionBusy) || upload_diag_visible || syncDialog || zipDialog || meta_diag_visible || remoteActive" :generation="sessionGeneration" :directory="current_dir" :locale="language" :get-session="device_search_session" :get-transfer-session="collection_transfer_session" :revision="collectionRevision" :selected-figure="collectionSelected" @import-ready="$nextTick(focus_pending_figure_import)" @busy="collectionBusy = $event" @writing="collectionWriting = $event" @catalogue="on_collection_catalogue" @report="on_collection_report" @report-stale="on_collection_stale" @changed="on_collection_changed" @recovery="remember_recovery">
      <template #backup-audit><CollectionBackupAudit :locale="language" :catalogue="collectionCatalogue" :device-report="collectionReport" :device-stale="collectionStale || collectionWriting || mutating || pendingUploads > 0 || syncing || zipBusy || migrationBusy" :connected="connected" :blocked="busy || upload_diag_visible || syncDialog || zipDialog || meta_diag_visible || remoteActive" :directory="current_dir" @open-sync="open_collection_sync" @open-device="show_workspace('files')" /></template>
    </CollectionAssistant>
    <details class="extra-tools" @toggle="gameFolderOpened = gameFolderOpened || $event.currentTarget.open">
      <summary>{{ language === 'de_DE' ? 'Spielordner auf dem LCD anlegen' : 'Create a game folder on the LCD' }}</summary>
      <GameFolder v-if="gameFolderOpened" :catalogue="collectionCatalogue" :locale="language" :connected="connected"
        :supported="lcdGameFolderSupported" :blocked="busy || upload_diag_visible || syncDialog || zipDialog || meta_diag_visible || remoteActive"
        :generation="sessionGeneration" :with-session="with_game_folder_session" />
    </details>
    <div id="figure-catalogue"><CataloguePanel v-if="catalogueOpen" :firmware-version="connected ? firmwareVersion : undefined" :identity-confirmed="figureIdentityConfirmed" :catalogue="collectionCatalogue" :collection-report="cataloguePresenceReport" :collection-stale="collectionStale" :collection-historical="catalogueObservationHistorical" :collection-observed-at="catalogueObservationAt" :blocked="collectionBusy" :open-import="open_figure_import" @select-entry="collectionSelected = $event" /></div>
    </section>
    </div></div>
    <el-dialog :title="$t(diagnosticsContainsFiles ? 'info.capturePreviewTitle' : 'info.diagnosticPreviewTitle')" v-model="diagnosticsDialog" width="min(800px, 94vw)" :close-on-click-modal="!diagnosticsBusy" :close-on-press-escape="!diagnosticsBusy" :show-close="!diagnosticsBusy">
      <p class="diagnostic-export-hint">{{ $t('info.diagnosticPreviewHint') }}</p>
      <p class="backup-hint">{{ $t(diagnosticsContainsFiles ? 'info.capturePrivacy' : 'info.privacy') }}</p>
      <p class="property-filename">{{ diagnosticsFilename }}</p>
      <label class="diagnostic-json-label" for="diagnostic-json">{{ $t(diagnosticsContainsFiles ? 'info.captureJsonContent' : 'info.diagnosticJsonContent') }}</label>
      <textarea id="diagnostic-json" ref="diagnosticsText" class="diagnostic-json" readonly spellcheck="false" rows="12" :value="diagnosticsJson"></textarea>
      <p v-if="!nativeDiagnosticSaveAvailable" class="backup-hint">{{ $t('info.diagnosticPickerUnavailable') }}</p>
      <p class="diagnostic-export-status" role="status" aria-live="polite">{{ $t(diagnosticsStatus) }}</p>
      <template #footer><div class="diagnostic-export-actions">
        <button v-if="nativeDiagnosticSaveAvailable" type="button" @click="save_diagnostic_file" :disabled="diagnosticsBusy">{{ $t('info.diagnosticSaveFile') }}</button>
        <button type="button" @click="copy_diagnostics" :disabled="diagnosticsBusy">{{ $t('info.diagnosticCopy') }}</button>
        <button type="button" @click="select_diagnostics" :disabled="diagnosticsBusy">{{ $t('info.diagnosticSelect') }}</button>
        <button type="button" @click="download_diagnostics" :disabled="diagnosticsBusy">{{ $t('info.diagnosticTryDownload') }}</button>
        <button type="button" @click="diagnosticsDialog = false" :disabled="diagnosticsBusy">{{ $t('info.closeProperties') }}</button>
      </div></template>
    </el-dialog>

    <el-dialog :title="$t('properties.title')" v-model="meta_diag_visible" @close="reset_figure_info" @closed="restore_properties_trigger" width="min(640px, 94vw)" :close-on-click-modal="!mutating" :close-on-press-escape="!mutating" :show-close="!mutating">
      <p class="property-filename">{{ meta_form.name }}</p>
      <section v-if="figureInfoSupported" class="figure-file-read">
        <button type="button" :disabled="!connected || busy" @click="read_figure_info">{{ $t('info.figureRead') }}</button>
        <p class="read-only-label">{{ $t('info.figureReadBrief') }}</p>
        <details><summary>{{ $t('info.figureReadScope') }}</summary><p>{{ $t('info.figureReadHint') }}</p></details>
        <p v-if="figureInfoState === 'reading'" role="status">{{ $t('info.figureReading') }}</p>
        <p v-if="figureInfoState === 'failed'" role="alert">{{ $t('info.figureReadFailed') }}</p>
      </section>
      <FigureDetails v-if="meta_diag_visible && meta_form.row && meta_form.row.type === 'REG'" :key="meta_form.path + ':' + (figureInspection ? 'file' : 'metadata')" :metadata="figureInspection ? null : meta_form.amiibo" :id="figureInspection?.id || null" :inspection="figureInspection" :source="figureInspection ? 'local' : 'metadata'" :catalogue="collectionCatalogue" :firmware-version="firmwareVersion" :identity-confirmed="figureIdentityConfirmed" />
      <details class="property-edit"><summary>{{ $t('info.editProperties') }}</summary>
      <el-form ref="form" :model="meta_form" label-width="80px" :disabled="mutating">
        <el-form-item :label="$t('properties.remark')">
          <el-input v-model="meta_form.notes" aria-describedby="metadata-note-hint" :aria-invalid="!metadataNote.valid"></el-input>
          <p id="metadata-note-hint" class="metadata-note-hint" :class="{ invalid: !metadataNote.valid }" role="status">{{ metadata_note_hint() }}</p>
        </el-form-item>
        <el-form-item :label="$t('properties.attrib')">
          <el-checkbox v-model="meta_form.flags.hide">{{ $t('properties.hide') }}</el-checkbox>
          <el-checkbox v-model="meta_form.flags.readonly">{{ $t('properties.readonly') }}</el-checkbox>
        </el-form-item>
      </el-form>
      </details>
      <template #footer>
        <el-button :disabled="mutating" @click="meta_diag_visible = false">{{ $t('info.closeProperties') }}</el-button>
        <el-button type="primary" :loading="mutating" :disabled="!connected || busy || deviceWriteBlocked || !metadataNote.valid" @click="on_diag_meta_close">{{ $t('info.saveProperties') }}</el-button>
      </template>
    </el-dialog>

    <el-dialog :title="$t('workflow.zipTitle')" v-model="zipDialog" width="min(800px, 94vw)" :before-close="close_zip">
      <p>{{ $t('workflow.zipHint') }}</p><p class="property-filename">{{ $t('workflow.destination') }} {{ zipRoot }}</p>
      <label class="sync-picker">{{ $t('workflow.chooseZip') }}<input type="file" accept=".zip,application/zip" :disabled="busy" @change="on_zip_file"></label>
      <p>{{ zipFilename }}</p>
      <details v-if="zipPathAdvice?.count" class="zip-path-advice">
        <summary>{{ $t('workflow.zipPathSpace', {count:zipPathAdvice.count}) }}</summary>
        <ul><li v-for="item in zipPathAdvice.shortest" :key="item.path"><code>{{ item.path }}</code> · {{ $t(item.remaining < 0 ? 'workflow.pathExcess' : 'workflow.pathRemaining', {bytes:Math.abs(item.remaining)}) }}</li></ul>
      </details>
      <el-button @click="preview_zip" :disabled="!connected || busy || !zipFilename">{{ $t('info.syncCompare') }}</el-button>
      <section v-if="zipPlan" class="sync-plan">
        <p class="property-filename">{{ $t('workflow.source') }} {{ zipPlan.sourceRoot }} → {{ $t('workflow.destination') }} {{ zipPlan.rootPath }}</p>
        <p>{{ $t('info.syncSummary', zipPlan.summary) }}</p><p>{{ $t('workflow.selectionHint') }}</p>
        <div class="selection-actions"><button type="button" :disabled="busy" @click="select_plan('zip',true)">{{ $t('workflow.onlyNew') }}</button><button type="button" :disabled="busy" @click="select_plan('zip',false)">{{ $t('workflow.clearSelection') }}</button><span>{{ $t('workflow.selectedCount',{count:zipSelected.length}) }}</span></div>
        <div class="sync-entries"><label v-for="entry in zipPagedEntries" :key="entry.targetPath" class="sync-entry">
          <input v-if="entry.status==='add'||entry.status==='change'" type="checkbox" :value="entry.targetPath" v-model="zipSelected" :disabled="busy">
          <span>{{ $t('info.sync_' + entry.status) }} · {{ entry.targetPath }}</span><small v-if="entry.reason">{{ plan_reason(entry.reason) }}</small>
        </label></div>
        <div class="sync-pages"><button type="button" @click="zipPage--" :disabled="busy || zipPage<=1">{{ $t('tools.previous') }}</button>
          <span>{{ $t('tools.page',{page:zipPage,total:zipPageCount}) }}</span><button type="button" @click="zipPage++" :disabled="busy || zipPage>=zipPageCount">{{ $t('tools.next') }}</button></div>
        <el-button type="primary" @click="run_zip" :disabled="!connected || busy || deviceWriteBlocked || !zipSelected.length">{{ $t('info.syncRun',{count:zipSelected.length}) }}</el-button>
      </section>
      <TransferStatus v-if="transfer" :transfer="transfer" :stats="transferStats" :format-size="format_size" :can-cancel="true" :cancelling="transferCancelling" @cancel="cancel_transfer" />
      <p v-if="zipStatus" role="status">{{ zipStatus }}</p><el-button v-if="zipBusy" :disabled="workflowCancelling" @click="cancel_transfer">{{ $t('tools.cancel') }}</el-button>
    </el-dialog>
    <el-dialog class="sync-dialog-compact" :title="$t('info.syncOpen')" v-model="syncDialog" width="min(780px, 94vw)" :before-close="close_sync">
      <p>{{ $t('info.syncNotice') }}</p>
      <p>{{ syncRoot }}</p>
      <p v-if="syncFolderName">{{ $t(syncFolderContents ? 'info.syncContentsHint' : 'info.syncUploadFolderHint', {folder: syncFolderName}) }}</p>
      <div class="sync-picker-grid">
        <label class="sync-picker sync-pick-action" :class="{ 'pick-disabled': busy }"><span>{{ $t('info.syncFiles') }}</span><input type="file" multiple :disabled="busy" @change="on_sync_files" :aria-label="$t('info.syncFiles')"></label>
        <label class="sync-picker sync-pick-action" :class="{ 'pick-disabled': busy }"><span>{{ $t('info.syncFolder') }}</span><input type="file" webkitdirectory multiple :disabled="busy" @change="on_sync_files($event, true)" :aria-label="$t('info.syncFolder')"></label>
      </div>
      <UploadNameReview v-if="syncNames" ref="uploadNameReview" :key="syncNameSerial" :review="syncNames"
        :locale="language" :busy="busy" @edit="edit_sync_name" />
      <p v-if="syncFolderContents && syncNames?.adjusted">{{ language === 'de_DE' ? 'Für umbenannte oder übersprungene Einträge wird kein neuer Vergleichsstand gespeichert. Eine frühere Vergleichsdatei kann weiterhin die Zielpfade prüfen.' : 'Renaming or skipping entries disables saving a new comparison reference. An existing reference can still check the destination paths.' }}</p>
      <div v-if="syncFolderContents && syncFolderName">
        <label class="sync-picker">{{ $t('info.historyChoose') }} <input type="file" accept=".json" :disabled="busy" @change="on_sync_history"></label>
        <span v-if="syncHistoryName">{{ syncHistoryName }} <button type="button" :disabled="busy" @click="on_sync_history(null)">{{ $t('info.historyClear') }}</button></span>
        <p>{{ $t('info.historyHint') }}</p>
      </div>
      <div class="sync-compare-actions">
      <p class="sync-selection-count" aria-live="polite">{{ $t('info.syncSelectedFiles', { count: syncFileCount }) }}</p>
        <el-button @click="build_sync_plan(false)" :disabled="!connected || busy || !syncFileCount || !!syncNames?.problems">{{ $t('info.syncCompare') }}</el-button>
        <el-button type="primary" v-if="!syncFolderContents && !syncHistoryName" @click="build_sync_plan(true)" :disabled="!connected || busy || !syncFileCount || !!syncNames?.problems">{{ language.startsWith('de') ? 'Schnellvergleich (nur Auswahl)' : 'Quick comparison (selection only)' }}</el-button>
      </div>
      <details v-if="syncRoot.startsWith('E:/')" class="backup-resume">
        <summary>{{ language === 'de_DE' ? 'Uploadentwurf lokal speichern' : 'Keep upload draft locally' }}</summary>
        <p>{{ language === 'de_DE' ? 'Optional: speichert die ausgewählten Dateien in diesem Browser unter derselben Webadresse (max. 2 MiB). Nach Neustart erneut vergleichen; keine automatische Übertragung oder Wiederherstellung alter Schreibbestätigungen. Browserdaten können gelöscht werden.' : 'Optional: stores selected files in this browser at the same web address (max. 2 MiB). Compare again after restart; no automatic upload or reuse of old write receipts. Browser data can be removed.' }}</p>
        <button type="button" :disabled="!connected || busy || !syncFileCount || !!syncNames?.problems || !!syncHistoryName || !!syncResume" @click="save_sync_draft">{{ language === 'de_DE' ? 'Auswahl merken' : 'Save selection' }}</button>
        <button type="button" :disabled="!connected || busy || !!syncResume" @click="load_sync_draft">{{ language === 'de_DE' ? 'Auswahl laden' : 'Load selection' }}</button>
        <button type="button" :disabled="busy" @click="delete_sync_draft">{{ language === 'de_DE' ? 'Entwurf löschen' : 'Delete draft' }}</button>
      </details>
      <details v-if="syncRoot.startsWith('E:/')" class="backup-resume" aria-labelledby="upload-jobs-heading">
        <summary id="upload-jobs-heading">{{ language.startsWith('de') ? 'Gespeicherte Uploadaufträge' : 'Saved upload jobs' }}</summary>
        <p>{{ language.startsWith('de') ? 'Bis zu acht Auswahlen für später aufbewahren. Jeden Auftrag nach dem Laden mit dem aktuellen Gerät vergleichen und ausdrücklich starten.' : 'Keep up to eight selections for later. Compare each loaded job with the current device and start it explicitly.' }}</p>
        <label>{{ language.startsWith('de') ? 'Auftragsname (optional)' : 'Job name (optional)' }} <input v-model="syncJobName" type="text" maxlength="80" :disabled="busy"></label>
        <button type="button" :disabled="!connected || busy || !syncFileCount || !!syncNames?.problems || !!syncHistoryName || !!syncResume" @click="save_sync_job">{{ language.startsWith('de') ? 'Auswahl als Auftrag speichern' : 'Save selection as a job' }}</button>
        <UploadJobQueue v-if="syncDialog" :locale="language" :blocked="busy || !!syncResume" :binding="syncDraftBinding" :refresh-key="syncJobRefresh" @load-selection="load_sync_job" />
      </details>
      <button v-if="syncDraftBusy" type="button" @click="cancel_sync_draft">{{ language === 'de_DE' ? 'Abbrechen' : 'Cancel' }}</button>
      <p v-if="syncDraftStatus" role="status">{{ syncDraftStatus }}</p>
      <section v-if="syncPlan" class="sync-plan">
        <p v-if="syncComparison" class="sync-measurement" role="status"><strong>{{ syncComparison.mode==='selection' ? (language.startsWith('de') ? 'Schnellvergleich' : 'Quick comparison') : (language.startsWith('de') ? 'Vollständiger Vergleich' : 'Full comparison') }} · {{ new Intl.NumberFormat(language.startsWith('de') ? 'de-DE' : 'en-GB', {minimumFractionDigits:3, maximumFractionDigits:3}).format(syncComparison.elapsedMs/1000) }} s</strong><span>{{ syncComparison.files }} {{ language.startsWith('de') ? 'Dateien' : 'files' }} · {{ syncComparison.operations.readDirectory }} {{ language.startsWith('de') ? (syncComparison.operations.readDirectory===1 ? 'Verzeichnisabfrage' : 'Verzeichnisabfragen') : (syncComparison.operations.readDirectory===1 ? 'directory call' : 'directory calls') }} · {{ syncComparison.operations.readFileDigest + syncComparison.operations.readFileDigestsBatch }} {{ language.startsWith('de') ? 'Hash-Abfragen' : 'hash calls' }}</span></p>
        <p v-if="syncPreviewPartial" role="status">{{ language.startsWith('de') ? 'Nur ausgewählte Zielpfade geprüft. Andere Gerätedateien werden hier nicht aufgelistet. Der vollständige Vergleich bleibt verfügbar.' : 'Only selected destination paths checked. Other device files are not listed here. Full comparison remains available.' }}</p>
        <div class="sync-filter" role="group" :aria-label="$t('info.syncShow')">
          <button v-for="(count, key) in syncCounts" :key="key" type="button" :aria-pressed="syncFilter === key"
            @click="syncFilter = key; syncPage = 1">{{ $t('info.compare_' + key) }} ({{ count }})</button>
        </div>
        <div class="selection-actions"><button type="button" :disabled="busy" @click="select_plan('sync',true)">{{ $t('workflow.onlyNew') }}</button><button type="button" :disabled="busy" @click="select_plan('sync',false)">{{ $t('workflow.clearSelection') }}</button><span>{{ $t('workflow.selectedCount',{count:syncSelected.length}) }}</span></div>
        <div class="sync-entries" v-memo="[syncPagedEntries, syncSelected, busy, connected, language]">
          <div v-for="entry in syncPagedEntries" :key="entry.targetPath" class="sync-entry">
            <label><input v-if="entry.status === 'add' || entry.status === 'change'" type="checkbox" :value="entry.targetPath" v-model="syncSelected" :disabled="busy">
              <span class="sync-entry-text"><small class="sync-entry-state">{{ $t('info.compare_' + entry.comparison) }}</small><span class="sync-entry-name">{{ entry.relativePath }}</span></span>
              <small v-if="entry.history">{{ $t('info.history_' + entry.history) }}</small>
            </label>
            <button v-if="entry.status === 'deviceOnly' || (entry.expected && ['change','conflict'].includes(entry.comparison))" type="button" :disabled="busy || !connected" @click="download_sync_entry(entry.targetPath)">{{ $t('info.syncSaveDevice') }}</button>
            <small v-if="entry.reason">{{ plan_reason(entry.reason) }}</small>
            <button v-if="entry.status === 'blocked'" type="button" :disabled="busy" @click="$refs.uploadNameReview?.focusTarget(entry.targetPath)">{{ language === 'de_DE' ? 'Zielnamen bearbeiten' : 'Edit destination name' }}</button>
          </div>
          <p v-if="!syncPagedEntries.length">{{ $t('info.syncEmpty') }}</p>
        </div>
        <div class="sync-pages"><button type="button" @click="syncPage--" :disabled="busy || syncPage <= 1">{{ $t('tools.previous') }}</button>
          <span>{{ $t('tools.page', {page:syncPage,total:syncPageCount}) }}</span>
          <button type="button" @click="syncPage++" :disabled="busy || syncPage >= syncPageCount">{{ $t('tools.next') }}</button></div>
        <label v-if="syncRoot.startsWith('E:/')"><input type="checkbox" v-model="syncAuditAfter" :disabled="busy"> {{ language.startsWith('de') ? 'Neue Dateien nach dem Schreiben unabhängig prüfen (SHA-256 + Raw128; dauert länger)' : 'Independently verify new files after writing (SHA-256 + Raw128; takes longer)' }}</label>
        <el-button type="primary" @click="run_sync()" :disabled="!connected || busy || deviceWriteBlocked || !syncSelected.length">{{ $t('info.syncRun', { count: syncSelected.length }) }}</el-button>
        <div v-if="syncNewFolderTarget">
          <p>{{ $t('info.directFolderHint') }}</p>
          <el-button @click="run_sync(true)" :disabled="!connected || busy || deviceWriteBlocked">{{ $t('info.directFolderAction') }}</el-button>
        </div>
      </section>
      <TransferStatus v-if="transfer" :transfer="transfer" :stats="transferStats" :format-size="format_size" :can-cancel="true" :cancelling="transferCancelling" @cancel="cancel_transfer" />
      <p v-if="syncStatus" role="status">{{ syncStatus }}</p>
      <el-button v-if="syncHistoryReady" :disabled="busy" @click="save_sync_history">{{ $t('info.historySave') }}</el-button>
      <el-button v-if="syncing" :disabled="workflowCancelling" @click="cancel_sync">{{ $t('tools.cancel') }}</el-button>
    </el-dialog>
    <el-dialog :title="$t('upload.title')" v-model="upload_diag_visible" width="min(560px, 92vw)" :before-close="on_upload_diag_close">
      <div>
        <p class="upload-destination">{{ uploadHub.destination }} <strong>{{ current_dir }}</strong></p>
        <div class="upload-choices">
          <label class="upload-choice">{{ uploadHub.folder }}<input type="file" webkitdirectory multiple :disabled="busy || !connected" @change="on_upload_folder_choice"></label>
          <label class="upload-choice">{{ uploadHub.zip }}<input type="file" accept=".zip,application/zip" :disabled="busy || !connected" @change="on_upload_zip_choice"></label>
        </div>
        <p class="backup-hint">{{ uploadHub.planHint }}</p>
        <h3>{{ uploadHub.files }}</h3>
<TransferStatus v-if="transfer" :transfer="transfer" :stats="transferStats" :format-size="format_size" :can-cancel="true" :cancelling="transferCancelling" @cancel="cancel_transfer" />
              <p>{{ $t('tools.uploadNotice') }}</p>
        <div class="upload-dropzone" @dragover.prevent @drop.stop.prevent="on_upload_drop" :aria-busy="uploadDropBusy">
          <span class="upload-symbol" aria-hidden="true">↑</span>
          <p>{{ uploadHub.drop }}</p>
          <p v-if="uploadDropBusy" role="status">{{ uploadHub.scanning }}</p>
        <label class="upload-choice">{{ uploadHub.chooseFiles }}<input type="file" multiple :disabled="deviceWriteBlocked || busy || !connected || enteringDfu" @change="on_upload_folder_choice"></label>
        <p class="upload-dropzone-hint">{{ language.startsWith('de') ? 'Auch einzelne Dateien öffnen zuerst die Namens- und Übertragungsvorschau. Vor dem Start wird das vollständige Sollmanifest lokal gespeichert.' : 'Individual files also open the name and transfer preview first. The complete expected manifest is stored locally before writing starts.' }}</p>
        </div>
      </div>
      <template #footer>
        <span role="status" aria-live="polite">{{ pendingUploads ? uploadHub.queued + ': ' + pendingUploads : fastUploadStatus || uploadHub.idle }}</span>
        <el-button @click="on_upload_diag_close(() => { upload_diag_visible = false })">{{ uploadHub.close }}</el-button>
      </template>
    </el-dialog>

  <footer class="source-footer">
    <a :href="handoffGuideUrl" target="_blank" rel="noopener noreferrer">{{ browserVersionLabel }} · {{ language.startsWith('de') ? 'Versionshinweise' : 'Release notes' }}</a>
    <a href="?workspace=extras#versions-downloads" @click.prevent="open_versions_downloads">{{ language.startsWith('de') ? 'Versionen & Downloads' : 'Versions & downloads' }}</a>
    <a :href="licensesUrl" target="_blank" rel="noopener noreferrer">{{ language.startsWith('de') ? 'Quellen & Lizenzen' : 'Source & licenses' }}</a>
  </footer>
  </main></el-config-provider>
</template>



<script>
import DeviceStorageCard from "./components/DeviceStorageCard.vue"
import { colorStudioLabels } from "./i18n/color-studio.js"
import { deviceNicknameStorageKey, normalizeDeviceNickname } from "./lib/device-nickname.js"
import { storageUsage, storageAmount } from "./lib/device-storage-display.js"
import { getWebBuildIdentity } from "./lib/web-build-identity.js"
import { supportsStorageRecoveryDiagnostics, requireRecoveryBackup, recoveryMessage } from "./lib/storage-recovery.js"
import { defineRecoverableAsyncComponent as defineAsyncComponent } from './lib/recoverable-async-component.js'
import { nextModeStep, fileTransportBusy } from './lib/bluetooth-mode-switch.js'
import * as pixl from "./lib/pixl.ble"
import { sharedEventDispatcher } from "./lib/event"
import * as proto from "./lib/pixl.proto"
import { classifyRenameListing } from './lib/rename-confirmation.js'
import { getElementLocale,prepareLanguage } from "./i18n"
import { diagnosticBuildIdentity } from './lib/firmware-build-reference.js'
import { createPowerFreshnessObserver,powerFreshnessText } from './lib/power-sample-freshness.js'
import { filterRows, joinDevicePath, sha256, saveBlob, saveBlobWithPicker } from "./lib/browser-tools.js"
import { loadBackupTools, loadBackupZip, previewZipImport, executeZipImport } from "./lib/file-workflows.js"
import { readTimeEstimate, formatReadDuration } from "./lib/read-time-estimate.js"
import { formatBatteryVoltage, normalizePowerDiagnostics } from "./lib/power-diagnostics.js"
import { derivePowerProvenance, powerProvenancePresentation } from "./lib/power-provenance.js"
import { normalizeBootDiagnostics, formatHexWord } from "./lib/boot-diagnostics.js"
import { normalizeDrives, normalizeRuntimeDiagnostics, memorySampleEvidenceKey, runtimeVfsDetailKey, uploadSpaceAvailable, createDiagnostics, transferFailure } from "./lib/device-info.js"
import { diagnosticSectionKeys, collectDiagnosticSnapshot, createCombinedDiagnosticReport } from "./lib/diagnostic-snapshot.js"
import { hasFigureReference } from "./lib/figure-compatibility.js"
import { buildDiagnosticBoard } from "./lib/lcd-build-diagnostics.js"
import { supportsFlashDiagnostics } from "./lib/flash-diagnostics.js"
import { hasBatteryLabel, setBatteryLabel, batteryLabelReport, displayBuildReference, firmwareBoard, supportsFolderPublication, requiresBoundStorageIdentity } from "./lib/hardware-profile.js"
import { supportsMenuDiagnostics, supportsBleTestDiagnostics, supportsLinkDiagnostics, supportsStorageGcDiagnostics, normalizeMtuDiagnostics } from "./lib/device-extra-diagnostics.js"
import { assertPortableEntryName, assertWritableDevicePath, portableNameKey, devicePathSpace, backupPathSpace } from "./lib/portable-names.js"
import { editMetadataFlags } from "./lib/raw-metadata.js"
import { safeUpload, writableDirectoryPath } from "./lib/safe-upload.js"
import { uploadNameTree, reviewUploadNames } from "./lib/upload-names.js"
import { collectUploadDrop } from "./lib/upload-drop.js"
import { createSyncPlan, createSyncJob, executeSyncJob, auditAcknowledgedSync } from "./lib/sync-plan.js"
import { makeUploadDraft, restoreUploadDraft, saveUploadDraft, readUploadDraft, readUploadDraftIdentity, deleteUploadDraft, requestUploadDraftPersistence, uploadDraftErrorText } from "./lib/stored-upload-draft.js"
import { createUploadJobStore, uploadJobErrorText } from './lib/stored-upload-jobs.js'
import { newFolderUploadRoot, executeNewFolderUpload, prepareLeafUploads, pendingFolderUpload } from "./lib/new-folder-upload.js"
import { HISTORY_FILENAME, folderBinding, readSyncHistory, createSyncHistory } from "./lib/sync-history.js"
import { instrumentComparison, normalizeComparisonObservation } from "./lib/comparison-observation.js"
import { captureTransferLink, createBackupTransferObservation, normalizeTransferObservation, createSyncTransferObservation, normalizeSyncTransferObservation, createUploadSelection, syncTransferObservationCsv } from "./lib/transfer-observation.js"
import { createUploadPhaseRecorder, normalizeUploadPhaseObservation, uploadPhaseObserver } from './lib/upload-phase-recorder.js'
import { createTransferMeter } from "./lib/transfer-meter.js"
import { diffStagedGroupTotals, supportsStagedGroupTotals } from './lib/staged-group-totals.js'
import { supportsStagedGroupProfile } from './lib/staged-group-profile.js'
import { supportsGroupCopyProfile } from './lib/group-copy-profile.js'
import { supportsWriteProfileDiagnostics } from './lib/startup-diagnostics.js'
import { TAG_LENGTHS, inspectTagStructure, metadataFigureId } from "./lib/figure-info.js"
import { directoryBreadcrumbs, checkedPageSize } from "./lib/folder-navigation.js"
import { metadataNoteInfo } from "./lib/metadata-note.js"
import { deploymentPath } from "./lib/deployment-path.js"
import { bluetoothAccessIssue } from "../public/dfu/bluetooth-access.mjs"
import { version as webVersion } from "../package.json"
import { formatBuildVersion } from './lib/build-version.js'
import { bindingDigest, matchesSavedSelection, verifyJob } from './lib/transfer-jobs.js'
import { setOfflineActivity } from './lib/offline-activity.js'
import { projectDownloads } from "./lib/project-downloads.js"
import { currentLcdDownloads, dfuReference } from "./lib/release-packages.js"
import releases from "./data/firmware-releases.json"
import { lcdPreviewPackages } from "../public/dfu/lcd-private-reference.mjs"
import { lcdApp720Package } from "../public/dfu/connected-lcd720.mjs"
import { lcdApp721Package } from "../public/dfu/connected-lcd721.mjs"
import { lcdApp722Package } from "../public/dfu/connected-lcd722.mjs"



export default {
  components: {
    BluetoothModeSwitch: defineAsyncComponent(() => import('./components/BluetoothModeSwitch.vue')),
    ThemeSwitcher: defineAsyncComponent(() => import("./components/ThemeSwitcher.vue")),
    UploadPhaseSummary: defineAsyncComponent(() => import('./components/UploadPhaseSummary.vue')),
    TransferStart: defineAsyncComponent(() => import('./components/TransferStart.vue')),
    UploadRunComparison: defineAsyncComponent(() => import('./components/UploadRunComparison.vue')),
    TransferJobs: defineAsyncComponent(() => import('./components/TransferJobs.vue')),
    InterruptedTransferCapture: defineAsyncComponent(() => import('./components/InterruptedTransferCapture.vue')),
    BleImageSender: defineAsyncComponent(() => import('./components/BleImageSender.vue')),
    LcdTestPanel: defineAsyncComponent(() => import('./components/LcdTestPanel.vue')),
    VersionsDownloads: defineAsyncComponent(() => import('./components/VersionsDownloads.vue')),
    ConnectedLcd: defineAsyncComponent(() => import('./components/ConnectedLcd.vue')),
    CurrentLcdDownloads: defineAsyncComponent(() => import('./components/CurrentLcdDownloads.vue')),
    FirmwareBoardChoice: defineAsyncComponent(() => import('./components/FirmwareBoardChoice.vue')),
    BatteryVoltageHistory: defineAsyncComponent(() => import('./components/BatteryVoltageHistory.vue')),
    DriveRequestObservations: defineAsyncComponent(() => import('./components/DriveRequestObservations.vue')),
    CollectionBackupAudit: defineAsyncComponent(() => import('./components/CollectionBackupAudit.vue')),
    BackupLibrary: defineAsyncComponent(() => import('./components/BackupLibrary.vue')),
    UploadJobQueue: defineAsyncComponent(() => import('./components/UploadJobQueue.vue')),
    BackupExportOptions: defineAsyncComponent(() => import('./components/BackupExportOptions.vue')),
    HardwareProfile: defineAsyncComponent(() => import('./components/HardwareProfile.vue')),
    GameFolder: defineAsyncComponent(() => import('./components/GameFolder.vue')),
    GuidedReportComparison: defineAsyncComponent(() => import('./components/GuidedReportComparison.vue')), GuidedDeviceCheck: defineAsyncComponent(() => import('./components/GuidedDeviceCheck.vue')), UploadNameReview: defineAsyncComponent(() => import('./components/UploadNameReview.vue')), MenuRunComparison: defineAsyncComponent(() => import('./components/MenuRunComparison.vue')), BackupComparison: defineAsyncComponent(() => import('./components/BackupComparison.vue')), DeviceStorageCard, DisplayPhoto: defineAsyncComponent(() => import('./components/DisplayPhoto.vue')), ScreenAwake: defineAsyncComponent(() => import('./components/ScreenAwake.vue')), CardSlotInspection: defineAsyncComponent(() => import('./components/CardSlotInspection.vue')), DiagnosticOverview: defineAsyncComponent(() => import('./components/DiagnosticOverview.vue')), CollectionAssistant: defineAsyncComponent(() => import('./components/CollectionAssistant.vue')), SelectionPreview: defineAsyncComponent(() => import('./components/SelectionPreview.vue')), DeviceSearch: defineAsyncComponent(() => import('./components/DeviceSearch.vue')), RemoteControl: defineAsyncComponent(() => import('./components/RemoteControl.vue')), StartupDiagnostics: defineAsyncComponent(() => import('./components/StartupDiagnostics.vue')), MigrationAssistant: defineAsyncComponent(() => import('./components/MigrationAssistant.vue')), TransferStatus: defineAsyncComponent(() => import('./components/TransferStatus.vue')), UpdateCheck: defineAsyncComponent(() => import('./components/UpdateCheck.vue')), CataloguePanel: defineAsyncComponent(() => import('./components/CataloguePanel.vue')), FigureDetails: defineAsyncComponent(() => import('./components/FigureDetails.vue')) },
  data() {
    return {
      diagnosticsContainsFiles: false,
      diagnosticsDialog: false, diagnosticsJson: '', diagnosticsFilename: '', diagnosticsStatus: 'info.diagnosticReady', diagnosticsSaving: false, diagnosticsCopying: false,
      captureUnsaved:false,evidenceRevision:0,evidenceWriteWarning:'',pendingUploadOutcomes:[],powerFreshness:null,
      jobAuditBusy:false,jobAuditUnsaved:false,activeTransferJob:null,transferJobIdentity:null,
      zipPathAdvice: null, renameDraft: '', backupReferenceLoading: false, backupResumeInfo: null, storeBackup:false, storedBusy:false, storedHead:null, storedError:'', persistStatus:'',
      zipDialog: false, zipBusy: false, zipRoot: '', zipFilename: '', zipPlan: null, zipSelected: [], zipStatus: '', zipPage: 1,
      activeWorkspace: 'files', visitedWorkspaces: new Set(['files']), figureImportFocusPending: false, previewSelection: null, previewBusy: false, previewSerial: 0, remoteActive: false, streamActive: false, streamSending: false, streamExporting: false,
      renameNotice: null,
      powerInfo: null, powerState: 'unknown', devicePanelOpen: false, startupBusy: false, displayPhotoBusy: false, bleTestBusy: false, guidedCheckOpened: false, guidedComparisonOpened: false,
      flashInfo:null, flashState:'unknown', storageLayoutBytes:null, batteryLabelConfirmed:false, hardwareProfileError:false,
      interruptedCaptureBusy: false,
      fullDiagnosticSnapshot: null, fullDiagnosticBusy: false, fullDiagnosticProgress: null, fullDiagnosticInterrupted: false, readClock: 0,
      tableData: [], demoMode: false, catalogueOpen: false, migrationBusy: false,
      driveInfo: [], transportInfo: null, infoLoading: false,
      uploadGroupPolicy:'auto', lastUploadSelection:null,
      requestedDfuPackage: null,
      transferStats: null, transferHistory: [], comparisonHistory: [], lastDownload: null, runtimeInfo: null, runtimeState: 'unknown', bootInfo: null, bootState: 'unknown', lastDfuReference: '',
      gameFolderOpened:false,
      safeUploads: false, recoveryNotes: [], cancellingUploads: false, workflowCancelling: false,
      syncDialog: false, syncRoot: '', syncing: false, syncFileCount: 0, syncNames: null, syncNameSerial: 0,
      syncHistoryName: '', syncHistoryReady: null, syncResume: null, syncDraftBusy: false, syncDraftStatus: '',
      syncJobName: '', syncJobRefresh: 0,
      syncPlan: null, syncPreviewPartial: false, syncComparison: null, syncAuditAfter: false, syncSelected: [], syncStatus: '', syncPage: 1, syncFilter: 'all', syncFolderName: '', syncFolderContents: false,
      collectionReport:null, collectionStale:false, collectionObservation:null, collectionRevision:0, collectionBusy:false, collectionWriting:false, collectionCatalogue:undefined, deviceSearchOpened:false, collectionSelected:null, searchBusy: false, searchQuery: '', typeFilter: 'all', dialogPending: false, backingUp: false,
      page: 1, pageSize: 100, sortKey: 'name', sortOrder: 'ascending',
      cancellingBackup: false, lastBackup: null, transfer: null, browserIssue: '',
      verifyUploads: false, replaceUploads: false, fastUploadStatus: '',
      connBtnType: "",
      connBtnText: `${this.$t("conn.connect")}`,
      version: "",
      connected: false,
      table_loading: false, listingError: false, backupDriveOpenError: false,
      mutating: false, connecting: false, disconnecting: false, enteringDfu: false, pendingUploads: 0, pendingDownloads: 0,
      sessionGeneration: 0, listingGeneration: 0, firmwareVersion: "", recoveryStatus: null,
      deviceNickname:'', nicknameDraft:'', nicknameReady:false, nicknameStatus:'',
      current_dir: "",
      upload_diag_visible: false, uploadDropBusy: false,
      table_selection: [],
      language: this.$i18n.locale,
      languageMode: window.AllmiiboLanguage.getMode(),
      meta_diag_visible: false,
      figureInspection: null, figureInfoState: 'idle', figureInfoGeneration: 0, confirmedFigureRequest: null,
      meta_form: {
        notes: "",
        flags: {
          hide: false, readonly: false
        },
        amiibo: {
          head: 0,
          tail: 0
        },
        name: "",
        row: null
      }
    }
  },

  watch: {
    async figureIdentityRequest(request) {
      this.confirmedFigureRequest = null;
      if (!request) return;
      const confirmed = await proto.trusted_storage_session(request.version).catch(() => false);
      if (confirmed && this.figureIdentityRequest === request) this.confirmedFigureRequest = request;
    },
    publicOfflineBusy: { flush:'sync', immediate:true, handler(value) { setOfflineActivity(this,value); } },
    transferJobBinding: { immediate:true, async handler(value) {
      this.transferJobIdentity=null;
      if(!value)return;
      const digest=await bindingDigest(value.deviceKey).catch(()=>null);
      if(value===this.transferJobBinding && digest)this.transferJobIdentity={...value,digest};
    } },
    collectionRevision(){this.collectionObservation=null;},
    mutating(value){if(value)++this.collectionRevision;},
    pendingUploads(value,previous){if(value>previous)++this.collectionRevision;},
    syncing(value){if(value)++this.collectionRevision;},
    zipBusy(value){if(value)++this.collectionRevision;},
    migrationBusy(value){if(value)++this.collectionRevision;},
    collectionWriting(value){if(value)++this.collectionRevision;}
  },
  computed: {
    figureIdentityRequest() {
      const visible = (this.activeWorkspace === 'catalogue' && this.catalogueOpen) || this.meta_diag_visible;
      if (!visible || !this.connected || !hasFigureReference(this.firmwareVersion)) return null;
      return { generation: this.sessionGeneration, version: this.firmwareVersion };
    },
    figureIdentityConfirmed() {
      const request = this.figureIdentityRequest;
      return !!request && this.confirmedFigureRequest?.generation === request.generation &&
        this.confirmedFigureRequest.version === request.version;
    },
    publicOfflineBusy() { return !!(this.busy || this.connecting || this.disconnecting || this.remoteActive || this.streamActive || this.streamSending || this.streamExporting || this.jobAuditUnsaved || this.captureUnsaved || this.unsavedUploadOutcome || (this.lastBackup && (!this.lastBackup.savedConfirmed || this.lastBackup.saving))); },
    unsavedUploadOutcome(){return this.pendingUploadOutcomes[0]??null;},
    deviceWriteBlocked() { return this.recoveryStatus?.writeBlocked===true; },
    backupActionLabel() { return this.deviceWriteBlocked ? (this.language.startsWith('de') ? 'Gesamtes E: sichern (ZIP)' : 'Back up all E: (ZIP)') : this.$t('tools.backup'); },
    recoveryNotice() { return recoveryMessage(this.recoveryStatus,this.language.startsWith('de')); },
    recoveryBackupBlocked() { return this.deviceWriteBlocked && !(this.recoveryStatus?.state==='available' && this.recoveryStatus.data?.active && this.recoveryStatus.data?.mounted); },
    lcdGameFolderSupported() { return buildDiagnosticBoard(this.firmwareVersion) === 'LCD'; },
    screenAwakeActive() { return this.streamSending || this.streamExporting || this.connected && (this.interruptedCaptureBusy || this.backingUp || this.fullDiagnosticBusy || this.startupBusy || this.collectionBusy || this.searchBusy || this.migrationBusy || this.syncing || this.zipBusy || this.pendingUploads > 0 || this.pendingDownloads > 0); },
    catalogueObservationHistorical() { return !this.connected && !this.connecting && !this.collectionStale && !!this.collectionObservation; },
    cataloguePresenceReport() { return this.catalogueObservationHistorical ? this.collectionObservation.report : this.collectionReport; },
    catalogueObservationAt() { return this.catalogueObservationHistorical ? this.collectionObservation.checkedAt : ''; },
    currentDfuReference() {
      const base = this.lastDfuReference || '';
      return this.connected && this.deviceWriteBlocked ? base + (base ? '&' : '#') + 'recovery=1' : base;
    },
    dfuPageUrl() { return deploymentPath('dfu/web.html') + this.currentDfuReference; },
    licensesUrl() { return deploymentPath('licenses/index.html'); },
    handoffGuideUrl() { return deploymentPath('guide/WEB369.txt'); },
    lcdTestPackageUrl() { return deploymentPath('firmware/Allmiibo_LCD_DE4_4_t14_App708_NUR_APP_TEST.zip'); },
    transferJobBinding() {
      void this.sessionGeneration;
      const deviceKey=this.connected && pixl.get_device_key?.();
      return deviceKey && this.firmwareVersion && this.current_dir ? {deviceKey,firmwareVersion:this.firmwareVersion,rootPath:this.current_dir.length>3?this.current_dir.replace(/\/$/,''):this.current_dir} : null;
    },
    currentTransferWebIdentity() { return getWebBuildIdentity(); },
    syncDraftBinding() {
      if (!this.connected || !this.syncDialog) return null;
      void this.sessionGeneration;
      return this.sync_draft_context();
    },
    archiveLinks() { return projectDownloads(webVersion); },
    browserVersionLabel() { return formatBuildVersion(webVersion); },
    guideUrl() {
      if (this.languageMode === 'auto') return deploymentPath('guide') + '/';
      return deploymentPath(this.language === 'de_DE' ? 'guide/index.html' : 'guide/en.html');
    },
    uploadHub() { return this.language.startsWith('de') ? { destination:'Zielordner:', folder:'Ordner auswählen', zip:'Sicherungs-ZIP auswählen', files:'Dateien und Ordner', drop:'Dateien, Ordner oder eine Sicherungs-ZIP hier ablegen – zuerst Vorschau, kein automatisches Schreiben.', scanning:'Lokale Auswahl wird gelesen …', chooseFiles:'Dateien auswählen und prüfen', planHint:'Ordner und ZIP öffnen zuerst eine Vorschau. Dort wählst du aus, was übertragen wird. Ordnernamen und Metadaten bleiben erhalten.', queued:'Dateien in der Warteschlange', idle:'Keine laufende Übertragung', close:'Schließen' } : { destination:'Destination folder:', folder:'Choose folder', zip:'Choose backup ZIP', files:'Files and folders', drop:'Drop files, folders or one backup ZIP here – preview first, no automatic writes.', scanning:'Reading local selection …', chooseFiles:'Choose and review files', planHint:'Folders and ZIPs first open a preview. Choose what to transfer there. Folder names and metadata are preserved.', queued:'Files in the queue', idle:'No transfer running', close:'Close' }; },
    metadataNote() { return metadataNoteInfo(this.meta_form.notes); },
    diagnosticsBusy() { return this.diagnosticsSaving || this.diagnosticsCopying; },
    batteryHistoryBlocked() {
      return !this.devicePanelOpen || this.activeWorkspace !== 'device' || this.busy || this.connecting ||
        this.disconnecting || this.remoteActive || this.diagnosticsBusy || this.diagnosticsDialog ||
        this.upload_diag_visible || this.meta_diag_visible || this.syncDialog || this.zipDialog;
    },
    powerPresentation() {
      return powerProvenancePresentation(this.power_provenance(this.powerInfo), this.language);
    },
    nativeDiagnosticSaveAvailable() { return typeof window !== 'undefined' && typeof window.showSaveFilePicker === 'function'; },
    elementLocale() { return getElementLocale(this.language) },
    breadcrumbs() { return directoryBreadcrumbs(this.current_dir); },
    figureInfoSupported() { return this.meta_form.row?.type === 'REG' && TAG_LENGTHS.includes(this.meta_form.row?.sizeBytes); },
    lcdTestSupported() { return supportsBleTestDiagnostics(this.firmwareVersion); },
    lcdCleanupSupported() { return supportsStorageGcDiagnostics(this.firmwareVersion); },
    storageCleanup() { return this.fullDiagnosticSnapshot?.sections.storage?.data?.cleanup || null; },
    storageCleanupObservedAt() { return this.storageCleanup ? this.fullDiagnosticSnapshot.sections.storage.observedAt : null; },
    busy() { return this.jobAuditBusy || this.interruptedCaptureBusy || this.uploadDropBusy || this.syncDraftBusy || this.bleTestBusy || this.displayPhotoBusy || this.fullDiagnosticBusy || this.collectionBusy || this.previewBusy || this.searchBusy || this.startupBusy || this.migrationBusy || this.table_loading || this.infoLoading || this.mutating || this.dialogPending || this.enteringDfu || this.syncing || this.zipBusy || this.backingUp || this.pendingUploads > 0 || this.pendingDownloads > 0 },
    studio() { return colorStudioLabels(this.language); },
    lastVerifiedUpload() {
      for (let i = this.transferHistory.length - 1; i >= 0; i--) {
        const receipt = this.transferHistory[i];
        if (receipt.kind === 'sync' && receipt.status === 'success' && receipt.postVerification?.status === 'verified') return receipt;
      }
      return null;
    },
    lastTransfer() { return this.transferHistory.at(-1) || null; },
    connectionDisconnectLocked() { return this.collectionWriting || this.migrationBusy || this.zipBusy || this.syncing || (this.safeUploads && this.pendingUploads > 0); },
    bluetoothModeGuideVisible() { return !this.connected || firmwareBoard(this.firmwareVersion) !== 'OLED'; },
    currentBluetoothMode() {
      if (this.connected || this.connecting || this.disconnecting) return 'files';
      if (this.remoteActive) return 'remote';
      if (this.streamActive) return 'stream';
      return '';
    },
    modeRemoteFileHandoff() { return this.remoteActive && this.$refs.modeRemote?.protocol === 'de'; },
    modeSwitchBlocked() {
      if (this.busy || this.connecting || this.disconnecting || this.connectionDisconnectLocked || this.streamSending ||
          this.streamExporting || this.upload_diag_visible || this.syncDialog || this.zipDialog || this.meta_diag_visible) return true;
      if (this.streamActive && !this.$refs.modeStream?.connected) return true;
      if (this.remoteActive) return !this.$refs.modeRemote?.canSwitchMode;
      return false;
    },
    zipPageCount() { return Math.max(1, Math.ceil((this.zipPlan?.entries.length || 0) / 100)); },
    zipPagedEntries() { return (this.zipPlan?.entries || []).slice((this.zipPage - 1) * 100, this.zipPage * 100); },
    syncOverview() {
      if (!this.syncPlan) return [];
      const {entries, deviceOnly, rootPath} = this.syncPlan;
      const prefix = rootPath.endsWith('/') ? rootPath : rootPath + '/';
      const remoteRows = deviceOnly.map(({path, size, history, comparison}) => ({
        status: 'deviceOnly', comparison: comparison || 'deviceOnly', targetPath: path, relativePath: path.slice(prefix.length), size, history
      }));
      return [...entries, ...remoteRows].sort((a,b) => a.relativePath.localeCompare(b.relativePath));
    },
    syncWorkingFolder() { return pendingFolderUpload(this.syncResume?.job); },
    syncNewFolderTarget() {
      return !this.syncFolderContents && firmwareBoard(this.firmwareVersion) === 'LCD' &&
        newFolderUploadRoot(this.syncPlan, this.syncSelected);
    },
    syncCounts() {
      const counts = {all:this.syncOverview.length, add:0, deviceOnly:0, change:0, same:0, blocked:0};
      for (const entry of this.syncOverview) counts[entry.comparison] = (counts[entry.comparison] || 0) + 1;
      if (this.syncPreviewPartial) delete counts.deviceOnly;
      return counts;
    },
    syncFilteredEntries() { return this.syncFilter === 'all' ? this.syncOverview : this.syncOverview.filter(entry => entry.comparison === this.syncFilter); },
    syncPageCount() { return Math.max(1, Math.ceil(this.syncFilteredEntries.length / 100)); },
    syncPagedEntries() { return this.syncFilteredEntries.slice((this.syncPage - 1) * 100, this.syncPage * 100); },
    filteredRows() {
      if (this.typeFilter === 'all' && !this.searchQuery.trim()) return this.tableData;
      return filterRows(this.tableData, this.searchQuery, this.typeFilter);
    },
    selectedRows() { return new Set(this.table_selection); },
    fileListHasNotes() { return this.sortKey === 'notes' || this.tableData.some(row => row.notes); },
    fileListColumns() {
      const columns = [{key:'name', label:'labels.name'}, {key:'size', label:'labels.size'}, {key:'type', label:'labels.type'}];
      if (this.fileListHasNotes) columns.push({key:'notes', label:'labels.remark'});
      return columns;
    },
    selectablePageRows() { return this.pagedRows.filter(row => row.type !== 'DRIVE'); },
    selectedPageCount() { return this.selectablePageRows.filter(row => this.selectedRows.has(row)).length; },
    nameCollator() { return new Intl.Collator(this.language.replace('_', '-'), { numeric: true, sensitivity: 'base' }); },
    sortedRows() {
      const direction = this.sortOrder === 'descending' ? -1 : 1;
      const compare = this.nameCollator.compare;
      const rows = [...this.filteredRows];
      const typeLabels = this.sortKey === 'type'
        ? new Map(rows.map(row => [row, this.file_type_label(row)]))
        : null;
      return rows.sort((a, b) => {
        if (a.type === 'DIR' && b.type !== 'DIR') return -1;
        if (b.type === 'DIR' && a.type !== 'DIR') return 1;
        let order;
        if (this.sortKey === 'size') order = a.type === 'DIR' ? 0 : this.sort_table_row_size(a, b);
        else if (typeLabels) order = compare(typeLabels.get(a), typeLabels.get(b));
        else order = compare(a[this.sortKey] || '', b[this.sortKey] || '');
        return direction * (order || compare(a.name, b.name));
      });
    },
    pageCount() { return Math.max(1, Math.ceil(this.filteredRows.length / this.pageSize)); },
    pagedRows() { const start = (Math.min(this.page, this.pageCount) - 1) * this.pageSize; return this.sortedRows.slice(start, start + this.pageSize); },
    transferCancelling() { return this.cancellingBackup || this.cancellingUploads || this.workflowCancelling; },
    connectionSummaryKey() { return this.disconnecting ? 'info.disconnecting' : this.connecting ? 'conn.connecting' : this.connected ? 'info.connected' : this.demoMode ? 'tools.previewOpen' : 'info.disconnected'; },
    availableBackupDrives() { return this.driveInfo.filter(drive => drive.status === 0); },
    selectedDriveInfo() { return this.connected ? this.driveInfo.find(d => d.label === this.current_dir[0] && d.status === 0) || null : null; },
    quickFreeSpace() { const info = storageUsage(this.statusDriveInfo); return info ? storageAmount(info.free, this.language) : null; },
    startupPackedSpace() {
      return this.connected ? storageUsage(this.driveInfo.find(d=>d.label==='E' && d.status===0)) : null;
    },
    statusDriveInfo() {
      if (this.current_dir) return this.selectedDriveInfo;
      return this.connected ? this.driveInfo.find(d => d.label === 'E' && d.status === 0) || null : null;
    },
    folderEntryCount() {
      return this.connected && this.current_dir && !this.table_loading && !this.listingError ? this.tableData.length : null;
    },
    transferPercent() { return Math.floor(this.transferStats?.percent ?? 0); },
    backupReadTime() {
      const timing = this.backingUp && this.transfer?.timing;
      if (!timing) return null;
      const now = Math.max(timing.updatedAt, this.readClock);
      return { ...readTimeEstimate(timing, now), jobSeconds: Math.floor((now - timing.jobStartedAt) / 1000) };
    },
    backupReadSummary() {
      const backup = this.lastBackup;
      if (!backup?.manifest?.resume || backup.sessionGeneration !== this.sessionGeneration) return null;
      const { files, bytes, resume: { reusedFiles, reusedBytes } } = backup.manifest;
      return { freshFiles: files - reusedFiles, freshBytes: bytes - reusedBytes, reusedFiles, reusedBytes };
    },
    backupCanResume() { return !!this.backupResumeInfo?.files && !this.backingUp && !this.backupResumeInfo.busy; },
    syncResumeMatches() {
      return !!(this.syncResume && this.connected && this.firmwareVersion &&
        this.firmwareVersion === this.syncResume.firmwareVersion && pixl.get_device_key?.() === this.syncResume.plan.deviceKey);
    },
    storedBackupMatches() {
      const context = this.storedHead?.context;
      const root = this.current_dir?.length > 3 ? this.current_dir.replace(/\/$/u, '') : this.current_dir;
      return !!(context && this.connected && context.deviceKey === pixl.get_device_key?.() &&
        context.firmwareVersion === this.firmwareVersion && context.rootPath === root && context.preserveLegacyNames === true);
    },
    backupResumeMatches() { return !!(this.connected && this.backupResumeInfo && this._backupCheckpoint?.matchesDevice(pixl.get_device_key?.(), this.firmwareVersion)); }
  },
  methods: {
    memory_sample_key(count) { return memorySampleEvidenceKey(count); },
    select_file_row(index, row, event) {
      const work = this.preview_file_row(index, row);
      if (event?.detail === 0 && this.previewSelection?.row === row) {
        const opener = event.currentTarget;
        this.$nextTick(() => {
          if (this.previewSelection?.row === row && document.activeElement === opener) {
            this.$refs.selectionContext?.focus({ preventScroll: true });
          }
        });
      }
      return work;
    },
    preview_file_row(index, row) {
      const demo=!this.connected&&this.demoMode&&row.demoFigure===true;
      if ((!this.connected&&!demo) || (this.busy && !this.previewBusy)) return;
      if (row.type !== 'REG') return this.handle_name_click(index,row);
      let path; try { path=demo?'demo:'+row.name:this.append_segment(this.current_dir,row.name); } catch { return; }
      if(this.previewSelection?.row===row&&this.previewSelection.path===path&&this.previewSelection.state!=='failed')return this._previewTail;
      const generation=this.sessionGeneration, serial=++this.previewSerial;
      const selection={row,path,id:null,inspection:null,state:'unknown',source:demo?'demo':'metadata'};
      this.previewSelection=selection;
      const current=()=>this.session_current(generation)&&serial===this.previewSerial&&this.previewSelection?.path===path;
      if(!TAG_LENGTHS.includes(row.sizeBytes)){selection.state='unsupported';return;}
      const id=row.metadataValid===false?null:metadataFigureId(row.amiibo);
      if(id){selection.id=id;selection.state='ready';return;}
      if(demo)return;
      selection.state='reading';selection.source='file';
      this.previewBusy=true;
      const pending=(this._previewTail||Promise.resolve()).then(async()=>{
        if(!current())return;
        try{
          const bytes=await this.read_device_file(path,{max_bytes:row.sizeBytes,exact_size:row.sizeBytes,firmware_version:this.firmwareVersion});
          if(!current())return;
          if(bytes.byteLength!==row.sizeBytes)throw new Error('File size changed');
          const inspection=inspectTagStructure(new Uint8Array(bytes));
          // Never assign an ordinary figure image to a malformed selected file.
          this.previewSelection={...selection,inspection,id:inspection.status==='structure-consistent'?inspection.id:null,
            state:inspection.status==='structure-consistent'?'ready':'invalid'};
        }catch(error){if(current())this.previewSelection={...selection,state:'failed'};}
      });
      this._previewTail=pending.catch(()=>{});
      const tail=this._previewTail;
      void tail.finally(()=>{if(generation===this.sessionGeneration&&tail===this._previewTail)this.previewBusy=false;});
      return pending;
    },
    close_preview_selection() { this.previewSelection=null;++this.previewSerial; },
    async dismiss_file_preview() {
      const selection = this.previewSelection;
      if (!selection) return;
      const origin = this.file_name_button(selection.row.name);
      this.close_preview_selection();
      const serial = this.previewSerial;
      await this.$nextTick();
      if (this.activeWorkspace !== 'files' || serial !== this.previewSerial) return;
      const target = origin?.isConnected && !origin.disabled ? origin : this.$refs.fileWorkspace;
      target?.focus({ preventScroll: true });
    },
    preview_selection_current(selection = this.previewSelection) {
      if (!this.connected || !selection || !this.current_dir || selection.row?.type !== 'REG' ||
          this.previewSelection?.row !== selection.row || this.previewSelection.path !== selection.path ||
          !this.tableData.includes(selection.row)) return false;
      // A retained picture must never redirect an action into a new folder or
      // target a newly listed file that merely reuses the previous filename.
      try { return this.append_segment(this.current_dir, selection.row.name) === selection.path; }
      catch { return false; }
    },
    async download_preview_selection() {
      const selection=this.previewSelection,generation=this.sessionGeneration,serial=this.previewSerial;
      if(!this.preview_selection_current(selection))return;
      await this._previewTail;
      if(!this.session_current(generation)||this.busy||serial!==this.previewSerial||!this.preview_selection_current(selection))return;
      return this.handle_name_click(0,selection.row);
    },
    open_preview_properties() {
      const selection=this.previewSelection;
      if(!this.busy&&this.preview_selection_current(selection))return this.on_row_btn_meta(0,selection.row);
    },
    async with_game_folder_session(writing, action) {
      if (writing && this.reject_device_write()) throw Object.assign(new Error('Recovery is read-only.'),{code:'RECOVERY_READ_ONLY'});
      const generation = this.sessionGeneration;
      this.assert_session(generation);
      if (this.busy || this.upload_diag_visible || this.syncDialog || this.zipDialog || this.meta_diag_visible || this.remoteActive)
        throw new Error('Device busy');
      const lock = writing ? 'mutating' : 'infoLoading';
      this[lock] = true;
      try {
        const build = await proto.get_lcd_build_diagnostics(this.firmwareVersion);
        this.assert_session(generation);
        if (build?.board !== 'LCD') throw Object.assign(new Error('LCD board required'), {code:'FAV_BOARD'});
        const session = this.transfer_adapters(generation);
        await action({...session, touchFile:async path => {
          session.assertSession();
          const file = this.checked(await proto.vfs_open_file(path, 'create-preserving'));
          session.assertSession();
          this.checked(await proto.vfs_close_file(file.file_id));
          session.assertSession();
        }});
      } finally {
        if (this.session_current(generation)) {
          this[lock] = false;
          if (writing && this.current_dir?.startsWith('E:/amiibo')) await this.refresh_current();
        }
      }
    },
    collection_transfer_session() {
      const generation=this.sessionGeneration;this.assert_session(generation);
      return { ...this.transfer_adapters(generation), recoveryOrigin: Object.freeze({
        sessionGeneration:generation, deviceKey:pixl.get_device_key?.() || null
      }) };
    },
    open_figure_import(checkedFile) {
      const assistant = this.$refs.figureImport;
      if (!assistant?.acceptCheckedFigure(checkedFile)) return false;
      this.collectionSelected = assistant.chosen;
      return true;
    },
    on_collection_catalogue(result, baseline) {
      this.collectionObservation=null;
      this.collectionCatalogue={...baseline,entries:result.entries,checkedDate:result.observedAt.slice(0,10),commit:result.source.commit,sourceUrl:result.source.url,sourceSha256:result.source.sha256};
    },
    on_collection_report(report) {
      this.collectionReport=this.connected ? report : null;
      // Child invalidation emits null after disconnect. Keep only the already
      // completed observation, never a late result from the former session.
      if(!this.connected)return;
      this.collectionObservation=null;
      if(this.collectionStale || this.collectionWriting || this.mutating || this.pendingUploads>0 || this.syncing || this.zipBusy || this.migrationBusy)return;
      if(report?.schema!==1 || !['full','quick'].includes(report.mode) || report.status!=='complete' || report.complete!==true || report.scanComplete!==true || report.cancelled || report.sessionChanged ||
        (report.mode==='full' && report.contentComplete!==true) || !Array.isArray(report.errors) || report.errors.length || !Array.isArray(report.limitsReached) || report.limitsReached.length ||
        report.stats?.readErrors || report.stats?.invalidEntries || !Array.isArray(report.files) || !Array.isArray(report.present) || !Array.isArray(report.missing))return;
      this.collectionObservation=Object.freeze({report,checkedAt:new Date().toISOString()});
    },
    on_collection_stale(stale) { this.collectionStale=stale; if(stale)this.collectionObservation=null; },
    async on_collection_changed(receipt) {
      this.remember_recovery(receipt);
      await this.refresh_current();
    },
    device_search_session() {
      const generation = this.sessionGeneration;
      this.assert_session(generation);
      return { assertSession: () => this.assert_session(generation),
        maxRequestPayload: proto.get_transport_diagnostics?.()?.maxRequestPayload,
        readFilesBatch: typeof proto.vfs_read_small_batch === 'function' ? async (files, {revision}) => {
          this.assert_session(generation);
          const result = await proto.vfs_read_small_batch(files, revision, this.firmwareVersion);
          this.assert_session(generation); return result;
        } : undefined,
        readRevision: async () => {
          this.assert_session(generation);
          const revision = await proto.vfs_small_create_revision(this.firmwareVersion);
          this.assert_session(generation);
          return revision;
        }, readDirectory: async path => {
        this.assert_session(generation);
        const entries = this.checked(await proto.vfs_read_folder(path));
        this.assert_session(generation);
        return entries;
      }, readFile: async (path, { maxBytes, exactBytes }) => {
        this.assert_session(generation);
        const bytes = await this.read_device_file(path, { max_bytes: maxBytes, exact_size: exactBytes, firmware_version: this.firmwareVersion });
        this.assert_session(generation); return bytes;
      } };
    },
    current_search_result(result) {
      if (!result || !this.connected || this.busy || result.generation !== this.sessionGeneration || ![0,1].includes(result.type)) return false;
      try {
        return joinDevicePath(result.parent, result.name) === result.path;
      } catch { return false; }
    },
    download_search_result(result) {
      if (!this.current_search_result(result) || result.type !== 0 || !Number.isSafeInteger(result.size) || result.size < 0) return;
      return this.download_device_file(result.path, result.name, result.size, true);
    },
    async navigate_search_result(result) {
      if (!this.current_search_result(result)) return;
      const generation = this.sessionGeneration, dir = result.type === 1 ? result.path : result.parent;
      this.reset_filters(); this.current_dir = dir;
      await this.reload_folder();
      if (!this.session_current(generation) || this.current_dir !== dir || this.listingError) return;
      if (result.type === 0) {
        const index = this.sortedRows.findIndex(row => row.name === result.name && row.type === 'REG');
        if (index < 0) return;
        this.page = Math.floor(index / this.pageSize) + 1;
        await this.$nextTick();
        if (!this.session_current(generation) || this.current_dir !== dir) return;
        const button = this.file_name_button(result.name);
        button?.focus?.(); button?.scrollIntoView?.({ block:'nearest' });
      } else this.show_workspace('files');
    },
    cancel_upload_drop() {
      this._uploadDropToken = null; this.uploadDropBusy = false;
    },
    async on_upload_drop(event) {
      if (!this.upload_diag_visible || !this.connected || !this.current_dir || this.busy) return;
      const generation = this.sessionGeneration, dir = this.current_dir, token = Symbol('upload-drop');
      this._uploadDropToken = token; this.uploadDropBusy = true;
      const current = () => this._uploadDropToken === token && this.session_current(generation) && this.upload_diag_visible && this.current_dir === dir;
      const check = () => { if (!current()) throw new Error('Stale drop selection'); };
      let selection;
      try {
        selection = await collectUploadDrop(event.dataTransfer, check);
        check();
      } catch (error) {
        if (current()) {
          const de = this.language.startsWith('de');
          const messages = de ? {
            DROP_EMPTY:'Keine lesbaren Dateien gefunden. Leere Ordner werden nicht angelegt.',
            DROP_LIMIT:'Auswahl zu groß (max. 4096 Einträge, 32 Ebenen, 2 MiB je Datei, 16 MiB gesamt).',
            DROP_MIXED_ZIP:'Bitte eine Sicherungs-ZIP separat ablegen.',
          } : {
            DROP_EMPTY:'No readable files found. Empty folders are not created.',
            DROP_LIMIT:'Selection too large (4096 entries, 32 levels, 2 MiB per file, 16 MiB total).',
            DROP_MIXED_ZIP:'Please drop one backup ZIP separately.',
          };
          this.show_transfer_error(new Error(messages[error?.code] || (de ? 'Auswahl nicht lesbar. Bitte Dateien oder „Ordner auswählen“ verwenden.' : 'Selection unreadable. Use the file or folder picker.')));
        }
        return;
      } finally {
        if (this._uploadDropToken === token) this.cancel_upload_drop();
      }
      // No device writes are allowed here. Hand over to the same reviewed
      // workflows as the folder and archive pickers after session validation.
      if (!this.session_current(generation) || this.current_dir !== dir || !this.upload_diag_visible || this.busy) return;
      if (selection.emptyDirectories) this.$message({type:'info',message:this.language.startsWith('de')?'Leere Ordner werden nicht angelegt.':'Empty folders are not created.'});
      if (selection.kind === 'zip') await this.on_upload_zip_choice({target:{files:[selection.file],value:''}});
      else this.on_upload_folder_choice({target:{files:selection.files,value:''}});
    },
    on_upload_folder_choice(event) {
      if (this.busy || !this.connected || !this.current_dir || !event.target.files?.length) { event.target.value = ''; return; }
      this.$refs.upload?.clearFiles();
      this.upload_diag_visible = false;
      this.open_sync();
      if (this.syncDialog) this.on_sync_files(event);
    },
    async on_upload_zip_choice(event) {
      if (this.busy || !this.connected || !this.current_dir || !event.target.files?.length) { event.target.value = ''; return; }
      this.$refs.upload?.clearFiles();
      this.upload_diag_visible = false;
      this.open_zip();
      if (this.zipDialog) await this.on_zip_file(event);
    },
    async read_interrupted_transfer({signal,onProgress} = {}) {
      if (!this.connected || this.connecting || this.disconnecting || this.busy || this.upload_diag_visible ||
          this.diagnosticsBusy || this.diagnosticsDialog || this.syncDialog || this.zipDialog || this.meta_diag_visible ||
          this.remoteActive || this.streamActive) throw Object.assign(new Error('File connection is busy.'),{code:'CENSUS_BUSY'});
      if (!['2.22.0-DE4.4-t11','2.22.0-DE4.4-t12','2.22.0-DE4.4-t13','2.22.0-DE4.4-t14','2.22.0-DE4.4-t15','2.22.0-DE4.4-t16','2.22.0-DE4.4-t17','2.22.0-DE4.4-t18','2.22.0-DE4.4-t19','2.22.0-DE4.4-t20','2.22.0-DE4.4-t21','2.22.0-DE4.4-t22','2.22.0-DE4.5','2.22.0-DE4.6-t1','2.22.0-DE4.6-t2','2.22.0-DE4.6-t3','2.22.0-DE4.6-t4','2.22.0-DE4.6-t5'].includes(this.firmwareVersion))
        throw Object.assign(new Error('This capture requires LCD App705, App706, App707, App708, App709, App710, App711, App712, App713, App714, App715, App716, App717, App718, App719, App720, App721 or App722.'),{code:'IDENTITY'});
      const transport=proto.get_transport_diagnostics();
      if (transport.connectionState!=='connected' || transport.activeCommand!==null || transport.queuedCommands!==0 ||
          transport.fileTransferActive!==false || transport.queuedFileTransfers!==0)
        throw Object.assign(new Error('Bluetooth operation active.'),{code:'CENSUS_BUSY'});
      const generation=this.sessionGeneration, deviceKey=pixl.get_device_key?.();
      if (!deviceKey) throw Object.assign(new Error('Current file connection is unavailable.'),{code:'SESSION_CHANGED'});
      const controller=new AbortController(), abort=()=>controller.abort();
      this._interruptedCaptureController=controller;
      this.interruptedCaptureBusy=true; // Synchronous lock, before import or any device request.
      signal?.addEventListener('abort',abort,{once:true});
      if (signal?.aborted) controller.abort();
      const assertSession=()=>{
        this.assert_session(generation);
        if (this._interruptedCaptureController!==controller || pixl.get_device_key?.()!==deviceKey)
          throw Object.assign(new Error('File connection was replaced.'),{code:'SESSION_CHANGED'});
      };
      try {
        const {collectInterruptedTransfer,createProtoReader}=await import('./lib/interrupted-transfer-capture.js');
        return await collectInterruptedTransfer({io:createProtoReader({proto,assertSession}),signal:controller.signal,onProgress,
          evidenceKind:'connected-device-readback',webObservation:{version:webVersion,buildIdentity:getWebBuildIdentity()}});
      } finally {
        signal?.removeEventListener('abort',abort);
        // A late completion must not release a newer operation's lock.
        if (this._interruptedCaptureController===controller) {
          this._interruptedCaptureController=null; this.interruptedCaptureBusy=false;
        }
      }
    },
    open_interrupted_capture_report(report) {
      if (this.diagnosticsBusy || this.interruptedCaptureBusy || report?.scope!=='read-only-interrupted-transfer-census' ||
          report.rootPath!=='E:/Q2128A0' || !['captured','incomplete'].includes(report.status)) return;
      // This separate export intentionally includes file contents. Never attach it
      // to the allowlisted general diagnostic snapshot or upload/resume state.
      this.diagnosticsContainsFiles=true;
      this.diagnosticsJson=JSON.stringify(report,null,2)+'\n';
      this.diagnosticsFilename='Allmiibo-Lesebericht-Q2128A0-'+webVersion+'.json';
      this.diagnosticsStatus='info.diagnosticReady'; this.diagnosticsDialog=true;
    },
    read_display_photo(version) { return proto.get_display_photo(version); },
    open_guided_report(report) {
      if (this.diagnosticsBusy) return;
      this.diagnosticsContainsFiles=false;
      this.diagnosticsJson = JSON.stringify(report, null, 2) + '\n';
      this.diagnosticsFilename = 'Allmiibo-' + (this.language === 'de_DE' ? 'Geraetepruefung-' : 'Device-check-') + webVersion + '.json';
      this.diagnosticsStatus = 'info.diagnosticReady'; this.diagnosticsDialog = true;
    },
    read_startup_diagnostics() { this.fullDiagnosticSnapshot = null; return proto.get_startup_diagnostics(this.firmwareVersion); },
    open_startup_report(report) {
      if (this.diagnosticsBusy || !this.connected || this.startupBusy) return;
      this.diagnosticsContainsFiles=false;
      this.diagnosticsJson = JSON.stringify(report, null, 2) + '\n';
      this.diagnosticsFilename = this.report_filename(true);
      this.diagnosticsStatus = 'info.diagnosticReady'; this.diagnosticsDialog = true;
    },
    navigate_breadcrumb(path) {
      if (!this.connected || this.busy || path === this.current_dir || !this.breadcrumbs.some(crumb => crumb.path === path)) return;
      this.reset_filters(); this.current_dir = path;
      return this.refresh_current();
    },
    set_page_size(value) {
      if (this.busy) return;
      const size = checkedPageSize(value);
      if (size === this.pageSize) return;
      this.pageSize = size;
      this.page = 1;
    },
    plan_reason(code) { const known = ['PARENT_BLOCKED','NAME_COLLISION','TYPE_CONFLICT','EXISTING_SIZE_LIMIT','READONLY','INVALID_METADATA','UPLOAD_SIZE_LIMIT','INTERNAL_TRANSACTION_JOURNAL','TRANSACTION_PENDING']; const reason = code === 'DIRECTORY_CONFLICT' ? 'TYPE_CONFLICT' : code; return this.$t('workflow.' + (known.includes(reason) ? reason : 'blockedOther')); },
    select_plan(kind, additionsOnly) {
      if (this.busy) return;
      const plan = kind === 'zip' ? this.zipPlan : kind === 'sync' ? this.syncPlan : null;
      if (!plan) return;
      this[kind + 'Selected'] = additionsOnly ? plan.entries.filter(e => e.status === 'add' && !e.history).map(e => e.targetPath) : [];
    },
    show_figure_import() {
      this.show_workspace('catalogue');
      if (this.activeWorkspace !== 'catalogue') return;
      this.figureImportFocusPending = true;
      this.$nextTick(this.focus_pending_figure_import);
    },
    focus_pending_figure_import() {
      if (!this.figureImportFocusPending) return;
      const panel = this.$refs.catalogueWorkspace;
      if (this.activeWorkspace !== 'catalogue' || document.activeElement !== panel) {
        this.figureImportFocusPending = false;
        return;
      }
      const target = panel.querySelector('[aria-labelledby="figure-import-title"]');
      if (!target) return;
      this.figureImportFocusPending = false;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'start' });
    },
    show_workspace(name) {
      if (this.activeWorkspace === 'stream' && name !== 'stream' && (this.streamSending || this.streamExporting)) {
        this.$message({ type:'warning', message:this.$t('transfer.busy') }); return;
      }
      const refs = { files: 'fileWorkspace', transfer: 'transferWorkspace', extras: 'extrasWorkspace', backup: 'backupWorkspace', update: 'updateWorkspace', remote: 'remoteWorkspace', stream: 'streamWorkspace', device: 'devicePanel', catalogue: 'catalogueWorkspace' };
      const panel = Object.hasOwn(refs, name) ? this.$refs[refs[name]] : null;
      if (!panel || (this.migrationBusy && name !== 'backup')) return;
      this.figureImportFocusPending = false;
      this.visitedWorkspaces.add(name);
      this.activeWorkspace = name;
      if (name === 'catalogue') this.catalogueOpen = true;
      const isSection = ['files','catalogue','transfer','extras'].includes(name);
      if (!isSection) panel.open = true;
      panel.scrollIntoView?.({ block: 'start', behavior: 'auto' });
      (isSection ? panel : panel.querySelector?.('summary'))?.focus?.({ preventScroll: true });
      this.$nextTick(() => {
        if (this.activeWorkspace !== name) return;
        panel.scrollIntoView?.({ block:'start', behavior:'auto' });
        (isSection ? panel : panel.querySelector?.('summary'))?.focus?.({ preventScroll:true });
      });
    },
    on_migration_busy(value) {
      this.migrationBusy = !!value;
      if (this.migrationBusy) this.activeWorkspace = 'backup';
      if (this.migrationBusy && this.$refs.backupWorkspace) this.$refs.backupWorkspace.open = true;
    },
    keep_migration_visible() {
      if (this.migrationBusy && this.$refs.backupWorkspace) this.$refs.backupWorkspace.open = true;
    },
    open_versions_downloads() {
      this.show_workspace('extras');
      if (this.activeWorkspace === 'extras') this.$nextTick(() => this.$refs.downloadsEntry?.focus());
    },
    show_device_panel() { return this.show_workspace('device'); },
    show_transfer_demo() { this.show_workspace('files'); if(!this.connected && !this.connecting && !this.demoMode)this.toggle_preview(); },
    async open_transfer_selection(choice) {
      if(this.busy || this.syncResume || this.syncDialog || !matchesSavedSelection(choice?.summary?.context,this.transferJobBinding))return;
      this.open_sync(); await this.$nextTick();
      if(this.syncDialog && matchesSavedSelection(choice.summary.context,this.syncDraftBinding))await this.load_sync_job(choice);
    },
    async verify_transfer_job(intent,signal,progress) {
      const generation=this.sessionGeneration, binding=this.transferJobIdentity, original=this.transferJobBinding;
      const assertCurrent=()=>{this.assert_session(generation);if(!matchesSavedSelection(original,this.transferJobBinding))throw Error('JOB_BINDING');};
      assertCurrent();
      if(!matchesSavedSelection(binding,original))throw Error('JOB_BINDING');
      const session=this.folder_upload_adapters(generation);
      return verifyJob(intent,{binding,assertCurrent,signal,progress,readRevision:session.readCreateRevision,
        readBytes:(path,size)=>session.readFile(path,{exactBytes:size,maxBytes:size}),readRaw:session.readRawMetadata});
    },
    runtime_vfs_detail(code) { return this.$t('info.' + runtimeVfsDetailKey(code)); },
    formatReadDuration(seconds) { return formatReadDuration(seconds); },
    refresh_local_metrics() {
      if (this.fullDiagnosticBusy || this.collectionBusy || this.backingUp) this.readClock = performance.now();
      this.transportInfo = proto.get_transport_diagnostics?.() || null;
      if (this.transfer && this._transferMeter) this.transferStats = this._transferMeter.snapshot();
    },
    set_transfer(value) {
      const previous = this.transfer;
      this.transfer = value;
      this._transferMeter ||= createTransferMeter();
      this.transferStats = value ? this._transferMeter.update(value) : null;
      if (!value) this._transferMeter.reset();
      // The half-second timer refreshes adapter statistics during a transfer.
      // Keep every confirmed byte for the progress display and interruption receipt.
      if (!value || !previous || value.phase !== previous.phase || value.path !== previous.path ||
          value.complete || value.done === value.total) this.refresh_local_metrics();
    },
    remember_transfer(kind, status, bytes = 0, verified = false, measurement = null, failure = null) {
      const normalized = status === 'success' ? (kind === 'backup' ? normalizeTransferObservation(measurement) : kind === 'sync' ? normalizeSyncTransferObservation(measurement) : null) : null;
      this.transferHistory.push({ kind, status, bytes, verified, ...(normalized ? {measurement:normalized} : {}), ...(status !== 'success' && failure ? {failure} : {}) });
      this.transferHistory = this.transferHistory.slice(-20);
      return this.transferHistory.at(-1);
    },
    remember_interruption() {
      if (this.backingUp && this._backupCompletedGeneration === this.sessionGeneration) return;
      if (this.syncing && this._syncCompletedGeneration === this.sessionGeneration) return;
      const kind = (this.zipBusy || this.syncing) ? 'sync' : this.backingUp ? 'backup' : this.pendingDownloads ? 'download' : this.pendingUploads ? 'upload' : null;
      const intent = this._disconnectIntent?.generation === this.sessionGeneration ? this._disconnectIntent.reason : null;
      if (!kind || intent === 'dfu') return;
      const receipt=this.remember_transfer(kind, intent === 'cancelled' || this.cancellingBackup ? 'cancelled' : 'interrupted', this.transfer?.done || 0);
      const phaseContext=this._activeUploadPhaseContext;
      if(kind==='sync' && phaseContext && phaseContext.request===this._activeFolderUpload)phaseContext.receipt=receipt;
    },
    clear_dfu_attempt(attempt = this._dfuAttempt) {
      if (!attempt || this._dfuAttempt !== attempt) return;
      clearTimeout(attempt.timer);
      this._dfuAttempt = null; this.enteringDfu = false;
    },
    clear_migration_restart(attempt = this._migrationRestartAttempt) {
      if (!attempt || this._migrationRestartAttempt !== attempt) return;
      clearTimeout(attempt.timer); this._migrationRestartAttempt = null;
      if (this._disconnectIntent === attempt) this._disconnectIntent = null;
    },
    async request_migration_restart(generation) {
      this.assert_session(generation); this.clear_migration_restart();
      const attempt = { generation, reason: 'migration-restart', timer: null };
      this._migrationRestartAttempt = attempt; this._disconnectIntent = attempt;
      attempt.timer = setTimeout(() => this.clear_migration_restart(attempt), 15000);
      try { return this.checked(await proto.vfs_import_state('E', 2)); }
      catch (error) { this.clear_migration_restart(attempt); throw error; }
    },
    remember_recovery(value) {
      const receipt = value?.recovery;
      const files = receipt?.recoveryFiles || value?.recoveryFiles || [];
      if (!files.length && receipt?.committed !== null && receipt?.restored !== true) return;
      // Recovery locations are shown only here in this browser's memory. They
      // are deliberately excluded from the allowlisted diagnostic export.
      const note = { ...(value?.recoveryOrigin ? { sourceSession: { sessionGeneration:value.recoveryOrigin.sessionGeneration, deviceKey:value.recoveryOrigin.deviceKey } } : {}),
        phase: receipt?.phase || 'complete', failurePhase:receipt?.failurePhase || null,
        targetPath:receipt?.targetPath || value?.path || null, committed: receipt ? receipt.committed : true,
        restored: receipt?.restored === true, files: files.map(file => ({path:file.path, role:file.role, state:file.state})) };
      this.recoveryNotes.push(JSON.stringify(note, null, 2));
      this.recoveryNotes = this.recoveryNotes.slice(-20);
    },
    migration_session() {
      const generation=this.sessionGeneration,deviceKey=pixl.get_device_key?.();this.assert_session(generation);
      if(!deviceKey)throw new Error(this.$t('info.syncIdentity'));
      return {...this.transfer_adapters(generation),deviceKey,firmwareVersion:this.firmwareVersion,exporterVersion:webVersion,
        readTransportStats:proto.get_transport_diagnostics,
        readStorageRevision:async()=>{this.assert_session(generation);const value=await proto.vfs_small_create_revision(this.firmwareVersion);this.assert_session(generation);return value;},
        readFilesBatch:typeof proto.vfs_read_small_batch === 'function' ? async(files,{revision})=>{this.assert_session(generation);const value=await proto.vfs_read_small_batch(files,revision,this.firmwareVersion);this.assert_session(generation);return value;} : undefined,
        readStorageInfo:async()=>{this.assert_session(generation);const response=await proto.vfs_storage_info_extended('E');this.assert_session(generation);if(response?.status===255)throw Object.assign(new Error('Raw128 storage capabilities were not confirmed.'),{code:'MIGRATION_PREPARATION_REQUIRED'});return this.checked(response);},
        readStorageLayout:async()=>{this.assert_session(generation);const value=this.checked(await proto.vfs_storage_layout('E'));this.assert_session(generation);return value;},
        readApplicationIdentity:async()=>{this.assert_session(generation);const version=this.checked(await proto.get_version());this.assert_session(generation);const boot=normalizeBootDiagnostics(await proto.get_boot_diagnostics());this.assert_session(generation);if(!boot || (requiresBoundStorageIdentity(version.ver) && !await proto.trusted_storage_session(version.ver)))throw Object.assign(new Error('Current application identity is unavailable.'),{code:'MIGRATION_IDENTITY'});return {...boot,firmwareVersion:version.ver};},
        readImportState:async()=>{this.assert_session(generation);const state=this.checked(await proto.vfs_import_state('E',0));this.assert_session(generation);return state;},
        bindImport:async hash=>{this.assert_session(generation);const state=this.checked(await proto.vfs_import_state('E',3,hash));this.assert_session(generation);return state;},
        finishImport:async()=>{this.assert_session(generation);const state=this.checked(await proto.vfs_import_state('E',1));this.assert_session(generation);return state;},
        restartDevice:()=>this.request_migration_restart(generation),
        formatStorage:async()=>{this.assert_session(generation);this.checked(await proto.vfs_drive_format('E'));this.assert_session(generation);},
        readRawMetadata:async path=>{this.assert_session(generation);const bytes=this.checked(await proto.vfs_read_raw_meta(path));this.assert_session(generation);return bytes;},
        updateRawMetadata:async(path,bytes)=>{this.assert_session(generation);this.checked(await proto.vfs_write_raw_meta(path,bytes));this.assert_session(generation);}}
    },
    confirm_migration_restore({files,root}) {
      const text=this.language==='de_DE'?`Alle Nutzdaten aus der geprüften Sicherung nach ${root} wiederherstellen (${files} Dateien einschließlich separat ausgeschlossener Journaldateien)? Vorhandene gleichnamige Dateien können ersetzt werden. Es wird nicht formatiert.`:`Restore all user entries from the verified backup to ${root} (${files} files including separately excluded journals)? Existing matching paths may be replaced. No formatting is performed.`;
      return this.ask_dialog(()=>this.$confirm(text,this.language==='de_DE'?'Vollständige Wiederherstellung':'Full restoration',this.confirm_options()));
    },
    confirm_migration_format({archiveSha256,recoveryAttempt=false}) {
      const text=this.language==='de_DE'?`Laufwerk E: auf diesem geprüften Gerät jetzt ausdrücklich löschen und als Packed LittleFS initialisieren? Die Quelldaten wurden mit der gespeicherten ZIP verglichen. Archiv-SHA256: ${archiveSha256}. Anschließend dieselbe ZIP wiederherstellen. Dies ist kein Firmware-Flash.`:`Explicitly erase E: on this checked device and initialize Packed LittleFS? Source data was compared to the saved ZIP. Archive SHA256: ${archiveSha256}. Restore that same ZIP afterwards. This does not flash firmware.`;
      const recovery=this.language==='de_DE'?`Der Ausgang eines früheren Formatversuchs ist in diesem Browser nicht abschließend bestätigt; der Speicher ist jetzt nicht eingebunden. Ein Abschluss auf einem anderen PC oder Handy und später geänderte Daten sind damit nicht ausgeschlossen. E: ausdrücklich erneut löschen und mit genau dieser ZIP initialisieren? Dies ist kein neuer Quellvergleich. SHA256: ${archiveSha256}.`:`This browser has no final confirmation of an earlier format attempt, and storage is now unmounted. Completion on another computer or phone and later data changes cannot be ruled out. Explicitly erase E: again and initialize it for this exact ZIP? This is not a new source comparison. SHA256: ${archiveSha256}.`;
      return this.ask_dialog(()=>this.$confirm(recoveryAttempt?recovery:text,this.language==='de_DE'?'E: ausdrücklich formatieren':'Explicitly format E:',this.confirm_options()));
    },
    confirm_migration_initialize({archiveSha256}) {
      const text=this.language==='de_DE'?`Den bereits leeren, ausstehenden Import fest an diese geprüfte ZIP binden? SHA256: ${archiveSha256}. Es wird nicht erneut formatiert. Diese Wiederaufnahme ersetzt keinen früheren Quellvergleich.`:`Bind this already empty pending import to the checked ZIP? SHA256: ${archiveSha256}. No additional format is performed. Recovery initialization does not replace an earlier source comparison.`;
      return this.ask_dialog(()=>this.$confirm(text,this.language==='de_DE'?'Wiederherstellung initialisieren':'Initialize recovery',this.confirm_options()));
    },
    confirm_migration_restart() {
      return this.ask_dialog(()=>this.$confirm(this.language==='de_DE'?'Die vollständig geprüfte Wiederherstellung ist abgeschlossen. Allmiibo jetzt neu starten?':'The fully verified restoration is complete. Restart Allmiibo now?',this.language==='de_DE'?'Gerät neu starten':'Restart device',this.confirm_options()));
    },
    transfer_adapters(generation) {
      return {
        assertSession: () => this.assert_session(generation),
        readDirectory: async path => { this.assert_session(generation); const data = this.checked(await proto.vfs_read_folder(path)); this.assert_session(generation); return data; },
        readFile: async (path, options = {}) => { this.assert_session(generation); const data = await this.read_device_file(path, {max_bytes:options.maxBytes, exact_size:options.exactBytes, firmware_version:this.firmwareVersion, progress_cb:options.onProgress}); this.assert_session(generation); return data; },
        readFileDigest: async (path, size) => {
          this.assert_session(generation);
          const digest = await proto.vfs_backup_digest(path, size, this.firmwareVersion);
          this.assert_session(generation); return digest;
        },
        writeFile: (path, bytes, options = {}) => new Promise((resolve, reject) => {
          try { this.assert_session(generation); proto.vfs_helper_write_file(path, new Blob([bytes]), options.onProgress || (() => {}), () => { try { this.assert_session(generation); resolve(); } catch(error) { reject(error); } }, reject, {rawMeta128:options.rawMeta128, beforeWrite:options.beforeWrite}); }
          catch(error) { reject(error); }
        }),
        rename: async (from, to) => { this.assert_session(generation); this.checked(await proto.vfs_rename(from,to)); this.assert_session(generation); },
        remove: async path => { this.assert_session(generation); this.checked(await proto.vfs_remove(path)); this.assert_session(generation); },
        updateMetadata: async (path, meta) => { this.assert_session(generation); this.checked(await proto.vfs_update_meta(path,meta)); this.assert_session(generation); },
        createDirectory: async path => { this.assert_session(generation); this.checked(await proto.vfs_create_folder(path)); this.assert_session(generation); },
        getFreeBytes: async path => { const drives=await this.read_drive_info(generation, 'transferPreflight'); const drive=drives.find(item=>item.label===path[0]); if(!drive || drive.status!==0) throw new Error(this.$t('info.driveUnavailable')); return drive.freeBytes; }
      };
    },
    show_safe_progress(progress, path, total, onProgress) {
      const done = Number.isSafeInteger(progress?.done) && progress.done >= 0 ? progress.done : 0;
      const boundedTotal = Number.isSafeInteger(progress?.total) && progress.total >= 0 ? progress.total : total;
      this.set_transfer({phase:progress?.phase || 'uploading', path:progress?.path || path, done, total:boundedTotal, complete:progress?.phase === 'complete'});
      if (progress?.phase === 'uploading') onProgress?.({percent:boundedTotal ? Math.min(99,done / boundedTotal * 100) : 0});
    },
    show_sync_progress(progress) {
      if (['listing','compared','syncing'].includes(progress?.phase)) {
        this.set_transfer(null);
        this.syncStatus = this.$t('info.syncProgress', {done:progress.filesDone || 0,total:progress.filesTotal || 0});
      } else this.show_safe_progress(progress,this.syncRoot,0);
    },
    async open_saved_backup({file,schema}) {
      if (!this.connected || this.busy || this.upload_diag_visible || this.zipDialog || this.syncDialog) return;
      if (schema === 2) {
        const assistant = this.$refs?.migrationAssistant;
        if (typeof assistant?.loadLibraryArchive !== 'function') {
          this.$message({type:'info', message:this.language.startsWith('de')
            ? 'Der Wiederherstellungsassistent wird noch geladen. Bitte versuche es gleich noch einmal.'
            : 'The restore assistant is still loading. Please try again in a moment.'});
          return;
        }
        await assistant.loadLibraryArchive(file);
      } else if (schema === 1) {
        this.open_zip();
        if (this.zipDialog) await this.on_zip_file({target:{files:[file],value:''}});
      }
    },
    open_zip() {
      if (this.btn_disabled() || this.upload_diag_visible) return;
      this.invalidate_zip(); this.zipRoot = this.current_dir; this.zipDialog = true;
    },
    invalidate_zip() {
      this.workflowCancelling = false; this._zipController?.abort(); this._zipController = null; this._zipArchive = null;
      this._zipGeneration = null; this._zipDeviceKey = null;
      this.zipDialog = false; this.zipBusy = false; this.zipPlan = null; this.zipSelected = [];
      this.zipFilename = ''; this.zipStatus = ''; this.zipPage = 1; this.zipPathAdvice = null;
    },
    close_zip(done) { if (!this.zipBusy) { this.invalidate_zip(); done?.(); } },
    show_zip_progress(progress) {
      if (progress.unit === 'files' || progress.unit === 'entries') {
        this.set_transfer(null);
        this.zipStatus = this.$t('workflow.' + progress.phase, {done:progress.done || 0,total:progress.total || 0});
      } else this.show_safe_progress(progress,this.zipRoot,0);
    },
    async on_zip_file(event) {
      if (!this.connected || this.busy || !this.zipDialog) return;
      const file = event.target.files?.[0]; event.target.value = '';
      if (!file) return;
      const generation=this.sessionGeneration, controller=new AbortController();
      this.workflowCancelling=false; this._zipController=controller; this.zipBusy=true; this.zipPlan=null; this.zipSelected=[]; this._zipArchive=null; this.zipFilename=''; this.zipPathAdvice=null;
      this.zipStatus=this.$t('workflow.validating');
      try {
        const archive=await loadBackupZip(file,{signal:controller.signal,
          onProgress:progress=>{if(this.session_current(generation))this.show_zip_progress(progress);}});
        this.assert_session(generation);
        if (controller.signal.aborted) return;
        this.zipPathAdvice=backupPathSpace(this.zipRoot,archive.entries);
        this._zipArchive=archive; this.zipFilename=file.name; this.zipStatus=this.$t('workflow.validated',{files:archive.fileCount,bytes:this.format_size(archive.byteCount)});
      } catch(error) { if(this.session_current(generation)) {this.zipStatus=this.$t(controller.signal.aborted?'info.syncCancelled':'workflow.invalidZip');if(!controller.signal.aborted)this.show_transfer_error(error);} }
      finally { if(this._zipController===controller)this._zipController=null;if(generation===this.sessionGeneration){this.workflowCancelling=false;this.zipBusy=false;this.workflowCancelling=false;} }
    },
    async preview_zip() {
      if (!this.connected || this.busy || !this._zipArchive || !this.zipDialog) return;
      const generation=this.sessionGeneration, deviceKey=pixl.get_device_key?.();
      if (!deviceKey) {this.show_transfer_error(new Error(this.$t('info.syncIdentity')));return;}
      const controller=new AbortController();this.workflowCancelling=false; this._zipController=controller;this.zipBusy=true;this.zipPlan=null;this.zipSelected=[];
      try {
        const plan=await previewZipImport({archive:this._zipArchive,rootPath:this.zipRoot,deviceKey,...this.transfer_adapters(generation),signal:controller.signal,
          onProgress:progress=>{if(this.session_current(generation))this.show_zip_progress(progress);}});
        this.assert_session(generation);if(controller.signal.aborted)return;
        this.zipPlan=plan;this._zipGeneration=generation;this._zipDeviceKey=deviceKey;this.zipPage=1;
        this.zipSelected=plan.entries.filter(entry=>entry.status==='add').map(entry=>entry.targetPath);
        this.zipStatus=this.$t('info.syncPlanReady');
      } catch(error) {if(this.session_current(generation)){this.zipStatus=this.$t(controller.signal.aborted?'info.syncCancelled':'info.syncFailed');if(!controller.signal.aborted)this.show_transfer_error(error);}}
      finally {if(this._zipController===controller)this._zipController=null;if(generation===this.sessionGeneration){this.workflowCancelling=false;this.zipBusy=false;this.set_transfer(null);}}
    },
    async run_zip() {
      if (this.reject_device_write()) return;
      if (!this.connected || this.busy || !this.zipPlan || !this.zipSelected.length) return;
      const generation=this.sessionGeneration, deviceKey=pixl.get_device_key?.(), plan=this.zipPlan, selectedPaths=this.zipSelected.slice();
      if(generation!==this._zipGeneration || !deviceKey || deviceKey!==this._zipDeviceKey){this.invalidate_zip();this.show_transfer_error(new Error(this.$t('info.syncIdentity')));return;}
      const changes=plan.entries.filter(entry=>selectedPaths.includes(entry.targetPath)&&entry.status==='change').length;
      try {await this.ask_dialog(()=>this.$confirm(this.$t('workflow.confirm',{count:selectedPaths.length,changes,root:plan.rootPath}),this.$t('workflow.zipTitle'),this.confirm_options()));}
      catch(error){this.show_transfer_error(error);return;}
      if(!this.session_current(generation)||plan!==this.zipPlan)return;
      const controller=new AbortController();this.workflowCancelling=false; this._zipController=controller;this.zipBusy=true;this.zipStatus=this.$t('workflow.importing');
      try {
        const result=await executeZipImport({plan,deviceKey,selectedPaths,...this.transfer_adapters(generation),signal:controller.signal,
          onProgress:progress=>{if(this.session_current(generation))this.show_zip_progress(progress);}});
        this.assert_session(generation);this.remember_recovery(result);
        this.zipStatus=this.$t('workflow.done',{count:result.completed});
        this.remember_transfer('sync','success',plan.entries.filter(e=>selectedPaths.includes(e.targetPath)).reduce((sum,e)=>sum+(e.size||0),0),true);
        return result;
      } catch(error) {
        this.remember_recovery(error);if(error.importProgress)this.remember_recovery(error.importProgress);
        if(error.importProgress?.attemptedFolders?.length) {
          this.recoveryNotes.push(JSON.stringify({folderAttempts:error.importProgress.attemptedFolders},null,2));
          this.recoveryNotes=this.recoveryNotes.slice(-20);
        }
        if(this.session_current(generation)){
          this.zipStatus=this.$t('workflow.partial',{count:error.importProgress?.completedPaths?.length||0});
          this.remember_transfer('sync',controller.signal.aborted?'cancelled':'failed',0);
          if(!controller.signal.aborted)this.show_transfer_error(error);
        }
      } finally {
        if(this._zipController===controller)this._zipController=null;
        if(generation===this.sessionGeneration){this.workflowCancelling=false;this.zipBusy=false;this.zipPlan=null;this.zipSelected=[];this.set_transfer(null);await this.refresh_current();}
      }
    },
    open_collection_sync(selection) {
      if (!this.connected || this.busy || this.upload_diag_visible || this.remoteActive || this.syncDialog || this.zipDialog || this.meta_diag_visible ||
          !Array.isArray(selection?.files) || !selection.files.length) return;
      this.open_sync();
      if (this.syncDialog) this.on_sync_files({ target: { files: selection.files, value: '' } }, selection.folderContents === true);
    },
    open_sync() {
      if (this.btn_disabled() || this.upload_diag_visible) return;
      this.invalidate_sync(); this.syncRoot = this.current_dir; this.syncDialog = true;
    },
    invalidate_sync() {
      this._syncCompletedGeneration=null;
      this.workflowCancelling = false; this._syncController?.abort(); this._syncController = null;
      this._syncDraftController?.abort();
      this.clear_sync_names();
      this._syncGeneration = null; this._syncDeviceKey = null;
      this._syncHistoryFile = null; this._syncHistory = null; this.syncHistoryName = ''; this.syncHistoryReady = null;
      this.syncDialog = false; this.syncing = false; this.syncFileCount = 0; this.syncDraftStatus = ''; this.syncJobName = '';
      this.syncFolderName = ''; this.syncFolderContents = false;
      this.syncPlan = null; this.syncPreviewPartial = false; this.syncSelected = []; this.syncStatus = ''; this.syncPage=1;
    },
    clear_sync_names() {
      this._syncSelectionAt=null; this._syncPlanMeasurement=null; this.syncComparison=null;
      this._syncFiles = []; this._syncInputs = []; this._syncNameNodes = []; this._syncNameEdits = {};
      this.syncNames = null; this.syncNameSerial++; this.syncFileCount = 0;
    },
    apply_sync_names() {
      if (!Number.isFinite(this._syncSelectionAt)) this._syncSelectionAt=performance.now();
      this._syncPlanMeasurement=null; this.syncComparison=null;
      const review = reviewUploadNames(this.syncRoot, this._syncNameNodes, this._syncNameEdits, this._syncInputs);
      this.syncNames = Object.freeze(review);
      this._syncFiles = review.files; this.syncFileCount = review.included;
      this.syncPlan = null; this.syncPreviewPartial = false; this.syncSelected = []; this.syncStatus = ''; this.syncPage = 1;
      this._syncHistory = null; this.syncHistoryReady = null;
    },
    sync_draft_context() {
      return {deviceKey:pixl.get_device_key?.(),firmwareVersion:this.firmwareVersion,rootPath:this.syncRoot};
    },
    sync_draft_guard() {
      const generation=this.sessionGeneration, serial=this.syncNameSerial, context=this.sync_draft_context();
      return {context, check:()=>{
        if (!this.syncDialog || !this.session_current(generation) || serial!==this.syncNameSerial ||
            this.syncRoot!==context.rootPath || this.firmwareVersion!==context.firmwareVersion ||
            pixl.get_device_key?.()!==context.deviceKey) throw Object.assign(Error('Upload selection or connection changed.'),{code:'UPLOAD_DRAFT_CANCELLED'});
      }};
    },
    cancel_sync_draft() { this._syncDraftController?.abort(); },
    async save_sync_job() {
      if (!this.connected || !this.syncDialog || this.busy || !this.syncFileCount || this.syncNames?.problems || this.syncHistoryName || this.syncResume) return;
      const {context,check}=this.sync_draft_guard(), files=Array.from(this._syncFiles);
      const label=(this.syncJobName.trim() || this.syncFolderName || (this.language.startsWith('de') ? 'Uploadauftrag' : 'Upload job')).slice(0,80);
      const controller=new AbortController();this._syncDraftController=controller;
      this.syncDraftBusy=true;this.syncDraftStatus=this.language.startsWith('de')?'Auftrag wird lokal geprüft und gespeichert …':'Checking and saving the job locally …';
      try {
        const guard=()=>{if(controller.signal.aborted || this.syncResume)throw Object.assign(Error('Upload cancelled or another checkpoint is pending.'),{code:'UPLOAD_DRAFT_CANCELLED'});check();};
        const persistent=await requestUploadDraftPersistence();guard();
        const draft=await makeUploadDraft(context,files,guard);guard();
        await createUploadJobStore().save(draft,{name:label,signal:controller.signal,check:guard,webIdentity:this.currentTransferWebIdentity});guard();
        this.syncJobRefresh++;this.syncJobName='';
        this.syncDraftStatus=this.language.startsWith('de')
          ? `Auftrag „${label}“ gespeichert. Beim Laden erneut vergleichen.${persistent?'':' Der Browser kann lokalen Speicher freigeben.'}`
          : `Job “${label}” saved. Compare again when loading it.${persistent?'':' The browser may reclaim local storage.'}`;
      } catch(error) {if(this.syncDialog)this.syncDraftStatus=uploadJobErrorText(error,this.language);}
      finally {if(this._syncDraftController===controller)this._syncDraftController=null;this.syncDraftBusy=false;}
    },
    async load_sync_job({identity} = {}) {
      if (!this.connected || !this.syncDialog || this.busy || this.syncResume || !identity) return;
      const {context,check}=this.sync_draft_guard();
      if (this.syncFileCount) {
        try {await this.ask_dialog(()=>this.$confirm(this.language.startsWith('de')?'Aktuelle Auswahl durch den gespeicherten Auftrag ersetzen?':'Replace the current selection with the saved job?',this.$t('info.syncOpen'),this.confirm_options()));check();}
        catch {return;}
      }
      if(this.busy || this.syncResume)return;
      const controller=new AbortController();this._syncDraftController=controller;
      this.syncDraftBusy=true;this.syncDraftStatus='';
      try {
        const guard=()=>{if(controller.signal.aborted || this.syncResume)throw Object.assign(Error('Upload cancelled or another checkpoint is pending.'),{code:'UPLOAD_DRAFT_CANCELLED'});check();};
        const draft=await createUploadJobStore().read(identity,{context,signal:controller.signal,check:guard});guard();
        const inputs=await restoreUploadDraft(draft,context,guard);guard();
        const nodes=uploadNameTree(inputs);
        this._syncHistoryFile=null;this.syncHistoryName='';this.syncFolderName='';this.syncFolderContents=false;
        this.clear_sync_names();this._syncInputs=inputs;this._syncNameNodes=nodes;this.apply_sync_names();
        this.syncDraftStatus=this.language.startsWith('de')?'Auftrag geladen. Jetzt mit dem Gerät vergleichen und die gewünschten Änderungen auswählen.':'Job loaded. Compare with the device now and select the desired changes.';
      } catch(error) {if(this.syncDialog)this.syncDraftStatus=uploadJobErrorText(error,this.language);}
      finally {if(this._syncDraftController===controller)this._syncDraftController=null;this.syncDraftBusy=false;}
    },
    async save_sync_draft() {
      if (!this.connected || !this.syncDialog || this.busy || !this.syncFileCount || this.syncNames?.problems || this.syncHistoryName || this.syncResume) return;
      const {context,check}=this.sync_draft_guard(), files=Array.from(this._syncFiles);
      const controller=new AbortController();this._syncDraftController=controller;
      this.syncDraftBusy=true; this.syncDraftStatus=this.language==='de_DE'?'Dateien werden lokal geprüft und gespeichert …':'Checking and saving files locally …';
      try {
        const guard=()=>{if(controller.signal.aborted)throw Object.assign(Error('Cancelled'),{code:'UPLOAD_DRAFT_CANCELLED'});check();};
        const persistent=await requestUploadDraftPersistence();guard();
        const draft=await makeUploadDraft(context,files,guard);guard();await saveUploadDraft(draft,{check:guard,signal:controller.signal});guard();
        this.syncDraftStatus=this.language==='de_DE'
          ? `Auswahl lokal gespeichert. Nach Neustart neu vergleichen.${persistent?'':' Der Browser kann lokalen Speicher freigeben.'}`
          : `Selection saved locally. Compare again after restart.${persistent?'':' The browser may reclaim local storage.'}`;
      } catch(error) {if(this.syncDialog)this.syncDraftStatus=uploadDraftErrorText(error,this.language);}
      finally {if(this._syncDraftController===controller)this._syncDraftController=null;this.syncDraftBusy=false;}
    },
    async load_sync_draft() {
      if (!this.connected || !this.syncDialog || this.busy || this.syncResume) return;
      const {context,check}=this.sync_draft_guard();
      if (this.syncFileCount) {
        try {await this.ask_dialog(()=>this.$confirm(this.language==='de_DE'?'Aktuelle Auswahl ersetzen?':'Replace current selection?',this.$t('info.syncOpen'),this.confirm_options()));check();}
        catch {return;}
      }
      if(this.busy)return;
      const controller=new AbortController();this._syncDraftController=controller;
      this.syncDraftBusy=true;this.syncDraftStatus='';
      try {
        const guard=()=>{if(controller.signal.aborted)throw Object.assign(Error('Cancelled'),{code:'UPLOAD_DRAFT_CANCELLED'});check();};
        const draft=await readUploadDraft({check:guard,signal:controller.signal});guard();
        if (!draft) {this.syncDraftStatus=this.language==='de_DE'?'Kein lokaler Entwurf.':'No local draft.';return;}
        const inputs=await restoreUploadDraft(draft,context,guard);guard();
        const nodes=uploadNameTree(inputs);
        this._syncHistoryFile=null;this.syncHistoryName='';this.syncFolderName='';this.syncFolderContents=false;
        this.clear_sync_names();this._syncInputs=inputs;this._syncNameNodes=nodes;this.apply_sync_names();
        this.syncDraftStatus=this.language==='de_DE'?'Auswahl geladen. Jetzt erneut vergleichen; keine Datei wurde geschrieben.':'Selection loaded. Compare again; no file has been written.';
      }catch(error){if(this.syncDialog)this.syncDraftStatus=uploadDraftErrorText(error,this.language);}
      finally{if(this._syncDraftController===controller)this._syncDraftController=null;this.syncDraftBusy=false;}
    },
    async delete_sync_draft() {
      if (!this.syncDialog || this.busy) return;
      const {check}=this.sync_draft_guard();this.syncDraftBusy=true;this.syncDraftStatus='';
      const controller=new AbortController();this._syncDraftController=controller;
      try {
        const options={check,signal:controller.signal};
        const expected=await readUploadDraftIdentity(options);check();
        if(!expected){this.syncDraftStatus=this.language==='de_DE'?'Kein lokaler Entwurf.':'No local draft.';return;}
        await this.ask_dialog(()=>this.$confirm(this.language==='de_DE'?'Nur den lokalen Uploadentwurf löschen? Gerätedateien bleiben unverändert.':'Delete only the local upload draft? Device files stay unchanged.',this.$t('info.syncOpen'),this.confirm_options()));check();
        const result=await deleteUploadDraft(expected,options);
        this.syncDraftStatus=this.language==='de_DE'
          ? `Lokaler Entwurf gelöscht.${result.cleanupPending?' Restdateien werden beim nächsten Speichern erneut bereinigt.':''}`
          : `Local draft deleted.${result.cleanupPending?' Leftover files will be cleaned up on the next save.':''}`;
      }catch(error){if(this.syncDialog&&error!=='cancel'&&error!=='close')this.syncDraftStatus=uploadDraftErrorText(error,this.language);}
      finally{if(this._syncDraftController===controller)this._syncDraftController=null;this.syncDraftBusy=false;}
    },
    edit_sync_name(id, patch) {
      if (!this.connected || !this.syncDialog || this.busy || !this._syncNameNodes[id]) return;
      this._syncNameEdits[id] = { ...this._syncNameEdits[id], ...patch };
      this.apply_sync_names();
    },
    on_sync_files(event, folderContents = false) {
      if (!this.connected || !this.syncDialog || this.busy) return;
      const selectionAt=performance.now();
      let files = Array.from(event.target.files || []); event.target.value = '';
      if (!files.length) return;
      if (folderContents) files = files.filter(file => !/^Allmiibo-Ordnervergleich\.allmiibo-sync(?: \(\d+\))?\.json$/iu.test(file.name));
      this._syncHistoryFile = null; this._syncHistory = null; this.syncHistoryName = ''; this.syncHistoryReady = null;
      this.syncPlan = null; this.syncPreviewPartial = false; this.syncSelected = []; this.syncStatus = ''; this.syncPage=1;
      this.clear_sync_names(); this._syncSelectionAt=selectionAt; this.syncFolderName = ''; this.syncFolderContents = false;
      if (files.length > 4096) { this.show_transfer_error(new Error(this.$t('info.syncTooMany'))); return; }
      // The folder picker includes its own name. The comparison pairs folder contents,
      // whereas the existing upload entry point intentionally transfers the whole folder.
      this._syncInputs = folderContents ? files.map(file => {
        const path = file.webkitRelativePath || file.name;
        return {file, relativePath: path.slice(path.indexOf('/') + 1)};
      }) : files;
      if (!files.length) return;
      try {
        this._syncNameNodes = uploadNameTree(this._syncInputs);
        this.apply_sync_names();
      } catch (error) {
        this.clear_sync_names();
        this.show_transfer_error(error.code === 'SYNC_LIMIT' ? new Error(this.$t('info.syncTooMany')) : error);
        return;
      }
      this.syncFolderName = files[0]?.webkitRelativePath?.split('/')[0] || '';
      this.syncFolderContents = folderContents;
    },
    on_sync_history(event) {
      if (this.busy || !this.connected || !this.syncFolderContents || !this.syncFolderName) return;
      const file = event?.target.files?.[0] || null;
      if (event) { event.target.value = ''; if (!file) return; }
      this._syncHistoryFile = file; this.syncHistoryName = file?.name || ''; this._syncHistory = null;
      this.syncPlan = null; this.syncPreviewPartial = false; this.syncSelected = []; this.syncStatus = ''; this.syncHistoryReady = null;
    },
    save_sync_history() {
      if (!this.syncHistoryReady || this.busy) return;
      try { saveBlob(new Blob([JSON.stringify(this.syncHistoryReady)], {type:'application/json'}), HISTORY_FILENAME); }
      catch(error) { this.show_transfer_error(error); }
    },
    async build_sync_plan(fast = false) {
      const selectedOnly = fast === true && !this.syncFolderContents && !this.syncHistoryName;
      if (!this.connected || this.busy || !this.syncFileCount || this.syncNames?.problems) return;
      const generation = this.sessionGeneration, deviceKey = pixl.get_device_key?.();
      if (!deviceKey) { this.show_transfer_error(new Error(this.$t('info.syncIdentity'))); return; }
      const controller = new AbortController(); this.workflowCancelling=false; this._syncController = controller; this.syncing = true;
      this.syncStatus = ''; this.syncPlan = null; this.syncPreviewPartial = false; this.syncSelected = []; this.syncHistoryReady = null; this._syncHistory = null;
      this._syncPlanMeasurement=null; this._syncCompletedGeneration=null; this.syncComparison=null;
      const comparisonStart=performance.now();
      try {
        const measured = instrumentComparison(this.folder_upload_adapters(generation));
        const adapters = measured.adapters;
        const localFolder = this.syncFolderContents && this.syncFolderName;
        const binding = localFolder && !this.syncNames?.adjusted && await folderBinding(deviceKey, this.syncRoot, localFolder);
        const history = localFolder && this._syncHistoryFile && await readSyncHistory(this._syncHistoryFile, deviceKey, this.syncRoot, localFolder);
        this.assert_session(generation);
        const plan = await createSyncPlan({rootPath:this.syncRoot, files:this._syncFiles, deviceKey, localFolder, history,
          ...adapters, includeDeviceOnly:!selectedOnly, reuseSelectedPreview:selectedOnly, signal:controller.signal, onProgress:progress => {
            if (this.session_current(generation)) this.show_sync_progress(progress);
          }});
        this.assert_session(generation);
        if (controller.signal.aborted) return;
        this._syncGeneration = generation; this._syncDeviceKey = deviceKey; this._syncHistory = history;
        this.syncHistoryReady = binding ? createSyncHistory(plan, binding, history) : null;
        this.syncPreviewPartial = selectedOnly;
        this.syncPlan = plan;
        this._syncPlanMeasurement={generation, fingerprint:plan.fingerprint, selectionAt:this._syncSelectionAt, comparisonMs:Math.round(performance.now()-comparisonStart)};
        this.syncComparison=normalizeComparisonObservation({schemaVersion:1,mode:selectedOnly?'selection':'full',elapsedMs:this._syncPlanMeasurement.comparisonMs,files:plan.entries.length,operations:measured.snapshot()});
        if(this.syncComparison) this.comparisonHistory=[...(this.comparisonHistory || []),this.syncComparison].slice(-10);
        this.syncPage=1; this.syncFilter='all'; this.syncSelected = plan.entries.filter(entry=>entry.status==='add' && !entry.history).map(entry=>entry.targetPath);
        this.syncStatus = this.$t('info.syncPlanReady');
      } catch(error) {
        if (this.session_current(generation)) {
          const historyError = ['SYNC_HISTORY_INVALID','SYNC_HISTORY_BINDING'].includes(error.code);
          this.syncStatus = this.$t(historyError ? 'info.' + error.code : controller.signal.aborted ? 'info.syncCancelled' : 'info.syncFailed');
          this.remember_transfer('sync',controller.signal.aborted?'cancelled':'failed',0,false,null,transferFailure(error,'comparison'));
          if (!controller.signal.aborted && !historyError) this.show_transfer_error(error);
        }
      } finally {
        if (this._syncController === controller) this._syncController = null;
        if (generation === this.sessionGeneration) { this.workflowCancelling=false; this.syncing = false; this.set_transfer(null); }
      }
    },
    download_sync_entry(targetPath) {
      if (!this.connected || this.busy || !this.syncPlan || this._syncGeneration !== this.sessionGeneration ||
          this._syncDeviceKey !== pixl.get_device_key?.()) return;
      const entry = this.syncOverview.find(row => row.targetPath === targetPath);
      if (!entry || (entry.status !== 'deviceOnly' && !(entry.expected && ['change','conflict'].includes(entry.comparison)))) return;
      const size = entry.status === 'deviceOnly' ? entry.size : entry.expected.size;
      let name = entry.relativePath.split('/').pop();
      if (entry.comparison === 'conflict' && entry.expected) {
        const dot = name.lastIndexOf('.');
        name = dot > 0 ? name.slice(0, dot) + '-Allmiibo' + name.slice(dot) : name + '-Allmiibo';
      }
      return this.download_device_file(entry.targetPath, name, size, true);
    },
    async run_sync(directFolder = false) {
      if (this.reject_device_write()) return;
      if (!this.connected || this.busy || !this.syncPlan || !this.syncSelected.length) return;
      if (directFolder && !this.syncNewFolderTarget) return;
      const generation = this.sessionGeneration, deviceKey = pixl.get_device_key?.();
      if (generation !== this._syncGeneration || !deviceKey || deviceKey !== this._syncDeviceKey) {
        this.invalidate_sync(); this.show_transfer_error(new Error(this.$t('info.syncIdentity'))); return;
      }
      const plan = this.syncPlan, selectedPaths = this.syncSelected.slice();
      const confirm = this.$t('info.syncConfirm',{count:selectedPaths.length}) +
        (directFolder ? ' ' + this.$t('info.directFolderProgress', {path:this.syncNewFolderTarget}) : '') +
        (this.syncResume ? ' ' + this.$t('info.uploadReplaceCheckpoint') : '');
      try { await this.ask_dialog(()=>this.$confirm(confirm,this.$t('info.syncOpen'),this.confirm_options())); }
      catch(error) { this.show_transfer_error(error); return; }
      if (!this.session_current(generation) || plan !== this.syncPlan) return;
      if (this.syncResume) this.forget_sync();
      const request = Object.freeze({plan, selectedPaths, job:createSyncJob(plan), firmwareVersion:this.firmwareVersion,
        files:this._syncFiles, inputs:this._syncInputs, nameEdits:this._syncNameEdits, folderName:this.syncFolderName,
        folderContents:this.syncFolderContents, directFolder, auditAfter:this.syncAuditAfter === true, binding:this.syncHistoryReady?.binding, history:this._syncHistory,
        historyFile:this._syncHistoryFile, historyName:this.syncHistoryName});
      return this.execute_folder_upload(request, generation);
    },
    set_group_upload_policy(value) {
      if (!['auto','disabled'].includes(value) || this.busy || this.upload_diag_visible || this.diagnosticsBusy) return;
      this.uploadGroupPolicy=value;
    },
    folder_upload_adapters(generation) {
      // Capture the explicit local choice for this job. Auto preserves every
      // existing identity/capability check; there is no force-enable option.
      const groupsDisabled=this.uploadGroupPolicy==='disabled';
      const current = async read => {
        this.assert_session(generation);
        const result = await read();
        this.assert_session(generation);
        return result;
      };
      return {...this.transfer_adapters(generation),
        syncSession:generation,
        maxRequestPayload:proto.get_transport_diagnostics?.()?.maxRequestPayload,
        readFileDigest:(path,size) => current(() => proto.vfs_backup_digest(path,size,this.firmwareVersion)),
        readFileDigestsBatch:(files,{revision}) => current(() => proto.vfs_digest_small_batch(files,revision,this.firmwareVersion)),
        readCreateRevision:() => current(() => proto.vfs_small_create_revision(this.firmwareVersion)),
        canGuardedCreate:() => !groupsDisabled && requiresBoundStorageIdentity(this.firmwareVersion) && current(() => proto.vfs_probe_guarded_create(this.firmwareVersion)),
        guardedCreate:(parent,entries,revision) => current(() => proto.vfs_guarded_create(parent,entries,revision)),
        groupCreateLimit:(guarded=false) => { this.assert_session(generation); return proto.vfs_group_create_limit(guarded); },
        canGroupCreate:() => !groupsDisabled && (requiresBoundStorageIdentity(this.firmwareVersion) || ['2.22.0-DE4.2-b1', '2.22.0-DE4.2-b2'].includes(this.firmwareVersion)) && current(() => proto.vfs_probe_group_create(this.firmwareVersion)),
        readRawMetadata:path => current(async () => this.checked(await proto.vfs_read_raw_meta(path))),
        createGroup:(parent,entries,revision) => current(() => proto.vfs_group_create(parent,entries,revision)),
        createSmall:(path,bytes,sha,revision) => current(() => proto.vfs_small_create(path,bytes,sha,revision)),
        publishSmallFolder:(stage,target,revision) => current(() => proto.vfs_publish_staged_folder(stage,target,revision))
      };
    },
    async supports_folder_publish(generation) {
      // RAW128 OPEN carries two length bytes, a mode byte, the path (up to 65 bytes) and 128 bytes of metadata.
      if (firmwareBoard(this.firmwareVersion) !== 'LCD' || (proto.get_transport_diagnostics?.()?.maxRequestPayload ?? 0) < 196) return false;
      this.assert_session(generation);
      const info = await proto.vfs_storage_info_extended('E');
      this.assert_session(generation);
      if ([1, 255].includes(info.status)) return false;
      const storage = this.checked(info);
      if (storage.backend !== 3 || !storage.mounted || !(storage.flags & 8)) return false;
      const response = await proto.vfs_storage_layout('E');
      this.assert_session(generation);
      if ([1, 255].includes(response.status)) return false;
      const layout = this.checked(response);
      // This PackedFS engine refuses an occupied rename target and publishes a whole subtree in one transaction.
      const privateDevice = requiresBoundStorageIdentity(this.firmwareVersion) && await proto.trusted_storage_session(this.firmwareVersion);
      this.assert_session(generation);
      return layout.mounted && supportsFolderPublication(this.firmwareVersion, layout.engineSha256, privateDevice);
    },
    forget_sync() {
      const stage = this.syncWorkingFolder?.stagePath;
      if (stage) {
        this.remember_recovery({recovery:{targetPath:this.syncWorkingFolder.targetPath, committed:null, phase:'folder-upload',
          recoveryFiles:[{path:stage,role:'stage',state:'possible'}]}});
      }
      this.syncResume = null;
    },
    resume_sync() {
      if (!this.syncResumeMatches || this.busy || this.disconnecting || this.syncDialog || this.zipDialog || this.upload_diag_visible) return;
      const request = this.syncResume;
      this.syncRoot = request.plan.rootPath;
      this._syncInputs = request.inputs;
      this._syncNameNodes = uploadNameTree(request.inputs);
      this._syncNameEdits = request.nameEdits;
      this.apply_sync_names();
      this.syncFolderName = request.folderName; this.syncFolderContents = request.folderContents;
      this._syncHistoryFile = request.historyFile; this.syncHistoryName = request.historyName;
      this._syncHistory = request.history; this.syncDialog = true;
      return this.execute_folder_upload(request, this.sessionGeneration);
    },
    async execute_folder_upload(request, generation) {
      let {job, plan, selectedPaths, files, binding, history} = request;
      if(this.unsavedUploadOutcome){this.show_transfer_error(new Error(this.language.startsWith('de')?'Zuerst den ausstehenden Auftragsbeleg lokal sichern.':'Save the pending job evidence locally first.'));return;}
      let evidence=null,jobError=null,jobMeasurement=null,phaseReceipt=null,logicalCopies=null;
      let stagedBefore=null, confirmedGroups=0, confirmedGroupFiles=0;
      let interruptedReplacement = request.interruptedReplacement;
      this.syncResume = null;
      this._activeFolderUpload = request; this._syncCompletedGeneration=null;
      this.activeTransferJob={target:plan.rootPath,startedAt:new Date().toISOString(),firmware:request.firmwareVersion,web:getWebBuildIdentity()?.applicationVersion,device:this.transferJobIdentity?.digest};
      const controller = new AbortController(); this.workflowCancelling=false; this._syncController = controller; this.syncing = true;
      // One bounded, path-free recording per explicit attempt, including resume.
      // Missing transport identity leaves observations unavailable; it never grants access.
      const readTransportDiagnostics=()=>{
        try { return proto.get_transport_diagnostics?.() ?? null; }
        catch { return null; }
      };
      const readPhaseGeneration=()=>readTransportDiagnostics()?.observationGeneration;
      let phaseRecorder=null;
      try {phaseRecorder=createUploadPhaseRecorder({generation:readPhaseGeneration(),maxRecords:4096,includeTotals:true});} catch { /* passive observation only */ }
      const observePhase=(method,...args)=>{try{return phaseRecorder?.[method]?.(...args)??null;}catch{return null;}};
      const phase=uploadPhaseObserver(phaseRecorder);
      let preparePhase=phase.begin('local-prepare'), capabilityPhase=null, stopPhaseTransport=null;
      const stopPhaseRecording=()=>{try{stopPhaseTransport?.();}catch{}finally{stopPhaseTransport=null;}};
      const phaseContext={request,receipt:null}; this._activeUploadPhaseContext=phaseContext;
      const noteCancel=()=>observePhase('cancelRequested');
      controller.signal.addEventListener('abort',noteCancel,{once:true});
      this.syncHistoryReady = null; this.syncStatus = ''; const adapters = this.folder_upload_adapters(generation);
      const uploadSelection=createUploadSelection(this.uploadGroupPolicy==='disabled'?'disabled':'auto');
      let uploadComplete=false;
      this.lastUploadSelection=uploadSelection.snapshot();
      const measuredPlan=job.state==='ready' && this._syncPlanMeasurement?.generation===generation && this._syncPlanMeasurement?.fingerprint===plan.fingerprint ? this._syncPlanMeasurement : null;
      this._syncPlanMeasurement=null;
      try {
        // The entire final selection is copied, hashed and durably recorded
        // before any device write. Resume keeps exactly the same intent.
        this._uploadIntentByJob ||= new WeakMap();
        evidence=this._uploadIntentByJob.get(job);
        const checkIntent=()=>{this.assert_session(generation);if(controller.signal.aborted)throw Object.assign(Error('Cancelled before upload.'),{name:'AbortError'});};
        if(!evidence){
          const [{makeUploadIntent},{createEvidenceStore}]=await Promise.all([import('./lib/upload-intent.js'),import('./lib/local-evidence-store.js')]);checkIntent();
          const prepared=await makeUploadIntent({rootPath:plan.rootPath,files,selectedPaths,plan,firmwareVersion:request.firmwareVersion,
            webIdentity:getWebBuildIdentity(),firmwareReference:diagnosticBuildIdentity({firmwareVersion:request.firmwareVersion}).packageReference,
            browserDeviceBinding:await sha256(new TextEncoder().encode(pixl.get_device_key?.()||'').buffer),check:checkIntent});checkIntent();
          await createEvidenceStore().save('intent',prepared.intent,{jobId:prepared.intent.jobId,label:plan.rootPath,check:checkIntent});
          evidence=prepared;
          this._uploadIntentByJob.set(job,evidence);this.evidenceRevision++;checkIntent();
        }
        this.activeTransferJob={...this.activeTransferJob,id:evidence.intent.jobId};
        files=evidence.files;
        phase.end(preparePhase); preparePhase=null;
        capabilityPhase=phase.begin('capability-check');
        // Optional link readings bracket execution; never inject diagnostics into a group.
        const linkReader=supportsLinkDiagnostics(this.firmwareVersion) ? ()=>proto.get_mtu_diagnostics(this.firmwareVersion) : undefined;
        const before=await captureTransferLink({read:linkReader,isCurrent:()=>this.session_current(generation)});
        this.assert_session(generation);
        if(controller.signal.aborted){
          this.syncStatus=this.$t('info.syncCancelled');
          phaseReceipt=this.remember_transfer('sync','cancelled',0,false);
          return;
        }
        const identityGeneration=supportsStagedGroupTotals(this.firmwareVersion) ? readPhaseGeneration() : null;
        const readGroupTotals=async()=>{
          if(!this.session_current(generation) || controller.signal.aborted ||
              !Number.isSafeInteger(identityGeneration) || readPhaseGeneration()!==identityGeneration) return null;
          try {
            const result=await proto.get_staged_group_totals?.(this.firmwareVersion);
            return this.session_current(generation) && readPhaseGeneration()===identityGeneration ? result : null;
          } catch { return null; }
        };
        stagedBefore=await readGroupTotals();
        this.assert_session(generation);
        const measuredStartedAt=new Date().toISOString(), measuredStart=performance.now();
        const transportBefore=readTransportDiagnostics();
        // The protocol attaches this observer only to newly queued commands in
        // the existing exclusive upload window. This does not start any I/O.
        try {
          const stop=phaseRecorder?proto.begin_upload_phase_observation?.(phaseRecorder):null;
          stopPhaseTransport=typeof stop==='function'?stop:null;
        } catch { /* observation cannot stop an upload */ }
        const eligible = job.newFolderUpload || (!request.directFolder && !request.folderContents && plan.rootPath.startsWith('E:/') && newFolderUploadRoot(plan, selectedPaths, true));
        const selected = new Set(selectedPaths);
        const hasNewFiles = plan.rootPath.startsWith('E:/') && plan.entries.some(entry => entry.status === 'add' && selected.has(entry.targetPath));
        const packedWriter = (eligible || hasNewFiles) && await this.supports_folder_publish(generation);
        if(!packedWriter && hasNewFiles)uploadSelection.note(requiresBoundStorageIdentity(this.firmwareVersion)?'packed-write-unavailable':'firmware-not-registered');
        const publishFolder = eligible && packedWriter;
        if (job.newFolderUpload && !publishFolder) throw new Error(this.$t('info.folderCapabilityChanged'));
        const execute = publishFolder ? executeNewFolderUpload : executeSyncJob;
        phase.end(capabilityPhase); capabilityPhase=null;
        const result = await execute({job,plan,files,deviceKey:pixl.get_device_key?.(),selectedPaths,
          phaseObserver:phaseRecorder,
          ...adapters, signal:controller.signal, quickPacked:packedWriter, writeNewPackedFile:packedWriter ? adapters.writeFile : undefined,
          onUploadPath:event=>{
            if(event.method==='grouped' && event.groupKind==='staged' && Number.isInteger(event.files) && event.files>0){
              confirmedGroups++; confirmedGroupFiles+=event.files;
            }
            uploadSelection.record(event);
            if(generation===this.sessionGeneration)this.lastUploadSelection=uploadSelection.snapshot();
          },
          prepareLeafUploads:packedWriter && !request.directFolder ? prepareLeafUploads : undefined,
          uploadFile: async options => {
            interruptedReplacement = null;
            try {
              const receipt = await safeUpload({...options,...adapters,signal:controller.signal,
                getFreeBytes:()=>adapters.getFreeBytes(options.path)});
              this.remember_recovery(receipt); return receipt;
            } catch(error) {
              this.remember_recovery(error);
              const receipt = error.recovery;
              if (options.replace && receipt?.committed === null && receipt.backupPath && receipt.stagePath) {
                interruptedReplacement = {target:options.path, backup:receipt.backupPath, stage:receipt.stagePath};
              }
              throw error;
            }
          },
          onProgress:progress=>{if(this.session_current(generation)){
            const uiPhase=phase.begin('ui-update',progress.phaseUnitId??0);
            try {
              this.show_sync_progress(progress);
              if(progress.targetConfirmed===true)phase.checkpoint('ui-assigned',progress.filesDone,progress.phaseUnitId??0);
            }
            finally { phase.end(uiPhase); }
          }}
        });
        stopPhaseRecording();
        this.assert_session(generation);
        if (binding && !controller.signal.aborted) this.syncHistoryReady = createSyncHistory(plan, binding, history, result.job);
        const storedOnly = result.job?.acknowledgedOnly?.length || 0;
        const finalUiPhase=phase.begin('ui-update');
        this.syncStatus = storedOnly ? this.$t('info.syncStoredQuick', {count:storedOnly}) :
          result.skipped ? this.$t('info.syncContinued', result) : this.$t('info.syncDone');
        phase.checkpoint('ui-assigned',result.completed+result.skipped); phase.end(finalUiPhase);
        const measuredEnd=performance.now(), measuredCompletedAt=new Date().toISOString();
        const transportAfter=readTransportDiagnostics();
        uploadComplete=true;
        this.lastUploadSelection=uploadSelection.snapshot(true);
        this._syncCompletedGeneration=generation;
        const receipt=this.remember_transfer('sync','success',result.uploadedBytes,!storedOnly);
        phaseReceipt=receipt;
        if(stagedBefore && confirmedGroups>0) {
          logicalCopies=diffStagedGroupTotals(stagedBefore,await readGroupTotals(),confirmedGroups,confirmedGroupFiles);
        }
        // A diagnostic failure must not turn a confirmed upload into a failed one.
        try {
          const after=await captureTransferLink({read:linkReader,isCurrent:()=>this.session_current(generation)});
          if(this.session_current(generation)) {
            const elapsed=Number.isFinite(measuredPlan?.selectionAt) && measuredPlan.selectionAt<=measuredStart ? Math.round(measuredEnd-measuredPlan.selectionAt) : null;
            const measurement=createSyncTransferObservation({result,route:publishFolder?'staged-folder':'direct-sync',
              startedAt:measuredStartedAt,completedAt:measuredCompletedAt,executionMs:Math.round(measuredEnd-measuredStart),
              comparisonMs:measuredPlan?.comparisonMs??null,selectionToCompletionMs:elapsed,before,after,transportBefore,transportAfter,selection:this.lastUploadSelection});
            if(measurement){receipt.measurement=measurement;jobMeasurement=measurement;}
          }
        } catch { /* observation is not a transfer outcome */ }
        // A successful commit and an optional independent audit are different
        // outcomes. Do not retry writes or misreport an audit failure as upload failure.
        if(request.auditAfter && storedOnly && this.session_current(generation)) {
          const start=performance.now();
          const auditPhase=phase.begin('post-upload-verify');
          const de=this.language?.startsWith('de');
          this.syncStatus=de?'Gespeichert – unabhängige Prüfung läuft.':'Stored – independent verification running.';
          try {
            const count=await auditAcknowledgedSync({plan,job:result.job,deviceKey:pixl.get_device_key?.(),...adapters,signal:controller.signal});
            this.assert_session(generation);
            if(count!==storedOnly) throw new Error('Incomplete audit');
            receipt.postVerification={status:'verified',files:count,elapsedMs:Math.round(performance.now()-start)};
            receipt.verified=true;
            phase.end(auditPhase);
            delete result.job.acknowledgedOnly;
            // Failure to prepare an optional local history export is not a device audit failure.
            if(binding) { try { this.syncHistoryReady=createSyncHistory(plan,binding,history,result.job); } catch { this.syncHistoryReady=null; } }
            this.syncStatus=de?`${count} neue Dateien unabhängig geprüft.`:`${count} new files independently verified.`;
          } catch(error) {
            phase.end(auditPhase,controller.signal.aborted?'cancelled':'failed');
            receipt.postVerification={status:controller.signal.aborted?'cancelled':'failed',files:0,elapsedMs:Math.round(performance.now()-start),failure:transferFailure(error,'verification')};
            if(this.session_current(generation)) this.syncStatus=de?'Upload gespeichert. Unabhängige Prüfung nicht abgeschlossen; nicht erneut schreiben.':'Upload stored. Independent verification incomplete; do not rewrite.';
          }
        }
        return result;
      } catch(error) {
        jobError=error;
        if (this._activeFolderUpload === request && (pendingFolderUpload(job)?.stagePath || !this.session_current(generation) || error.code === 'DISCONNECTED')) {
          this.syncResume = Object.freeze({...request, interruptedReplacement});
        }
        if (this.session_current(generation)) {
          const checkReplacement = !controller.signal.aborted && error.code === 'SYNC_STALE' && request.interruptedReplacement &&
            error.details?.preflightTarget === request.interruptedReplacement.target;
          this.syncStatus = checkReplacement ? this.$t('info.syncInspectReplacement', request.interruptedReplacement) :
            this.$t(controller.signal.aborted ? 'info.syncCancelled' : 'info.syncFailed');
          phaseReceipt=this.remember_transfer('sync',controller.signal.aborted?'cancelled':'failed',this.transfer?.done||0,false,null,transferFailure(error,'sync'));
          if (!controller.signal.aborted && !checkReplacement) this.show_transfer_error(error);
        }
      } finally {
        stopPhaseRecording();
        controller.signal.removeEventListener('abort',noteCancel);
        if(preparePhase)phase.end(preparePhase,controller.signal.aborted?'cancelled':'failed');
        if(capabilityPhase)phase.end(capabilityPhase,controller.signal.aborted?'cancelled':'failed');
        if(!this.session_current(generation))observePhase('disconnect');
        else observePhase('observeGeneration',readPhaseGeneration());
        if(observePhase('snapshot')?.state==='active')observePhase('finish',uploadComplete?'complete':controller.signal.aborted?'cancelled':'failed');
        let phaseObservation=null;
        try {phaseObservation=normalizeUploadPhaseObservation({...observePhase('snapshot'),logicalCopies});} catch { /* preserve the actual transfer outcome */ }
        if(phaseObservation?.state==='active')phaseObservation=null;
        // A disconnected attempt still keeps its private local evidence. Never
        // attach it to a later job's unrelated transfer history row.
        const observedReceipt=phaseReceipt??phaseContext.receipt;
        if(observedReceipt&&phaseObservation)observedReceipt.phaseObservation=phaseObservation;
        if(this._activeUploadPhaseContext===phaseContext)this._activeUploadPhaseContext=null;
        if(evidence){
          const {uploadOutcome}=await import('./lib/upload-intent.js');
          const outcome=uploadOutcome(evidence.intent,{state:uploadComplete?'complete':controller.signal.aborted?'cancelled':'incomplete',job,measurement:jobMeasurement,phaseObservation,error:jobError});
          await this.persist_upload_outcome(outcome);
        }
        if(generation===this.sessionGeneration)this.lastUploadSelection=uploadSelection.snapshot(uploadComplete);
        if(this._activeFolderUpload===request){this._activeFolderUpload=null;this.activeTransferJob=null;}
        if(this._syncController===controller)this._syncController=null;
        if(generation===this.sessionGeneration){this.workflowCancelling=false;this.syncing=false;this.syncPlan=null;this.syncPreviewPartial=false;this.syncSelected=[];this.set_transfer(null);await this.refresh_current();}
      }
    },
    async persist_upload_outcome(outcome=this.unsavedUploadOutcome) {
      if(!outcome)return;
      this._savedOutcomeIds ||= new Set();this._savingOutcomes ||= new Map();
      const id=outcome.receiptId;
      if(this._savedOutcomeIds.has(id))return;
      if(this._savingOutcomes.has(id))return this._savingOutcomes.get(id);
      if(!this.pendingUploadOutcomes.some(row=>row.receiptId===id))this.pendingUploadOutcomes.push(outcome);
      const task=(async()=>{
        try {
          const {createEvidenceStore}=await import('./lib/local-evidence-store.js');
          await createEvidenceStore().save('outcome',outcome,{jobId:outcome.jobId,label:outcome.state+' · '+outcome.jobId});
          this._savedOutcomeIds.add(id);this.pendingUploadOutcomes=this.pendingUploadOutcomes.filter(row=>row.receiptId!==id);
          if(!this.pendingUploadOutcomes.length)this.evidenceWriteWarning='';this.evidenceRevision++;
        } catch(error) {
          const {evidenceError}=await import('./lib/local-evidence-store.js');
          if(this.pendingUploadOutcomes.some(row=>row.receiptId===id))this.evidenceWriteWarning=evidenceError(error,this.language);
        } finally {this._savingOutcomes.delete(id);}
      })();
      this._savingOutcomes.set(id,task);return task;
    },
    export_pending_outcome() {
      if(!this.unsavedUploadOutcome)return;
      this.diagnosticsContainsFiles=false;this.diagnosticsJson=JSON.stringify(this.unsavedUploadOutcome,null,2)+'\n';this.diagnosticsFilename='Allmiibo-Auftragsbeleg-'+this.unsavedUploadOutcome.jobId+'.json';this.diagnosticsStatus='info.diagnosticReady';this.diagnosticsDialog=true;
    },
    cancel_sync() { this.workflowCancelling=true; this._syncController?.abort(); this.syncStatus=this.$t('info.finishingCommit'); },
    close_sync(done) { if(this.syncing){this.cancel_sync();return;} this.invalidate_sync(); done?.(); },
    async read_drive_info(generation, caller = 'deviceInfo') {
      this.assert_session(generation);
      const drives = normalizeDrives(this.checked(await proto.vfs_get_drive_list(caller)));
      this.assert_session(generation); this.driveInfo = drives;
      return drives;
    },
    async refresh_device_info() {
      if (!this.connected || this.busy || this.upload_diag_visible) return;
      this.fullDiagnosticSnapshot=null; this.driveInfo=[];
      const generation = this.sessionGeneration; this.infoLoading = true;
      try { await this.read_drive_info(generation); this.refresh_local_metrics(); }
      catch (error) { if (this.session_current(generation)) this.show_transfer_error(error); }
      finally { if (generation === this.sessionGeneration) this.infoLoading = false; }
    },
    async refresh_runtime_info() {
      if (!this.connected || this.busy || this.upload_diag_visible) return;
      this.fullDiagnosticSnapshot=null;
      const generation=this.sessionGeneration; this.infoLoading=true;
      this.runtimeInfo=null; this.runtimeState='loading';
      try {
        const data=await proto.get_runtime_diagnostics?.(this.firmwareVersion); this.assert_session(generation);
        if (data == null) { this.runtimeState='unavailable'; return; }
        const normalized=normalizeRuntimeDiagnostics(data);
        if (!normalized) throw new Error(this.$t('info.runtimeFailed'));
        this.runtimeInfo=normalized; this.runtimeState='available';
      } catch(error) {
        if(this.session_current(generation)) { this.runtimeState='failed'; this.show_transfer_error(error); }
      }
      finally {if(generation===this.sessionGeneration)this.infoLoading=false;}
    },
    async prepare_dfu_update(entry = lcdApp722Package) {
      if (!this.connected || this.busy || this.diagnosticsBusy || this.upload_diag_visible) return;
      const generation = this.sessionGeneration;
      await this.refresh_boot_info();
      if (!this.session_current(generation)) return;
      const reference = this.currentDfuReference;
      const handoff = new URLSearchParams(reference.slice(1));
      const de = this.language.startsWith('de');
      if (handoff.get('board') !== entry.board || !handoff.has('read')) {
        this.$message({ type: 'warning', message: de
          ? 'Das Display und die aktuellen Bootdaten für diese Firmware konnten nicht bestätigt werden. Verbinde das passende Gerät in der Bluetooth-Dateiübertragung erneut.'
          : 'The display and current boot details for this firmware could not be confirmed. Reconnect the matching device in Bluetooth file transfer.' });
        return;
      }
      if ([lcdApp722Package.id, lcdApp721Package.id, lcdApp720Package.id].includes(entry.id)) {
        const session = { connected: true, firmwareVersion: this.firmwareVersion };
        if (!currentLcdDownloads(entry, session, this.bootInfo).app) {
          this.$message({ type: 'warning', message: de
            ? `Die Bootdaten passen nicht zu App${entry.counter}. Erforderlich sind Bootloader Z21 und S112 7.3.0 auf einem unterstützten LCD.`
            : `The boot details do not match App${entry.counter}. It requires bootloader Z21 and S112 7.3.0 on a supported LCD.` });
          return;
        }
        this.infoLoading = true;
        try {
          const recovery = await this.refresh_recovery_status(generation);
          this.assert_session(generation);
          const layout = this.checked(await proto.vfs_storage_layout('E'));
          this.assert_session(generation);
          if (!layout?.mounted || layout.magic !== 827541072 || this.deviceWriteBlocked ||
              recovery?.active || recovery?.flashWriteLocked) {
            this.$message({ type: 'warning', message: de
              ? `App${entry.counter} benötigt eingebundenes Packed LittleFS im Normalbetrieb. Prüfe den Speicher und den Recovery-Modus unter „Gerät“.`
              : `App${entry.counter} needs mounted Packed LittleFS in normal operation. Check the storage and recovery mode under Device.` });
            return;
          }
        } catch (error) {
          if (this.session_current(generation)) this.show_transfer_error(error);
          return;
        } finally {
          if (this.session_current(generation)) this.infoLoading = false;
        }
      }
      const query = new URLSearchParams({ package: entry.id });
      window.location.assign(deploymentPath('dfu/web.html') + '?' + query + this.currentDfuReference);
    },
    async refresh_boot_info() {
      if (!this.connected || this.busy || this.upload_diag_visible) return;
      this.fullDiagnosticSnapshot=null;
      const generation=this.sessionGeneration; this.infoLoading=true;
      this.bootInfo=null; this.bootState='loading'; this.lastDfuReference=dfuReference(null, Date.now(), this.firmwareVersion);
      try {
        const data=await proto.get_boot_diagnostics?.(); this.assert_session(generation);
        if (data == null) { this.bootState='unavailable'; return; }
        const normalized=normalizeBootDiagnostics(data);
        if (!normalized) throw new Error(this.$t('info.bootFailed'));
        this.bootInfo=normalized; this.bootState='available'; this.lastDfuReference=dfuReference(normalized, Date.now(), this.firmwareVersion);
      } catch(error) {
        if(this.session_current(generation)) { this.bootState='failed'; this.show_transfer_error(error); }
      } finally {if(generation===this.sessionGeneration)this.infoLoading=false;}
    },
    async read_battery_history() {
      if (!this.connected || this.batteryHistoryBlocked || document.hidden) return;
      const transport = proto.get_transport_diagnostics();
      if (transport.connectionState !== 'connected' || transport.activeCommand !== null || transport.queuedCommands ||
          transport.fileTransferActive || transport.queuedFileTransfers) return;
      const generation = this.sessionGeneration;
      const data = await proto.get_power_diagnostics(this.firmwareVersion);
      if (this.session_current(generation) && !this.batteryHistoryBlocked && !document.hidden) {
        return normalizePowerDiagnostics(data) ? {...data,powerProvenance:this.power_provenance(data),powerFreshness:this.observe_power_freshness(data)} : data;
      }
    },
    observe_power_freshness(power) {
      this._powerFreshnessObserver ||= createPowerFreshnessObserver();
      this.powerFreshness=this._powerFreshnessObserver.observe(power,{session:this.sessionGeneration,firmwareVersion:this.firmwareVersion,monotonicMs:performance.now()});
      return this.powerFreshness;
    },
    power_freshness_text(){
      if (this.powerInfo?.schemaVersion === 3) {
        const age = this.powerInfo.sampleAgeMilliseconds;
        if (age == null) return this.language.startsWith('de') ? 'Messwertalter am Gerät unbekannt.' : 'Device sample age unavailable.';
        return this.language.startsWith('de') ? `Alter des Messwerts bei der Abfrage: ${age} ms.` : `Sample age at query: ${age} ms.`;
      }
      return powerFreshnessText(this.powerFreshness,this.language);
    },
    power_provenance(power) {
      const sections=this.fullDiagnosticSnapshot?.sections;
      return derivePowerProvenance(power,{firmwareVersion:this.firmwareVersion,
        boot:sections?.boot?.data,build:sections?.build?.data,recovery:sections?.storage?.data?.recovery});
    },
    async refresh_power_info() {
      if (!this.connected || this.busy || this.upload_diag_visible) return;
      this.fullDiagnosticSnapshot=null;
      const generation=this.sessionGeneration; this.infoLoading=true;
      this.powerInfo=null; this.powerState='loading';
      try {
        const data=await proto.get_power_diagnostics?.(this.firmwareVersion); this.assert_session(generation);
        if(data == null) { this.powerState='unavailable'; return; }
        const normalized=normalizePowerDiagnostics(data);
        if(!normalized) throw new Error(this.$t('workflow.powerFailed'));
        this.powerInfo=normalized; this.powerState='available';this.observe_power_freshness(normalized);
      } catch(error) {
        if(this.session_current(generation)) { this.powerState='failed'; this.show_transfer_error(error); }
      } finally { if(generation===this.sessionGeneration) this.infoLoading=false; }
    },
    format_hex(value) { return formatHexWord(value) ?? this.$t('info.unknown'); },
    format_battery_voltage(value) { return formatBatteryVoltage(value, this.language) ?? this.$t('info.unknown'); },
    format_optional_size(value) { return value === null || value === undefined ? this.$t('info.unknown') : this.format_size(value); },
    async read_flash_diagnostics() {
      if (!this.connected || this.busy || this.upload_diag_visible || this.diagnosticsBusy || !supportsFlashDiagnostics(this.firmwareVersion)) return;
      const generation = this.sessionGeneration;
      this.flashInfo = null; this.flashState = 'loading'; this.fullDiagnosticSnapshot = null; this.infoLoading = true;
      try {
        const data = await proto.get_flash_diagnostics(this.firmwareVersion);
        this.assert_session(generation);
        this.flashInfo = data; this.flashState = data ? 'available' : 'unavailable';
      } catch (error) {
        if (this.session_current(generation)) { this.flashState = 'failed'; this.show_transfer_error(error); }
      } finally { if (generation === this.sessionGeneration) this.infoLoading = false; }
    },
    assert_lcd_test_idle(generation) {
      this.assert_session(generation);
      if (!supportsBleTestDiagnostics(this.firmwareVersion)) throw Object.assign(new Error('Test firmware required.'), {code:'BLE_TEST_UNSUPPORTED'});
      const state=proto.get_transport_diagnostics();
      if (this.disconnecting || state.connectionState !== 'connected' || state.activeCommand !== null || state.queuedCommands || state.fileTransferActive || state.queuedFileTransfers)
        throw Object.assign(new Error('Bluetooth operation active.'), {code:'BLE_TEST_BUSY'});
    },
    async read_ble_test_diagnostics() {
      const generation=this.sessionGeneration; this.assert_lcd_test_idle(generation);
      const data=await proto.get_mtu_diagnostics(this.firmwareVersion); this.assert_session(generation); return data;
    },
    async set_ble_test_extension(enabled) {
      if (this.reject_device_write()) return;
      const generation=this.sessionGeneration; this.assert_lcd_test_idle(generation);
      this.fullDiagnosticSnapshot=null;
      const result=await proto.set_ble_test_extension(this.firmwareVersion,enabled); this.assert_session(generation); return result;
    },
    async run_lcd_storage_test() {
      if (this.reject_device_write()) return;
      const generation=this.sessionGeneration; this.assert_lcd_test_idle(generation);
      const firmwareVersion=this.firmwareVersion;
      const mtu=normalizeMtuDiagnostics(await proto.get_mtu_diagnostics(firmwareVersion));
      const observedAt=new Date().toISOString();
      this.assert_lcd_test_idle(generation);
      if (mtu?.schemaVersion!==3 || !mtu.experiment?.testBuild) throw Object.assign(new Error('Test capability missing.'), {code:'BLE_TEST_UNSUPPORTED'});
      if (!mtu.sessionReady || !mtu.fileMode || !mtu.transferIdle) throw Object.assign(new Error('File session is not idle.'), {code:'BLE_TEST_BUSY'});
      const {runLcdStorageSelfTest}=await import('./lib/lcd-storage-self-test.js'); this.assert_lcd_test_idle(generation);
      this.fullDiagnosticSnapshot=null;
      const radioBefore={observedAt,data:mtu};
      const context={firmwareVersion,radioBefore,limitations:['The radio snapshot was read before the functional test. It does not establish sustained radio mode or file throughput.']};
      try {
        const result=await runLcdStorageSelfTest({adapters:this.transfer_adapters(generation)});
        return {...result,...context};
      } catch(error) {
        if(error?.testReport) error.testReport={...error.testReport,...context};
        throw error;
      }
    },
    async run_lcd_read_comparison(options = {}) {
      const generation=this.sessionGeneration; this.assert_lcd_test_idle(generation);
      const firmwareVersion=this.firmwareVersion;
      const {runLcdReadComparison}=await import('./lib/lcd-read-comparison.js');
      this.assert_lcd_test_idle(generation);
      try {
      const result=await runLcdReadComparison({rootPath:this.current_dir?.startsWith('E:/')?this.current_dir:'E:/',
        signal:options.signal,onProgress:options.onProgress,adapters:{
          assertSession:()=>this.assert_session(generation),
          probeBatch:()=>proto.vfs_probe_small_batch(firmwareVersion),
          readRevision:()=>proto.vfs_small_create_revision(firmwareVersion),
          readDirectory:async path=>this.checked(await proto.vfs_read_folder(path)),
          readSingle:(path,size)=>proto.vfs_read_small_file(path,size),
          readBatch:(files,revision)=>proto.vfs_read_small_batch(files,revision,firmwareVersion),
          digestBatch:(files,revision)=>proto.vfs_digest_small_batch(files,revision,firmwareVersion),
          readLink:()=>proto.get_mtu_diagnostics(firmwareVersion),
          transport:()=>proto.get_transport_diagnostics()
        }});
      this.assert_session(generation);return {...result,firmwareVersion,applicationVersion:webVersion};
      } catch(error) {
        if(error?.testReport)error.testReport={...error.testReport,firmwareVersion,applicationVersion:webVersion};
        throw error;
      }
    },
    readGroupCopyProfile() {
      return proto.group_copy_profile(this.firmwareVersion);
    },
    setGroupCopyStrategy(mode) {
      if (mode !== 0 && mode !== 1) throw new Error('Invalid group copy mode');
      return proto.group_copy_profile(this.firmwareVersion, mode);
    },
    open_lcd_test_report(report) {
      if (!report || this.diagnosticsSaving || this.diagnosticsCopying) return;
      this.diagnosticsContainsFiles=false;
      this.diagnosticsJson=JSON.stringify(report,null,2); this.diagnosticsFilename=report.kind==='lcd-small-read-comparison'?'Allmiibo-LCD-App670-Kurzvergleich.json':'Allmiibo-LCD-Test1.json';
      this.diagnosticsStatus='info.diagnosticReady'; this.diagnosticsDialog=true;
    },
    async read_all_diagnostics() {
      if (!this.connected || this.busy || this.upload_diag_visible || this.diagnosticsBusy) return;
      const generation=this.sessionGeneration;
      this.fullDiagnosticBusy = true;
      this.storageLayoutBytes = null;
      this.fullDiagnosticSnapshot = null;
      this.fullDiagnosticInterrupted = false;
      const startedAt = performance.now();
      this.readClock = startedAt;
      const includeMenu = supportsMenuDiagnostics(this.firmwareVersion);
      const includeFlash = supportsFlashDiagnostics(this.firmwareVersion);
      const includeBuild = Boolean(buildDiagnosticBoard(this.firmwareVersion));
      const includeStagedGroupProfile = supportsStagedGroupProfile(this.firmwareVersion);
      const includeGroupCopyProfile = supportsGroupCopyProfile(this.firmwareVersion);
      const includeWriteProfile = supportsWriteProfileDiagnostics(this.firmwareVersion);
      this.flashInfo = null; this.flashState = 'unknown';
      this.fullDiagnosticProgress = { completed: 0, total: diagnosticSectionKeys(includeMenu, includeFlash, includeBuild, includeWriteProfile, includeStagedGroupProfile, includeGroupCopyProfile).length, startedAt, updatedAt: startedAt, sections: {} };
      this.runtimeInfo=null; this.runtimeState='loading'; this.bootInfo=null; this.bootState='loading'; this.lastDfuReference=dfuReference(null, Date.now(), this.firmwareVersion);
      this.powerInfo=null; this.powerState='loading'; this.driveInfo=[];
      const guard=()=>this.session_current(generation) && !this.disconnecting;
      const read=fn=>async()=>{
        this.assert_session(generation);
        try { const value=await fn(); this.assert_session(generation); return value; }
        catch(error) {
          const code=error?.code || proto.get_transport_diagnostics?.()?.lastErrorCode || 'DIAGNOSTIC_FAILED';
          throw Object.assign(new Error('Diagnostic read failed.'), {code});
        }
      };
      try {
        const snapshot=await collectDiagnosticSnapshot({isCurrent:guard,
          readers:{
            runtime:read(()=>proto.get_runtime_diagnostics?.(this.firmwareVersion)), boot:read(()=>proto.get_boot_diagnostics?.()),
            power:read(()=>proto.get_power_diagnostics?.(this.firmwareVersion)), startup:read(()=>proto.get_startup_diagnostics?.(this.firmwareVersion)),
            drives:read(async()=>normalizeDrives(this.checked(await proto.vfs_get_drive_list('diagnosticSnapshot')))),
            storage:read(async()=>{
              const recovery=supportsStorageRecoveryDiagnostics(this.firmwareVersion) ? await this.refresh_recovery_status(generation) : undefined;
              const response=await proto.vfs_storage_info_extended('E'); this.assert_session(generation);
              if(response?.status===255) return null;
              const info=this.checked(response);
              let layout=null;
              if(info.backend===3) {
                const result=await proto.vfs_storage_layout('E'); this.assert_session(generation);
                if(result?.status!==255) layout=this.checked(result);
              }
              if (info.backend===3 && supportsStorageGcDiagnostics(this.firmwareVersion)) {
                const cleanup=await proto.get_storage_gc_diagnostics(this.firmwareVersion); this.assert_session(generation);
                return {info,layout,cleanup,...(recovery!==undefined?{recovery}: {})};
              }
              return {info,layout,...(recovery!==undefined?{recovery}: {})};
            }),
            mtu:read(()=>proto.get_mtu_diagnostics?.(this.firmwareVersion)), ui:read(()=>proto.get_ui_diagnostics?.()),
            ...(includeBuild ? {build:read(()=>proto.get_lcd_build_diagnostics(this.firmwareVersion))} : {}),
            ...(includeStagedGroupProfile ? {stagedGroupProfile:read(()=>proto.get_staged_group_profile?.(this.firmwareVersion))} : {}),
            ...(includeGroupCopyProfile ? {groupCopyProfile:read(()=>proto.group_copy_profile(this.firmwareVersion))} : {}),
            ...(includeWriteProfile ? {writeProfile:read(()=>proto.get_storage_write_profile?.(this.firmwareVersion))} : {}),
            ...(includeFlash ? {flash:read(()=>proto.get_flash_diagnostics(this.firmwareVersion))} : {}),
            ...(includeMenu ? {menu:read(()=>proto.get_menu_diagnostics(this.firmwareVersion))} : {})
          },
          onProgress: ({ key, index, section }) => {
            if (!guard()) return;
            const progress = this.fullDiagnosticProgress;
            this.fullDiagnosticProgress = { ...progress, completed: index, updatedAt: performance.now(), sections: { ...progress.sections, [key]: section } };
          }
        });
        this.assert_session(generation); this.fullDiagnosticSnapshot=snapshot;
        this.storageLayoutBytes = snapshot.sections.storage.data?.layout?.flashBytes ?? null;
        this.flashInfo = snapshot.sections.flash?.data || null;
        this.flashState = snapshot.sections.flash?.state || 'unavailable';
        for(const key of ['runtime','boot','power']) {
          this[key+'Info']=snapshot.sections[key].data; this[key+'State']=snapshot.sections[key].state;
        }
        if(this.powerInfo)this.observe_power_freshness(this.powerInfo);
        this.lastDfuReference=dfuReference(this.bootInfo, Date.now(), this.firmwareVersion);
        this.driveInfo=snapshot.sections.drives.data || []; this.refresh_local_metrics();
      } catch(error) {
        if(guard()) {
          this.fullDiagnosticInterrupted = true;
          this.runtimeState='failed'; this.bootState='failed'; this.powerState='failed';
          this.show_transfer_error(error);
        }
      } finally {
        if(generation===this.sessionGeneration) {this.fullDiagnosticBusy=false;this.fullDiagnosticProgress=null;}
      }
    },
    save_transfer_measurement() {
      if(this.lastTransfer?.measurement?.scope!=='completed-browser-folder-sync')return;
      try {
        const csv=syncTransferObservationCsv(this.lastTransfer.measurement,{locale:this.language});
        saveBlob(new Blob([csv],{type:'text/csv;charset=utf-8'}),'Allmiibo_Uploadmessung.csv');
      } catch(error) {this.show_transfer_error(error);}
    },
    save_diagnostics() {
      if (this.diagnosticsBusy || this.fullDiagnosticBusy) return;
      this.refresh_local_metrics();
      const baseReport = createDiagnostics({ firmwareVersion: this.firmwareVersion, connected: this.connected,
        browser: { secureContext: window.isSecureContext, webBluetooth: typeof navigator.bluetooth?.requestDevice === 'function' },
        transport: this.transportInfo, drives: this.driveInfo, history: this.transferHistory, comparisons:this.comparisonHistory, runtime:this.runtimeInfo, boot:this.bootInfo, power:this.powerInfo,
        uploadSelection:this.lastUploadSelection,uploadGroupPolicy:this.uploadGroupPolicy });
      const report=this.fullDiagnosticSnapshot ? createCombinedDiagnosticReport({baseReport,snapshot:this.fullDiagnosticSnapshot}) : baseReport;
      if (this.connected && this.flashInfo) report.flash = this.flashInfo;
      if(this.connected && this.powerInfo && this.powerFreshness)report.powerFreshness=this.powerFreshness;
      if (this.connected && firmwareBoard(this.firmwareVersion) !== 'OLED' && this.batteryLabelConfirmed) report.batteryLabel = batteryLabelReport();
      const displayBuild = this.connected && displayBuildReference(this.firmwareVersion);
      if (displayBuild) report.displayDriverReference = displayBuild;
      this.diagnosticsContainsFiles=false;
      this.diagnosticsJson = JSON.stringify(report, null, 2) + '\n';
      this.diagnosticsFilename = this.report_filename(false);
      this.diagnosticsStatus = 'info.diagnosticReady';
      this.diagnosticsDialog = true;
    },
    async save_diagnostic_file() {
      if (this.diagnosticsBusy || !this.diagnosticsJson) return;
      this.diagnosticsSaving = true; this.diagnosticsStatus = 'info.diagnosticSaving';
      try {
        // Calling the helper before any await retains this explicit click's
        // activation. Unsupported/cancelled never trigger a hidden download.
        const result = await saveBlobWithPicker(new Blob([this.diagnosticsJson], {type:'application/json'}), this.diagnosticsFilename,
          {types:[{description:this.$t('info.diagnosticJsonFile'),accept:{'application/json':['.json']}}]});
        this.diagnosticsStatus = result?.status === 'saved' ? 'info.diagnosticSaved'
          : result?.status === 'cancelled' ? 'info.diagnosticCancelled'
          : result?.status === 'unsupported' ? 'info.diagnosticPickerUnavailable' : 'info.diagnosticSaveFailed';
      } catch (_) { this.diagnosticsStatus = 'info.diagnosticSaveFailed'; }
      finally { this.diagnosticsSaving = false; }
    },
    select_diagnostic_text() {
      const field = this.$refs.diagnosticsText;
      if (typeof field?.select !== 'function') return false;
      try { field.focus?.(); field.select(); return true; }
      catch (_) { return false; }
    },
    select_diagnostics() {
      if (this.diagnosticsBusy || !this.diagnosticsJson) return;
      this.diagnosticsStatus = this.select_diagnostic_text() ? 'info.diagnosticSelected' : 'info.diagnosticCopyFailed';
    },
    async copy_diagnostics() {
      if (this.diagnosticsBusy || !this.diagnosticsJson) return;
      this.diagnosticsCopying = true;
      try {
        if (typeof navigator === 'undefined' || typeof navigator.clipboard?.writeText !== 'function') throw new Error('Clipboard unavailable');
        await navigator.clipboard.writeText(this.diagnosticsJson);
        this.diagnosticsStatus = 'info.diagnosticCopied';
      } catch (_) {
        this.diagnosticsStatus = this.select_diagnostic_text() ? 'info.diagnosticSelected' : 'info.diagnosticCopyFailed';
      } finally { this.diagnosticsCopying = false; }
    },
    download_diagnostics() {
      if (this.diagnosticsBusy || !this.diagnosticsJson) return;
      try {
        saveBlob(new Blob([this.diagnosticsJson], {type:'application/json'}), this.diagnosticsFilename);
        this.diagnosticsStatus = 'info.diagnosticDownloadRequested';
      } catch (_) { this.diagnosticsStatus = 'info.diagnosticDownloadFailed'; }
    },
    save_last_download() {
      if (!this.lastDownload) return;
      try { saveBlob(this.lastDownload.blob, this.lastDownload.filename); }
      catch (error) { this.show_transfer_error(error); }
    },
    toggle_preview() {
      if (this.connected || this.connecting || this.busy) return;
      this.close_preview_selection();
      this.demoMode = !this.demoMode;
      this.current_dir = '';
      this.tableData = this.demoMode ? Array.from({ length: 245 }, (_, index) => ({
        name: '',
        type: index % 25 === 0 ? 'DIR' : 'REG', sizeBytes: index % 25 === 0 ? 0 : 540,
        size: index % 25 === 0 ? '' : '540 B', notes: ''
      })) : [];
      if(this.demoMode){
        // Public catalogue identities only, never fabricated tag bytes.
        const examples=[{name:'Mario',head:0,tail:2},{name:'Link',head:0x01000000,tail:0x00040002}];
        for(let i=0;i<examples.length;i++)this.tableData[i+1]={name:`0${i+1}-Demo-${examples[i].name}.bin`,type:'REG',sizeBytes:540,size:'540 B',notes:'',demoFigure:true,metadataValid:true,flags:{},amiibo:{head:examples[i].head,tail:examples[i].tail}};
        this.refresh_listing_language();
      }
      this.on_filter_change();
    },
    on_filter_change() { this.page = 1; this.table_selection = []; },
    select_file_entry(row, selected) {
      if (!this.connected || this.busy || row.type === 'DRIVE' || !this.tableData.includes(row)) return;
      if (selected && !this.table_selection.includes(row)) this.table_selection.push(row);
      if (!selected) this.table_selection = this.table_selection.filter(entry => entry !== row);
    },
    select_file_page(selected) {
      if (!this.connected || this.busy) return;
      if (selected) {
        this.table_selection.push(...this.selectablePageRows.filter(row => !this.selectedRows.has(row)));
      } else {
        const pageRows = new Set(this.selectablePageRows);
        this.table_selection = this.table_selection.filter(row => !pageRows.has(row));
      }
    },
    toggle_file_sort(prop) {
      this.on_sort_change({ prop, order: prop === this.sortKey && this.sortOrder === 'ascending' ? 'descending' : 'ascending' });
    },
    reset_filters() { this.searchQuery=''; this.typeFilter='all'; this.on_filter_change(); },
    on_sort_change({ prop, order }) {
      this.sortKey = ['name', 'size', 'type', 'notes'].includes(prop) ? prop : 'name';
      this.sortOrder = order === 'descending' ? order : 'ascending'; this.on_filter_change();
    },
    change_page(page) {
      if (this.busy) return;
      this.page = Math.max(1, Math.min(page, this.pageCount));
    },
    async ask_dialog(action) {
      const generation = this.sessionGeneration;
      if (this.dialogPending) throw new Error(this.$t('transfer.busy'));
      this.dialogPending = true;
      try { return await action(); }
      finally { if (generation === this.sessionGeneration) this.dialogPending = false; }
    },
    assert_session(generation) { if (!this.session_current(generation)) throw Object.assign(new Error(this.$t('tools.sessionChanged')), {code:'SESSION_CHANGED'}); },
    read_device_file(path, options = {}) {
      return new Promise((resolve, reject) => {
        try { proto.vfs_helper_read_file(path, resolve, reject, undefined, options); }
        catch (error) { reject(error); }
      });
    },
    refresh_backup_checkpoint() {
      this.backupResumeInfo = this._backupCheckpoint?.summary() || null;
    },
    stored_backup_problem(error) {
      return ({ STORED_BACKUP_QUOTA:'storeQuota', STORED_BACKUP_CHANGED:'storeChanged', STORED_BACKUP_BUSY:'storeBusy',
        BACKUP_CHECKPOINT_IDENTITY:'storeReconnect', STORED_BACKUP_CORRUPT:'storeInvalid' })[error?.code] || 'storeUnavailable';
    },
    async refresh_stored_backup(keepError = false) {
      this.storedBusy = true;
      try {
        const {inspectStoredBackup} = await import('./lib/stored-backup.js');
        this.storedHead = await inspectStoredBackup();
        if (!keepError) this.storedError = '';
      } catch (error) { this.storedHead = null; this.storedError = this.stored_backup_problem(error); }
      finally { this.storedBusy = false; }
    },
    async toggle_stored_backup(enabled, userGesture = true) {
      this.storeBackup = enabled;
      this.storedError = ''; this.persistStatus = '';
      try { if (userGesture) this.storage()?.setItem('allmiibo-folder-checkpoint-enabled', enabled ? '1' : '0'); } catch { /* optional preference */ }
      if (!enabled) { this.storedHead = null; return; }
      this.storedBusy = true;
      try {
        const policy = navigator.storage;
        if (policy?.persisted && await policy.persisted()) this.persistStatus = 'storeGranted';
        else if (userGesture && policy?.persist) this.persistStatus = await policy.persist() ? 'storeGranted' : 'storeNotGranted';
        else this.persistStatus = policy?.persisted ? 'storeNotGranted' : 'storePolicyUnknown';
      } catch { this.persistStatus = 'storePolicyUnknown'; }
      await this.refresh_stored_backup();
    },
    async discard_stored_backup() {
      if (!this.storedHead || this.busy || this.storedBusy) return;
      const expected = this.storedHead;
      try { await this.ask_dialog(() => this.$confirm(this.$t('workflow.storeDiscardConfirm'), this.$t('workflow.discard'), this.confirm_options())); }
      catch { return; }
      this.storedBusy = true; this.storedError = '';
      try {
        const {discardStoredBackup} = await import('./lib/stored-backup.js');
        await discardStoredBackup(expected);
      } catch (error) { this.storedError = this.stored_backup_problem(error); }
      await this.refresh_stored_backup(true);
    },
    discard_backup_checkpoint() {
      if (this.busy || this.backupResumeInfo?.busy) return;
      this._backupCheckpoint?.clear(); this._backupCheckpoint = null; this.backupResumeInfo = null;
    },
    async open_backup_drive(label) {
      if (!this.connected || this.current_dir || this.busy || this.disconnecting || this.upload_diag_visible ||
          !this.availableBackupDrives.some(drive => drive.label === label)) return;
      const generation = this.sessionGeneration, root = label + ':/';
      this.reset_filters();
      this.current_dir = root;
      await this.reload_folder();
      if (this.session_current(generation) && this.current_dir === root && this.listingError) {
        // A successful drive refresh must not erase the failed folder opening.
        this.backupDriveOpenError = true;
        await this.reload_drive();
      }
    },
    set_backup_export_options(options) { this._backupExportOptions = options; },
    async on_backup(resume = false) {
      if (this.backupReferenceLoading) return;
      if (!this.connected || this.busy || this.disconnecting || this.upload_diag_visible) return;
      const recoveryMode=this.deviceWriteBlocked;
      const selectedEntries = resume === 'selection' ? this.table_selection.map(row => ({name:row.name, type:row.type === 'REG' ? 0 : 1})) : undefined;
      if (selectedEntries && (recoveryMode || !selectedEntries.length)) return;
      if (recoveryMode && (this.recoveryBackupBlocked || resume===true || resume==='stored')) {
        this.show_transfer_error(Object.assign(new Error('Recovery backup is not available.'),{code:'RECOVERY_UNAVAILABLE'})); return;
      }
      const persistent = !selectedEntries && !recoveryMode && this.storeBackup && resume !== true;
      if (persistent && (this.storedBusy || (resume === 'stored' ? !this.storedBackupMatches : !!this.storedHead || !!this.storedError))) return;
      const expected = resume === 'stored' ? this.storedHead : null;
      const rootPath = recoveryMode ? 'E:/' : resume === true ? this.backupResumeInfo?.rootPath : this.current_dir;
      if (!rootPath) return;
      const generation = this.sessionGeneration;
      if (this.backupResumeInfo?.busy) return;
      const deviceKey = pixl.get_device_key?.();
      if (!deviceKey) { this.show_transfer_error(new Error(this.$t('info.syncIdentity'))); return; }
      if (!persistent && resume === true && !this._backupCheckpoint) return;
      if (!selectedEntries && !recoveryMode && !persistent && resume !== true && this.backupResumeInfo?.files) {
        try { await this.ask_dialog(() => this.$confirm(this.$t('workflow.discardConfirm'), this.$t('tools.backup'), this.confirm_options())); }
        catch(error) { this.show_transfer_error(error); return; }
        if (!this.session_current(generation) || this.busy) return;
      }
      let checkpointState = selectedEntries || persistent || recoveryMode ? undefined : this._backupCheckpoint;
      if (persistent) this.storedError = '';
      // A previous ZIP remains downloadable if this attempt is interrupted.
      if (this.lastBackup) this.lastBackup.sessionGeneration = null;
      this.backingUp = true; this.cancellingBackup = false; this._backupCompletedGeneration = null;
      const controller = new AbortController(); this._backupController = controller;
      this.set_transfer({ phase: 'listing', path: rootPath, done: 0, total: null });
      try {
        const { createBackup, createBackupCheckpoint } = await loadBackupTools();
        this.assert_session(generation);
        if (controller.signal.aborted) return;
        const context = {rootPath, deviceKey, firmwareVersion:this.firmwareVersion, preserveLegacyNames:true};
        if (!selectedEntries && !recoveryMode && !persistent && resume !== true) {
          const freshCheckpoint = createBackupCheckpoint(context);
          this._backupCheckpoint?.clear();
          this.backupResumeInfo = null;
          checkpointState = this._backupCheckpoint = freshCheckpoint;
        }
        // Read only at the operation boundaries; never inject diagnostic commands
        // into listing, file reads, verification or archive creation.
        const linkReader=supportsLinkDiagnostics(context.firmwareVersion) ? () => proto.get_mtu_diagnostics(context.firmwareVersion) : undefined;
        const before=linkReader ? await captureTransferLink({read:linkReader,isCurrent:()=>this.session_current(generation)})
          : {state:'unavailable',observedAt:new Date().toISOString(),data:null,errorCode:null};
        this.assert_session(generation); if (controller.signal.aborted) return;
        const measuredStartedAt=new Date().toISOString();
        const run = storedBackup => createBackup({ ...context, ...this._backupExportOptions, ...(selectedEntries ? { selectedEntries, previousArchive:undefined } : {}), ...(recoveryMode?{rootPath:'E:/',previousArchive:undefined}:{}), exporterVersion: webVersion, progressIntervalMs: 100, readTransportStats: proto.get_transport_diagnostics, checkpointState, storedBackup, signal: controller.signal,
          readStorageRecovery: recoveryMode ? async()=>{
            this.assert_session(generation);
            const state=await this.refresh_recovery_status(generation);
            this.assert_session(generation); return requireRecoveryBackup(state);
          } : undefined,
          readRawMetadata: recoveryMode ? async path=>{
            this.assert_session(generation);
            const bytes=this.checked(await proto.vfs_read_raw_meta(path));
            this.assert_session(generation); return bytes;
          } : undefined,
          readStorageRevision: async () => {
            this.assert_session(generation);
            const revision = await proto.vfs_small_create_revision(this.firmwareVersion);
            this.assert_session(generation); return revision;
          },
          readDirectory: async path => {
            this.assert_session(generation);
            const entries = this.checked(await proto.vfs_read_folder(path));
            this.assert_session(generation); return entries;
          },
          readFileDigest: async (path, size) => {
            this.assert_session(generation);
            const digest = await proto.vfs_backup_digest(path, size, this.firmwareVersion);
            this.assert_session(generation); return digest;
          },
          readFilesBatch: typeof proto.vfs_read_small_batch === 'function' ? async (files, {revision}) => {
            this.assert_session(generation);
            const result = await proto.vfs_read_small_batch(files, revision, context.firmwareVersion);
            this.assert_session(generation); return result;
          } : undefined,
          readFileDigestsBatch: typeof proto.vfs_digest_small_batch === 'function' ? async (files, {revision}) => {
            this.assert_session(generation);
            const result = await proto.vfs_digest_small_batch(files, revision, context.firmwareVersion);
            this.assert_session(generation); return result;
          } : undefined,
          readFile: async (path, options) => {
            this.assert_session(generation);
            const bytes = await this.read_device_file(path, { max_bytes: options.maxBytes, exact_size: options.maxBytes, firmware_version: this.firmwareVersion, progress_cb: options.onProgress });
            this.assert_session(generation); return bytes;
          },
          onProgress: progress => {
            if (this.session_current(generation)) { this.set_transfer({ phase: progress.phase, path: progress.path, done: progress.bytesDone, total: progress.phase === 'reading' || progress.phase === 'complete' ? progress.bytesTotal : null, complete: progress.phase === 'complete',
              timing:progress.timing, foldersListed:progress.foldersListed,
              filesDone:Number.isSafeInteger(progress.filesDone)?progress.filesDone:null,filesTotal:Number.isSafeInteger(progress.filesTotal)?progress.filesTotal:null }); this.refresh_backup_checkpoint(); }
          }
        });
        const result = persistent ? await (await import('./lib/stored-backup.js')).withStoredBackup(context, expected, run) : await run();
        this.assert_session(generation); this.lastBackup = { ...result, sessionGeneration: generation, savedConfirmed: false, downloadRequested: false, saving: false, saveStatus: '' };
        if (result.storedCompletionError) this.storedError = this.stored_backup_problem(result.storedCompletionError);
        const measuredCompletedAt=new Date().toISOString();
        this._backupCompletedGeneration=generation;
        const receipt=this.remember_transfer('backup', 'success', result.manifest.bytes || 0);
        const after=linkReader ? await captureTransferLink({read:linkReader,isCurrent:()=>this.session_current(generation)})
          : {state:'unavailable',observedAt:new Date().toISOString(),data:null,errorCode:null};
        if (!this.session_current(generation)) return; // Keep the completed ZIP, never attach to a replacement connection.
        const measurement=createBackupTransferObservation({manifest:result.manifest,profile:result.profile,
          startedAt:measuredStartedAt,completedAt:measuredCompletedAt,before,after});
        if (measurement) receipt.measurement=measurement;
        // Keep the archive in memory until the user's explicit Save click.
        // This preserves browser activation and allows a cancelled save to retry.
        this.$message({ type: 'success', message: this.$t('tools.backupReady', { files: result.manifest.files }) });
      } catch (error) {
        if (this.session_current(generation)) {
          this.remember_transfer('backup', controller.signal.aborted ? 'cancelled' : 'failed', this.transfer?.done || 0,false,null,transferFailure(error,'backup'));
          if (!controller.signal.aborted) {
            if (persistent && (error?.code?.startsWith('STORED_BACKUP_') || error?.code === 'BACKUP_CHECKPOINT_IDENTITY')) this.storedError = this.stored_backup_problem(error);
            else this.show_transfer_error(error);
          }
        }
      } finally {
        if (this._backupController === controller) this._backupController = null;
        if (this._backupCompletedGeneration === generation) this._backupCompletedGeneration = null;
        if (persistent) await this.refresh_stored_backup(true);
        else if (this._backupCheckpoint === checkpointState) this.refresh_backup_checkpoint();
        if (generation === this.sessionGeneration) { this.backingUp = false; this.cancellingBackup = false; this.set_transfer(null); }
      }
    },
    async save_last_backup() {
      const archive = this.lastBackup;
      if (!archive || archive.saving) return;
      archive.saving = true; archive.saveStatus = '';
      try {
        if (typeof globalThis.showSaveFilePicker === 'function') {
          // The explicit click opens the picker before any asynchronous work.
          const result = await saveBlobWithPicker(archive.blob, archive.filename,
            { types: [{ description: this.$t('tools.backupZipFile'), accept: { 'application/zip': ['.zip'] } }] });
          if (result?.status === 'saved') { archive.savedConfirmed = true; archive.saveStatus = 'saved'; }
          else if (result?.status === 'cancelled') archive.saveStatus = 'cancelled';
          // No hidden second download after a cancelled/unavailable picker.
        } else {
          saveBlob(archive.blob, archive.filename);
          // An anchor click cannot tell whether the browser finished or the user
          // cancelled the download. Keep unload protection until confirmation.
          archive.downloadRequested = true;
        }
      } catch (error) { this.show_transfer_error(error); }
      finally { archive.saving = false; }
    },
    confirm_backup_saved() {
      if (this.lastBackup?.downloadRequested && !this.lastBackup.saving) this.lastBackup.savedConfirmed = true;
    },
    cancel_transfer() {
      if (this.zipBusy) { this.workflowCancelling=true; this.zipStatus=this.$t('info.finishingCommit'); this._zipController?.abort(); }
      else if (this.syncing) this.cancel_sync();
      else if (this.backingUp) { this.cancellingBackup = true; this._backupController?.abort(); }
      else if (this.pendingUploads && this.safeUploads) {
        this.cancellingUploads = true; this._cancelUploadGeneration = this.sessionGeneration;
        this._uploadController?.abort();
      }
      else if (this.pendingUploads || this.pendingDownloads) {
        this._disconnectIntent = { generation: this.sessionGeneration, reason: 'cancelled' };
        pixl.disconnect({ immediate: true });
      }
    },
    on_before_unload(event) { if (this.busy || this.jobAuditUnsaved || this.captureUnsaved || this.unsavedUploadOutcome || this.syncResume || this.backupResumeInfo?.files || (this.lastBackup && (!this.lastBackup.savedConfirmed || this.lastBackup.saving))) { event.preventDefault(); event.returnValue = ''; } },
    storage() { try { return window.localStorage; } catch (_) { return null; } },
    checked(response) {
      if (!response || response.status !== 0) throw new Error(this.$t('transfer.deviceerror') + ': ' + (response?.status ?? '?'));
      return response.data;
    },
    session_current(generation) { return this.connected && generation === this.sessionGeneration; },
    confirm_options() { return { confirmButtonText: this.$t('btn.ok'), cancelButtonText: this.$t('btn.cancel'), type: 'warning' }; },
    async mutate(action) {
      if (this.reject_device_write()) return;
      if (!this.connected || this.busy) return;
      const generation = this.sessionGeneration; this.mutating = true;
      try { await action(generation); }
      catch (error) { if (this.session_current(generation)) this.show_transfer_error(error); }
      finally { if (generation === this.sessionGeneration) this.mutating = false; }
    },
    file_name_button(name) {
      return Array.from(this.$refs.fileWorkspace?.querySelectorAll?.('[data-file-name]') || [])
        .find(button => button.getAttribute('data-file-name') === name);
    },
    async on_row_command(command, row, trigger) {
      const handlers = { remove: this.on_row_btn_remove, rename: this.on_row_btn_rename, meta: this.on_row_btn_meta, format: this.on_row_btn_format };
      if (!handlers[command] || !this.connected || this.busy) return;
      const opener = trigger || this.file_name_button(row.name)?.closest('tr')?.querySelector('.row-menu');
      const generation = this.sessionGeneration, directory = this.current_dir;
      const restore = () => {
        if (!this.session_current(generation) || this.current_dir !== directory || this.activeWorkspace !== 'files') return;
        const focus = document.activeElement;
        if (focus !== document.body && !focus?.closest('.el-overlay, [role=menu]')) return;
        const target = opener?.isConnected && !opener.disabled ? opener : this.$refs.fileWorkspace;
        target?.focus({ preventScroll: true });
      };
      await handlers[command](0, row);
      if (command === 'meta' && this.meta_diag_visible) this._propertiesReturnFocus = restore;
      else await this.$nextTick(restore);
    },
    restore_properties_trigger() {
      this._propertiesReturnFocus?.();
      this._propertiesReturnFocus = null;
    },
    before_upload_remove(file) {
      if (file.status !== 'uploading' && file.status !== 'ready') return true;
      this.$message({ type: 'warning', message: this.$t('transfer.busy') }); return false;
    },
    sort_table_row_size(a, b) { return (a.sizeBytes || 0) - (b.sizeBytes || 0); },
    show_transfer_error(error) {
      if (error === 'cancel' || error === 'close') return;
      if (error?.code==='RECOVERY_READ_ONLY' || error?.code==='RECOVERY_UNAVAILABLE') {
        this.$message({type:'error',message:this.recoveryNotice || (this.language.startsWith('de') ? 'Recovery: Schreiben ist gesperrt. Zum Sichern muss E: lesbar geöffnet sein; den Status unter Diagnose erneut lesen.' : 'Recovery: writes are blocked. E: must be mounted for reading to create a backup; read its status again under Diagnostics.')}); return;
      }
      const known = { SYNC_STALE:'syncStale', SYNC_CHANGED:'syncStale', SYNC_LOCAL_CHANGED:'syncLocalChanged', SYNC_COLLISION:'syncCollision', NAME_PORTABLE:'namePortable', NAME_NORMALIZATION:'nameNormalization', NAME_LIMIT:'nameLimit', PATH_LIMIT:'pathLimit', PATH_RESERVED:'pathReserved', UPLOAD_PARENT:'uploadParent', UPLOAD_READONLY:'READONLY', BACKUP_CHECKPOINT_IDENTITY:'checkpointIdentity', BACKUP_CHECKPOINT_BUSY:'checkpointBusy', ZIP_STALE:'zipStale', ZIP_CHANGED:'zipStale', ZIP_LIMIT:'zipLimit', ZIP_CRC:'zipIntegrity', ZIP_HASH:'zipIntegrity', ZIP_STRUCTURE:'zipIntegrity', ZIP_FORMAT:'zipIntegrity', ZIP_MANIFEST:'zipIntegrity', ZIP_PATH:'zipPath', ZIP_COLLISION:'zipPath' };
      const message = Object.hasOwn(known, error?.code) ? this.$t('workflow.' + known[error.code], error.details || {}) : error?.message || String(error);
      this.$message({ type: 'error', message });
    },
    async perform_mode_step(source, target, step, signal) {
      const expected = nextModeStep(this.currentBluetoothMode, target, this.modeSwitchBlocked, this.modeRemoteFileHandoff);
      if (signal?.aborted || !this.bluetoothModeGuideVisible || source !== this.currentBluetoothMode || step !== expected) return 'changed';
      if (expected === 'choose' || expected === 'blocked' || (source === 'files' && fileTransportBusy(proto.get_transport_diagnostics?.()))) return 'blocked';
      if (step === 'release') {
        if (source === 'files') {
          this._disconnectIntent = {generation:this.sessionGeneration,reason:'user-disconnect'};
          await pixl.disconnect();
        } else if (source === 'remote') {
          await this.$refs.modeRemote.disconnectForSwitch();
        } else {
          this.$refs.modeStream.stopStream('stopped');
        }
        return 'released';
      }
      if (step === 'handoff') {
        this.show_workspace('remote');
        await this.$nextTick();
        if (signal?.aborted || this.currentBluetoothMode !== 'remote' || this.modeSwitchBlocked || !this.modeRemoteFileHandoff) return 'changed';
        const remote = this.$refs.modeRemote;
        const cancel = () => remote.cancelFileRequest();
        signal?.addEventListener('abort',cancel,{once:true});
        try { await remote.press('files'); }
        finally { signal?.removeEventListener('abort',cancel); }
        if (signal?.aborted) return 'changed';
        if (!this.currentBluetoothMode && remote.notice === 'filesReady') return 'remoteReady';
        if (remote.fileExitToken) remote.$refs.stayInGame?.focus();
        return 'opened';
      }
      if (target === 'remote' && !source && this.$refs.modeRemote) this.$refs.modeRemote.protocol = 'de';
      this.show_workspace(target);
      return this.activeWorkspace === target ? 'opened' : 'changed';
    },
    on_remote_file_handoff(session) {
      if (this.connected || this.connecting || this.disconnecting || this.busy || this.streamActive) throw new Error('File connection is busy');
      if (this.demoMode) this.toggle_preview();
      const accepted = pixl.adopt_remote_connection(session);
      if (accepted) this.show_workspace('files');
      return accepted;
    },
    on_btn_ble_connect() {
      if (this.remoteActive || this.streamActive) return;
      if (this.disconnecting) return;
      if (this.connectionDisconnectLocked) { this.cancel_transfer(); return; }
      if (this.connected || this.connecting) {
        // Keep idle user disconnection distinct from interrupting device work.
        this._disconnectIntent = { generation: this.sessionGeneration, reason: this.busy ? 'cancelled' : 'user-disconnect' };
        pixl.disconnect();
      }
      else {
        this.collectionObservation=null;
        if (this.demoMode) this.toggle_preview();
        this.connecting = true; this.connBtnText = this.$t('conn.connecting'); pixl.connect();
      }
    },
    associate_battery_label(enabled) {
      if (firmwareBoard(this.firmwareVersion) === 'OLED') return;
      const binding = this._nicknameBinding;
      if (!binding || this.disconnecting || !this.session_current(binding.generation) || binding.id !== pixl.get_device_key?.()) return;
      try {
        setBatteryLabel(window.localStorage, binding.key, enabled);
        this.batteryLabelConfirmed = enabled; this.hardwareProfileError = false;
      } catch { this.hardwareProfileError = true; }
    },
    clear_device_nickname() {
      this.batteryLabelConfirmed = false; this.hardwareProfileError = false;
      this.flashInfo = null; this.flashState = 'unknown';
      this._nicknameBinding = null; this.deviceNickname = ''; this.nicknameDraft = '';
      this.nicknameReady = false; this.nicknameStatus = '';
    },
    async load_device_nickname() {
      this.clear_device_nickname();
      const generation = this.sessionGeneration, id = pixl.get_device_key?.();
      const current = () => this.session_current(generation) && pixl.get_device_key?.() === id;
      if (!id) { this.nicknameStatus = 'nicknameUnavailable'; return; }
      try {
        const key = await deviceNicknameStorageKey(id);
        if (!current()) return;
        if (!key) { this.nicknameStatus = 'nicknameUnavailable'; return; }
        const name = normalizeDeviceNickname(window.localStorage.getItem(key)) || '';
        this._nicknameBinding = {generation, id, key}; this.deviceNickname = name;
        this.nicknameDraft = name; this.nicknameReady = true;
        try { this.batteryLabelConfirmed = hasBatteryLabel(window.localStorage, key); }
        catch { this.hardwareProfileError = true; }
      } catch { if (current()) this.nicknameStatus = 'nicknameUnavailable'; }
    },
    save_device_nickname(remove = false) {
      const binding = this._nicknameBinding;
      if (!binding || this.disconnecting || !this.session_current(binding.generation) || binding.id !== pixl.get_device_key?.()) return;
      const name = remove ? '' : normalizeDeviceNickname(this.nicknameDraft);
      if (!remove && !name) { this.nicknameStatus = 'nicknameInvalid'; return; }
      try {
        if (remove) window.localStorage.removeItem(binding.key);
        else window.localStorage.setItem(binding.key, name);
        this.deviceNickname = name; this.nicknameDraft = name;
        this.nicknameStatus = remove ? 'nicknameRemoved' : 'nicknameSaved';
      } catch { this.nicknameStatus = 'nicknameUnavailable'; }
    },
    async on_ble_connected() {
      this.lastUploadSelection=null;
      this.recoveryStatus=null;
      this.backupDriveOpenError = false;
      this.collectionObservation=null;this.collectionReport=null;this.collectionStale=false;
      this.powerInfo=null; this.powerState='unknown';
      this.storageLayoutBytes = null;
      this.fullDiagnosticSnapshot=null;this.fullDiagnosticBusy=false;this.fullDiagnosticProgress=null;this.fullDiagnosticInterrupted=false;
      this.disconnecting = false;
      this.reset_figure_info(); this.meta_diag_visible = false;
      this.clear_dfu_attempt(); this.clear_migration_restart(); this._disconnectIntent = null;
      this.runtimeInfo=null; this.runtimeState='unknown';
      this.bootInfo=null; this.bootState='unknown';
      const generation = ++this.sessionGeneration;
      this.driveInfo = []; this.transferHistory = []; this.comparisonHistory=[]; this.syncComparison=null; this.infoLoading = false;
      this.lastDfuReference = '';
      this.connected = true; this.connecting = false; this.connBtnType = 'success';
      this.renameNotice = null;
      this.load_device_nickname();
      this.connBtnText = this.$t('conn.disconnect');
      this.$notify({ title: 'Allmiibo', type: 'success', message: this.$t('conn.consuccess'), duration: 5000 });
      try {
        const data = this.checked(await proto.get_version());
        if (!this.session_current(generation)) return;
        this.firmwareVersion = data.ver;
        if (supportsStorageRecoveryDiagnostics(data.ver)) {
          this.recoveryStatus=proto.get_storage_recovery_state();
          try { await this.refresh_recovery_status(generation); }
          catch(error) { if(this.session_current(generation)) this.show_transfer_error(Object.assign(error,{code:'RECOVERY_UNAVAILABLE'})); }
          if(!this.session_current(generation))return;
        }
        this.lastDfuReference = dfuReference(null, Date.now(), data.ver);
        this.version = this.$t('status.connected') + data.ver;
        if (data.ver.startsWith('2.0.0')) this.$alert(this.$t('oldfirm.message'), this.$t('oldfirm.title')).catch(() => {});
        await this.reload_drive();
        const pending = this._renameReadback;
        if (pending && pending.device === pixl.get_device_key() && this.session_current(generation) &&
            !this.busy && !this.listingError && !this.current_dir) {
          this.renameNotice = { dir: pending.dir, from: pending.from, to: pending.to, state: 'pending' };
          this.current_dir = pending.dir;
          await this.reload_folder();
        }
      } catch (error) { if (this.session_current(generation)) this.show_transfer_error(error); }
    },
    on_ble_disconnected() {
      this._interruptedCaptureController?.abort();
      this.recoveryStatus=null;
      this.renameNotice = this.renameNotice?.state === 'checking' || this.renameNotice?.state === 'pending'
        ? { ...this.renameNotice, state: 'pending' } : null;
      this.clear_device_nickname();
      if(this.collectionStale || this.collectionWriting || this.mutating || this.pendingUploads>0 || this.syncing || this.zipBusy || this.migrationBusy)this.collectionObservation=null;
      this.previewSelection=null;this.previewBusy=false;++this.previewSerial;
      this.searchBusy=false;this.collectionBusy=false;this.collectionWriting=false;this.collectionReport=null;this.collectionStale=false;
      this.powerInfo=null; this.powerState='unknown';
      this.storageLayoutBytes = null;
      this.fullDiagnosticSnapshot=null;this.fullDiagnosticBusy=false;this.fullDiagnosticProgress=null;this.fullDiagnosticInterrupted=false;
      this.disconnecting = pixl.get_connection_state?.() === 'disconnecting';
      this.reset_figure_info();
      const expectedDfu = this._disconnectIntent?.generation === this.sessionGeneration && this._disconnectIntent.reason === 'dfu';
      const expectedMigrationRestart = this._disconnectIntent?.generation === this.sessionGeneration && this._disconnectIntent.reason === 'migration-restart';
      const expectedIdleDisconnect = this._disconnectIntent?.generation === this.sessionGeneration && this._disconnectIntent.reason === 'user-disconnect';
      this.remember_interruption(); this.clear_dfu_attempt(); this.clear_migration_restart(); this._disconnectIntent = null;
      this.runtimeInfo=null; this.runtimeState='unknown';
      this.bootInfo=null; this.bootState='unknown';
      ++this.sessionGeneration; ++this.listingGeneration;
      this.driveInfo = []; this.infoLoading = false;
      Promise.resolve().then(() => this.refresh_local_metrics());
      this._uploadTail = Promise.resolve();
      this._backupController?.abort();
      this._uploadController?.abort(); this._uploadController = null; this.cancellingUploads = false;
      this.invalidate_sync(); this.invalidate_zip(); this.refresh_backup_checkpoint();
      this.backingUp = false; this.cancellingBackup = false; this.dialogPending = false; this.set_transfer(null);
      this.cancel_upload_drop();
      this.pendingUploads = 0; this.pendingDownloads = 0; this.upload_diag_visible = false;
      this.connecting = false; this.connected = false; this.mutating = false;
      this.meta_diag_visible = false; this.table_selection = []; this.firmwareVersion = "";
      this.connBtnType = "";
      this.connected = false;
      this.connBtnText = this.$t(this.disconnecting ? 'info.disconnecting' : 'conn.connect');
      this.version = "";
      this.table_loading = false; this.listingError = false; this.backupDriveOpenError = false;
      this.tableData = [];
      this.current_dir = "";
      this.$notify({
        title: 'Pixl.js',
        type: expectedDfu || expectedMigrationRestart || expectedIdleDisconnect ? 'info' : 'error',
        message: this.$t(expectedDfu ? 'info.dfuDisconnected' : expectedMigrationRestart ? 'info.migrationRestartDisconnected' : 'conn.disconnected'),
        duration: 5000
      });


    },
    on_ble_disconnect_complete() {
      this.disconnecting = false;
      this.connBtnText = this.$t(this.connected ? 'conn.disconnect' : this.connecting ? 'conn.connecting' : 'conn.connect');
    },
    on_ble_connect_error(error) {
      this.clear_device_nickname();
      this.collectionObservation=null;
      this.previewSelection=null;this.previewBusy=false;++this.previewSerial;
      this.searchBusy=false;this.collectionBusy=false;this.collectionWriting=false;this.collectionReport=null;this.collectionStale=false;
      this.powerInfo=null; this.powerState='unknown';
      this.storageLayoutBytes = null;
      this.fullDiagnosticSnapshot=null;this.fullDiagnosticBusy=false;this.fullDiagnosticProgress=null;this.fullDiagnosticInterrupted=false;
      this.disconnecting = pixl.get_connection_state?.() === 'disconnecting';
      this.reset_figure_info();
      this.remember_interruption(); this.clear_dfu_attempt(); this.clear_migration_restart(); this._disconnectIntent = null;
      this.runtimeInfo=null; this.runtimeState='unknown';
      this.bootInfo=null; this.bootState='unknown';
      ++this.sessionGeneration; ++this.listingGeneration;
      this.driveInfo = []; this.infoLoading = false;
      Promise.resolve().then(() => this.refresh_local_metrics());
      this._uploadTail = Promise.resolve();
      this._backupController?.abort();
      this._uploadController?.abort(); this._uploadController = null; this.cancellingUploads = false;
      this.invalidate_sync(); this.invalidate_zip(); this.refresh_backup_checkpoint();
      this.backingUp = false; this.cancellingBackup = false; this.dialogPending = false; this.set_transfer(null);
      this.cancel_upload_drop();
      this.pendingUploads = 0; this.pendingDownloads = 0; this.upload_diag_visible = false;
      this.connecting = false; this.connected = false; this.mutating = false;
      this.meta_diag_visible = false; this.table_selection = []; this.firmwareVersion = "";
      this.connBtnType = "";
      this.connBtnText = this.$t(this.disconnecting ? 'info.disconnecting' : 'conn.connect');
      this.version = "";
      this.table_loading = false; this.listingError = false; this.backupDriveOpenError = false;
      this.tableData = [];
      this.current_dir = "";
      this.$notify({
        title: 'Pixl.js',
        type: 'error',
        message: this.$t(error?.code === 'CONNECT_TIMEOUT' ? 'info.connectTimeout' : 'conn.connfailed'),
        duration: 5000
      });
    },

    async on_btn_enter_dfu() {
      if (this.reject_device_write()) return;
      if (!this.connected || this.busy) return;
      const generation = this.sessionGeneration;
      let attempt;
      try {
        const namedDevice = this._nicknameBinding?.id === pixl.get_device_key?.() && this.deviceNickname;
        const prompt = (namedDevice ? this.$t('info.nicknameDevice', {name:namedDevice}) + '. ' : '') + this.$t('dfumode.startconfirm');
        await this.ask_dialog(() => this.$confirm(prompt, this.$t('dfumode.title'), this.confirm_options()));
        if (!this.session_current(generation)) return;
        attempt = { generation, timer: null };
        this._dfuAttempt = attempt; this.enteringDfu = true;
        this._disconnectIntent = { generation, reason: 'dfu' };
        attempt.timer = setTimeout(() => {
          if (this._dfuAttempt !== attempt || !this.session_current(generation)) return;
          this.show_transfer_error(new Error(this.$t('info.dfuTimeout')));
          // End this transport before unlocking controls. A late acknowledgement
          // must not race with a new file operation or a replacement session.
          pixl.disconnect({ immediate: true }); this.clear_dfu_attempt(attempt);
        }, 15000);
        this.checked(await proto.enter_dfu());
        if (this._dfuAttempt !== attempt || !this.session_current(generation)) return;
        // The acknowledgement confirms the command, not a bootloader connection
        // or a completed firmware update. The bundled DFU page is a separate link.
        this.$message({ type: 'info', message: this.$t('dfumode.commandaccepted') });
      } catch (error) {
        if (generation !== this.sessionGeneration) return;
        this.clear_dfu_attempt(attempt);
        if (this._disconnectIntent?.generation === generation) this._disconnectIntent = null;
        this.show_transfer_error(error);
      }
    },

    on_btn_up() {
      if (this.btn_disabled()) return;
      this.reset_filters();
      var drive = this.current_dir.substring(0, 2); //E:
      var path = this.current_dir.substring(2);

      if (path == '/') { // root
        this.current_dir = "";
        return this.reload_drive();
      } else {
        var idx = path.lastIndexOf('/');
        if (idx == 0) {
          this.current_dir = drive + "/";
        } else {
          this.current_dir = drive + path.substring(0, idx);
        }

        return this.reload_folder();
      }
    },

    on_btn_refresh() {
      if (!this.connected || this.busy) return;
      return this.refresh_current();
    },

    refresh_current() {
      if (this.current_dir == '') {
        return this.reload_drive();
      } else {
        return this.reload_folder();
      }
    },

    async on_btn_new_folder() {
      if (this.reject_device_write()) return;
      if (this.btn_disabled()) return;
      const dir = this.current_dir, generation = this.sessionGeneration;
      try {
        const { value } = await this.ask_dialog(() => this.$prompt(this.$t('newfolder.message'), this.$t('newfolder.title'), { ...this.confirm_options(), inputValue: '' }));
        if (!value || !this.session_current(generation)) return;
        await this.mutate(async () => {
          await this.assert_new_entry_available(dir,value,generation);
          this.checked(await proto.vfs_create_folder(this.new_entry_path(dir, value)));
          if (this.session_current(generation)) await this.refresh_current();
        });
      } catch (error) { this.show_transfer_error(error); }
    },

    on_btn_upload() {
      if (this.reject_device_write()) return;
      if (this.btn_disabled()) return;
      this.cancel_upload_drop(); this.fastUploadStatus = '';
      this.upload_diag_visible = true;
    },

    async on_btn_remove() {
      if (this.reject_device_write()) return;
      if (this.btn_disabled() || !this.table_selection.length) return;
      const dir = this.current_dir, generation = this.sessionGeneration;
      const rows = this.table_selection.filter(row => row.type !== 'DRIVE').slice();
      if (!rows.length) return;
      try {
        rows.forEach(row => assertWritableDevicePath(this.append_segment(dir, row.name)));
        await this.ask_dialog(() => this.$confirm(this.$t('del.message') + rows.map(row => row.name).join(', ') + this.$t('del.messageend'), this.$t('del.title'), this.confirm_options()));
        if (!this.session_current(generation)) return;
        await this.mutate(async () => {
          for (const row of rows) {
            if (!this.session_current(generation)) return;
            try {
              this.checked(await proto.vfs_remove(this.append_segment(dir, row.name)));
              if (this.session_current(generation) && dir === this.current_dir) this.delete_table_row_by_name(row.name);
            } catch (error) { if (this.session_current(generation)) this.show_transfer_error(new Error(row.name + ': ' + error.message)); }
          }
        });
      } catch (error) { this.show_transfer_error(error); }
    },


    async on_upload_diag_close(done) {
      this.cancel_upload_drop();
      const generation = this.sessionGeneration;
      try {
        if (this.pendingUploads > 0) {
          await this.$confirm(this.$t('upload.closemessage'), this.$t('upload.closetitle'), this.confirm_options());
          if (generation !== this.sessionGeneration) return;
          // The disconnect handler closes this session's upload dialog. Do not
          // touch its refs after disconnect: a new session may already exist.
          if (this.safeUploads) {
            this.cancel_transfer(); await this._uploadTail;
            if (generation !== this.sessionGeneration) return;
          } else { pixl.disconnect({ immediate: true }); return; }
        }
        if (generation !== this.sessionGeneration) return;
        this.$refs.upload?.clearFiles();
        done();
        if (this.connected) await this.refresh_current();
      } catch (error) { if (generation === this.sessionGeneration) this.show_transfer_error(error); }
    },

    on_upload_request(options) {
      if (this.deviceWriteBlocked) return Promise.reject(Object.assign(new Error('Recovery is read-only.'),{code:'RECOVERY_READ_ONLY'}));
      if (this.uploadDropBusy || !this.connected || !this.current_dir || this.searchBusy || this.enteringDfu || this.syncing || this.zipBusy || this.backingUp || this.pendingDownloads || this.mutating) return Promise.reject(new Error(this.$t('conn.disconnected')));
      const dir = this.current_dir, generation = this.sessionGeneration, safe = this.safeUploads, verify = safe || this.verifyUploads, replace = this.replaceUploads;
      let controller;
      let targetName = options.file.name;
      if (!Number.isSafeInteger(options.file.size) || options.file.size < 0 || options.file.size > 2 * 1024 * 1024) return Promise.reject(new Error(this.$t('upload.fileSizeLimit')));
      let batch;
      if (!verify) {
        if (this._fastUploadBatch?.generation !== generation || this._fastUploadBatch.dir !== dir) {
          this._fastUploadBatch = { generation, dir, remaining: 0, written: 0, drive: null, sample: null };
        }
        batch = this._fastUploadBatch;
        ++batch.remaining;
      }
      this.fastUploadStatus = '';
      ++this.pendingUploads;
      const checkPreflight = () => {
        this.assert_session(generation);
        if (this._cancelUploadGeneration === generation || controller?.signal.aborted) throw Object.assign(new Error(this.$t('info.uploadCancelled')), {name:'AbortError'});
      };
      const correctName = async (error, entries = []) => {
        const message = err => {
          const key = { NAME_LIMIT: 'nameLimit', PATH_LIMIT: 'pathLimit', PATH_RESERVED: 'pathReserved' }[err.code];
          return key ? this.$t('workflow.' + key, err.details) : err.message;
        };
        const validate = name => {
          try {
            this.new_entry_path(dir, name);
            const key = portableNameKey(name);
            if (entries.some(entry => portableNameKey(entry.name) === key)) return this.$t('info.portableCollision');
            return true;
          } catch (err) { return message(err); }
        };
        const { value } = await this.ask_dialog(() => this.$prompt(
          this.$t('workflow.uploadTargetExplanation', { name: options.file.name, dir, reason: message(error) }),
          this.$t('workflow.uploadTargetName'), {
            ...this.confirm_options(), inputValue: targetName, inputValidator: validate,
            cancelButtonText: this.$t('workflow.skipUploadFile')
          }));
        checkPreflight();
        const result = validate(value);
        if (result !== true) throw new Error(result);
        return value;
      };
      const run = async () => {
        checkPreflight();
        let path;
        try { path = this.new_entry_path(dir, targetName); }
        catch (error) {
          if (error.code === 'PATH_RESERVED') throw error;
          targetName = await correctName(error);
          path = this.new_entry_path(dir, targetName);
        }
        if (safe) { controller = new AbortController(); this._uploadController = controller; }
        // Refresh the destination before OPEN('w'): uploads in this same batch
        // can have introduced a new conflict since the displayed listing.
        const list = async () => {
          const entries = this.checked(await proto.vfs_read_folder(dir));
          checkPreflight();
          return entries;
        };
        const aliasesFor = entries => entries.filter(entry => portableNameKey(entry.name) === portableNameKey(targetName));
        const entries = await list();
        let aliases = aliasesFor(entries);
        if (aliases.length > 1 || aliases.some(entry => entry.name !== targetName)) {
          targetName = await correctName(new Error(this.$t('info.portableCollision')), entries);
          path = this.new_entry_path(dir, targetName);
          aliases = aliasesFor(await list());
          if (aliases.some(entry => entry.name !== targetName) || aliases.length > 1) throw new Error(this.$t('info.portableCollision'));
        }
        const existing = aliases[0];
        if (existing) {
          if (existing.type !== 0) throw new Error(this.$t('tools.conflictDirectory', { name: targetName }));
          if (existing.meta?.valid === false) throw new Error(this.$t('properties.invalidmeta'));
          if (existing.meta?.flags?.readonly || (existing.meta?.flags?.raw & 4)) throw new Error(this.$t('info.readonlyTarget'));
          if (!replace) throw new Error(this.$t('tools.exists', { name: targetName }));
          await this.ask_dialog(() => this.$confirm(this.$t(safe ? 'info.safeReplaceWarning' : 'tools.replaceWarning', { name: targetName }), this.$t('upload.title'), this.confirm_options()));
          checkPreflight();
        }
        const oldBytes = existing?.size || 0;
        let destination = batch?.drive;
        // safeUpload performs its own fresh space read immediately before
        // staging. Do not query twice or reuse this outer preflight there.
        if (!safe) {
          if (!destination || !uploadSpaceAvailable(destination, options.file.size, oldBytes)) {
            const drives = await this.read_drive_info(generation, 'uploadPreflight');
            checkPreflight();
            destination = drives.find(drive => drive.label === dir[0]);
          }
          if (!destination || destination.status !== 0) throw new Error(this.$t('info.driveUnavailable'));
          if (!uploadSpaceAvailable(destination, options.file.size, oldBytes)) throw new Error(this.$t('info.notEnoughSpace'));
        }
        if (safe) {
          const adapters = this.transfer_adapters(generation);
          const result = await safeUpload({path, file:options.file, replace:!!existing, ...adapters,
            getFreeBytes: () => adapters.getFreeBytes(path), signal:controller.signal,
            onProgress: progress => { if (this.session_current(generation)) this.show_safe_progress(progress, path, options.file.size, options.onProgress); }
          });
          this.remember_recovery(result); this.assert_session(generation);
          if (result.cancelledAfterCommit) this.$message({type:'info',message:this.$t('info.cancelledAfterCommit')});
          if (result.unchanged) this.$message({type:'info',message:this.$t('info.uploadUnchanged',{name:targetName})});
          options.onProgress?.({percent:100});
          this.remember_transfer('upload','success',result.unchanged ? 0 : options.file.size,true);
          return {};
        }
        // Hash source bytes before touching the destination so local read or
        // unsupported crypto errors cannot truncate an existing device file.
        const sourceHash = verify ? await sha256(await options.file.arrayBuffer()) : null;
        this.assert_session(generation);
        const adapters = this.transfer_adapters(generation);
        if (!await writableDirectoryPath(dir, adapters.readDirectory, adapters.assertSession)) {
          throw Object.assign(new Error(this.$t('workflow.uploadParent')), { code: 'UPLOAD_PARENT' });
        }
        this.assert_session(generation);
        this.set_transfer({ phase: 'uploading', path, done: 0, total: options.file.size });
        await new Promise((resolve, reject) => {
          try { proto.vfs_helper_write_file(path, options.file, progress => {
            if (this.session_current(generation)) {
              this.set_transfer({ phase: 'uploading', path, done: progress.written_bytes, total: progress.total_bytes });
              options.onProgress?.({ percent: progress.total_bytes ? Math.min(99, progress.written_bytes / progress.total_bytes * 100) : 0 });
            }
          }, resolve, reject); } catch (error) { reject(error); }
        });
        this.assert_session(generation);
        if (verify) {
          this.set_transfer({ phase: 'verifying', path, done: 0, total: options.file.size });
          const bytes = await this.read_device_file(path, { max_bytes: options.file.size, exact_size: options.file.size, firmware_version: this.firmwareVersion, progress_cb: progress => {
            if (this.session_current(generation)) this.set_transfer({ phase: 'verifying', path, done: progress.received_bytes, total: options.file.size });
          } });
          this.assert_session(generation);
          if (bytes.byteLength !== options.file.size || await sha256(bytes) !== sourceHash) throw new Error(this.$t('tools.verificationFailed'));
          this.assert_session(generation);
        }
        if (batch) {
          ++batch.written;
          batch.drive = {...destination, freeBytes: destination.freeBytes - Math.max(0, options.file.size - oldBytes)};
          if (options.file.size > 0 && options.file.size <= 572) batch.sample = {path, file:options.file};
        }
        options.onProgress?.({ percent: 100 });
        this.remember_transfer('upload', 'success', options.file.size, verify);
        return {};
      };
      // FileReader and overwrite prompts belong to the same ordered queue as
      // the transfer. A rejected entry must not strand the next queued upload.
      const pending = (this._uploadTail || Promise.resolve()).then(run).catch(error => {
        if (batch) { batch.failed = true; batch.drive = null; }
        throw error;
      }).finally(async () => {
        if (!batch || --batch.remaining > 0) return;
        if (this._fastUploadBatch === batch) this._fastUploadBatch = null;
        if (batch.failed || !this.session_current(generation)) return;
        const sample = batch.sample;
        const digest = sample && await proto.vfs_backup_digest(sample.path, sample.file.size, this.firmwareVersion);
        this.assert_session(generation);
        if (digest) {
          const expected = await sha256(await sample.file.arrayBuffer());
          this.assert_session(generation);
          if (digest !== expected) throw new Error(this.$t('tools.uploadSampleFailed', {name:sample.file.name}));
        }
        this.fastUploadStatus = this.$t(digest ? 'tools.uploadSampleMatched' : 'tools.uploadBatchClosed', {count:batch.written});
      });
      this._uploadTail = pending.catch(() => {});
      return pending.catch(error => {
        this.remember_recovery(error);
        if (generation === this.sessionGeneration) this.remember_transfer('upload', error === 'cancel' || error === 'close' || error?.name === 'AbortError' ? 'cancelled' : 'failed', this.transfer?.done || 0,false,null,transferFailure(error,'upload'));
        throw error;
      }).finally(() => {
        if (this._uploadController === controller) this._uploadController = null;
        if (generation === this.sessionGeneration) {
          --this.pendingUploads;
          if (!this.pendingUploads) { this.set_transfer(null); this.cancellingUploads = false; this._cancelUploadGeneration = null; }
        }
      });
    },

    on_upload_error(err, file, filelist) {
      if (err === 'cancel' || err === 'close') return;
      if (err?.code === 'NAME_LIMIT' || err?.code === 'PATH_LIMIT' || err?.code === 'PATH_RESERVED') return this.show_transfer_error(err);
      this.$message({
        type: 'error',
        message: file.name + `${this.$t("upload.errupload")}` + err
      });
    },

    async on_row_btn_format(index, row) {
      if (this.reject_device_write()) return;
      const generation = this.sessionGeneration;
      try {
        await this.ask_dialog(() => this.$confirm(this.$t('format.messrow1a') + row.name + this.$t('format.messrow1b') + '\n' + this.$t('format.messrow2') + '\n' + this.$t('format.messrow3'), this.$t('format.title'), this.confirm_options()));
        if (!this.session_current(generation)) return;
        await this.mutate(async () => {
          this.checked(await proto.vfs_drive_format(row.name.slice(0, 1)));
          if (!this.session_current(generation)) return;
          this.$message({ type: 'success', message: this.$t('format.formatok') + ' (' + row.name + ')' });
          await this.reload_drive();
        });
      } catch (error) { this.show_transfer_error(error); }
    },

    async on_row_btn_remove(index, row) {
      if (this.reject_device_write()) return;
      const path = this.append_segment(this.current_dir, row.name), generation = this.sessionGeneration;
      try {
        assertWritableDevicePath(path);
        await this.ask_dialog(() => this.$confirm(this.$t('del.message') + row.name + this.$t('del.messageend'), this.$t('del.title'), this.confirm_options()));
        if (!this.session_current(generation)) return;
        await this.mutate(async () => {
          this.checked(await proto.vfs_remove(path));
          if (this.session_current(generation)) await this.refresh_current();
        });
      } catch (error) { this.show_transfer_error(error); }
    },

    async on_row_btn_rename(index, row) {
      if (this.reject_device_write()) return;
      const dir = this.current_dir, path = this.append_segment(dir, row.name), generation = this.sessionGeneration;
      try {
        assertWritableDevicePath(path);
        this.renameDraft = row.name;
        const draftSpace = () => devicePathSpace(dir + (dir.endsWith('/') ? '' : '/') + this.renameDraft);
        const message = () => {
          const space = draftSpace();
          return this.$t('rename.message') + ' ' + this.$t('workflow.renameSpace', {path:space.pathRemaining, name:space.nameRemaining});
        };
        const { value } = await this.ask_dialog(() => this.$prompt(message, this.$t('rename.title'), {
          ...this.confirm_options(), inputValue: row.name,
          inputValidator: draft => {
            this.renameDraft = draft || '';
            const space = draftSpace();
            const remaining = Math.min(space.pathRemaining, space.nameRemaining);
            if (remaining < 0) return this.$t('workflow.pathExcess', {bytes: -remaining});
            try { this.new_entry_path(dir, this.renameDraft); }
            catch { return this.$t('info.portableName'); }
            return true;
          },
        }));
        if (!value || value === row.name || !this.session_current(generation)) return;
        await this.mutate(async () => {
          const entries = await this.assert_new_entry_available(dir,value,generation,row.name);
          const intent = { dir, from: row.name, to: value, type: row.type === 'DIR' ? 1 : 0 };
          if (classifyRenameListing(entries, intent) !== 'original') {
            this.renameNotice = { ...intent, state: 'unclear' };
            return;
          }
          const device = pixl.get_device_key(), target = this.new_entry_path(dir, value);
          this.renameNotice = null;
          let state = 'checking';
          try {
            this.checked(await proto.vfs_rename(path, target));
          } catch (error) {
            if (error?.code !== 'TIMEOUT' && this.session_current(generation)) throw error;
            state = 'pending';
          }
          if (device) this._renameReadback = { ...intent, device };
          if (!this.connected || this.session_current(generation)) this.renameNotice = { ...intent, state };
          if (this.session_current(generation) && this.current_dir === dir) {
            const listing = await this.reload_folder();
            if (this.session_current(generation) && this.current_dir === dir) {
              if (!device && listing) this.renameNotice = { ...intent, state: classifyRenameListing(listing, intent) };
              else if (!listing && this.renameNotice?.state === 'checking') this.renameNotice = { ...intent, state: 'pending' };
            }
          }
        });
      } catch (error) { this.show_transfer_error(error); }
    },


    on_row_btn_meta(index, row) {
      if (row.metadataValid === false) {
        this.$message({ type: 'warning', message: this.$t('properties.invalidmeta') });
        return;
      }
      this.reset_figure_info();
      this.meta_form = { name: row.name, notes: row.notes || '', flags: { ...row.flags }, amiibo: { ...row.amiibo }, row,
        path: this.append_segment(this.current_dir, row.name) };
      this.meta_diag_visible = true;
    },

    reset_figure_info() {
      ++this.figureInfoGeneration;
      this.figureInspection = null; this.figureInfoState = 'idle';
    },

    async read_figure_info() {
      if (!this.connected || this.busy || !this.meta_diag_visible || !this.figureInfoSupported) return;
      const generation = this.sessionGeneration, dialog = ++this.figureInfoGeneration;
      const form = this.meta_form, path = form.path, size = form.row.sizeBytes;
      const current = () => this.session_current(generation) && this.meta_diag_visible &&
        this.figureInfoGeneration === dialog && this.meta_form === form && this.meta_form.path === path;
      this.figureInspection = null; this.figureInfoState = 'reading';
      ++this.pendingDownloads;
      this.set_transfer({ phase: 'download', path: form.name, done: 0, total: size });
      try {
        // Uses a serialized, size-checked read, bounded to
        // at most 2048 bytes. It creates no Blob, download or metadata write.
        const data = await this.read_device_file(path, { max_bytes: size, exact_size: size, firmware_version: this.firmwareVersion, progress_cb: progress => {
          if (current()) this.set_transfer({ phase: 'download', path: form.name, done: progress.received_bytes, total: size });
        } });
        if (!current()) return;
        if (data.byteLength !== size) throw new Error(this.$t('tools.sizeChanged'));
        this.figureInspection = inspectTagStructure(new Uint8Array(data));
        this.figureInfoState = 'ready';
      } catch (error) {
        if (current()) { this.figureInfoState = 'failed'; this.show_transfer_error(error); }
      } finally {
        // Closing the dialog invalidates its result, but the protocol still
        // owns its read until completion. Never unlock a replacement session.
        if (generation === this.sessionGeneration) {
          --this.pendingDownloads;
          if (!this.pendingDownloads) this.set_transfer(null);
        }
      }
    },

    on_diag_meta_close() {
      if (this.reject_device_write()) return;
      if (!this.metadataNote.valid) { this.show_transfer_error(new Error(this.metadata_note_hint())); return; }
      const form = this.meta_form, meta = { notes: form.notes, flags: { ...form.flags }, amiibo: { ...form.amiibo } };
      return this.mutate(async generation => {
        const path = assertWritableDevicePath(form.path);
        const row = form.row;
        const sameNotes = meta.notes === (row.notes || '');
        const flagsChanged = !!meta.flags.hide !== !!row.flags.hide || !!meta.flags.readonly !== !!row.flags.readonly;
        if (sameNotes && !flagsChanged) { this.meta_diag_visible = false; return; }
        if (sameNotes && flagsChanged) {
          const response = await proto.vfs_read_raw_meta(path);
          this.assert_session(generation);
          if (response?.status !== 255) {
            const updated = editMetadataFlags(this.checked(response), row, meta.flags);
            if (!updated) throw new Error(this.$t('workflow.metadataFlagsUnchanged'));
            this.checked(await proto.vfs_write_raw_meta(path, updated.bytes));
            meta.flags.raw = updated.raw;
          } else {
            this.checked(await proto.vfs_update_meta(path, meta));
          }
        } else {
          this.checked(await proto.vfs_update_meta(path, meta));
        }
        if (!this.session_current(generation)) return;
        meta.flags.raw = (meta.flags.raw & ~5) | (meta.flags.hide ? 1 : 0) | (meta.flags.readonly ? 4 : 0);
        Object.assign(form.row, meta); this.meta_diag_visible = false;
      });
    },

    metadata_note_hint() {
      const note = this.metadataNote;
      return this.$t(note.reason === 'invalid' ? 'properties.noteinvalid' : note.reason === 'length' ? 'properties.notelimit' : 'properties.notebytes',
        { max: note.maxBytes, actual: note.bytes });
    },

    file_type_label(row) {
      if (row.type === 'DIR') return this.$t('fileList.folder');
      if (row.type === 'DRIVE') return this.$t('fileList.drive');
      return this.$t(/\.bin$/i.test(row.name) ? 'fileList.bin' : 'fileList.file');
    },

    sort_table_row_name(a, b) {
      return this.nameCollator.compare(a.name, b.name);
    },

    handle_name_click(index, row) {
      if (!this.connected || this.busy) return;
      if (row.type === 'DRIVE' || row.type === 'DIR') {
        if (this.pendingDownloads) return;
        this.current_dir = row.type === 'DRIVE' ? row.name.slice(0, 3) : this.append_segment(this.current_dir, row.name);
        this.reset_filters();
        return this.reload_folder();
      }
      let path;
      try { path = this.append_segment(this.current_dir, row.name); }
      catch (error) { this.show_transfer_error(error); return; }
      return this.download_device_file(path, row.name, row.sizeBytes);
    },
    download_device_file(path, name, size, saveOnRead = false) {
      const generation = this.sessionGeneration;
      ++this.pendingDownloads;
      this.set_transfer({ phase: 'download', path, done: 0, total: size || 0 });
      return proto.vfs_helper_read_file(path, data => {
        if (!this.session_current(generation)) return;
        if (Number.isSafeInteger(size) && data.byteLength !== size) {
          this.remember_transfer('download', 'failed', data.byteLength);
          this.show_transfer_error(new Error(this.$t('tools.sizeChanged'))); return;
        }
        // Retain complete bytes so a blocked browser save can be retried without reading again.
        this.lastDownload = { blob: new Blob([data], { type: 'application/octet-stream' }), filename: name };
        this.remember_transfer('download', 'success', data.byteLength);
        if (saveOnRead) this.save_last_download();
      }, error => { if (this.session_current(generation)) { this.remember_transfer('download', 'failed',0,false,null,transferFailure(error,'download')); this.show_transfer_error(error); } }, () => {
        if (generation === this.sessionGeneration) { --this.pendingDownloads; if (!this.pendingDownloads) this.set_transfer(null); }
      }, { ...(Number.isSafeInteger(size) ? { max_bytes: size, exact_size: size, firmware_version: this.firmwareVersion } : {}), progress_cb: progress => {
        if (this.session_current(generation)) this.set_transfer({ phase: 'download', path, done: progress.received_bytes, total: size || 0 });
      } });
    },

    async reload_drive() {
      if (!this.connected) return;
      this.close_preview_selection();
      const listing = ++this.listingGeneration, generation = this.sessionGeneration;
      this.current_dir = ''; this.table_loading = true; this.listingError = false; this.tableData = []; this.table_selection = [];
      this.page = 1;
      try {
        const data = this.checked(await proto.vfs_get_drive_list('driveList'));
        if (!this.session_current(generation) || listing !== this.listingGeneration) return;
        this.driveInfo = normalizeDrives(data); this.refresh_local_metrics();
        this.tableData = data.map(drive => ({ name: drive.label + ':/ [' + drive.name + ']', type: 'DRIVE', notes: '', sizeBytes: drive.total_size,
          driveStatus: drive.status, freeBytes: drive.free_size, size: '' }));
        this.refresh_listing_language();
      } catch (error) { if (this.session_current(generation) && listing === this.listingGeneration) { this.listingError = true; this.show_transfer_error(error); } }
      finally { if (listing === this.listingGeneration) this.table_loading = false; }
    },

    async reload_folder() {
      if (!this.connected) return;
      this.backupDriveOpenError = false;
      this.previewSelection=null;++this.previewSerial;
      const dir = this.current_dir, listing = ++this.listingGeneration, generation = this.sessionGeneration;
      this.table_loading = true; this.listingError = false; this.tableData = []; this.table_selection = [];
      try {
        const data = this.checked(await proto.vfs_read_folder(dir));
        if (!this.session_current(generation) || listing !== this.listingGeneration || dir !== this.current_dir) return;
        this.tableData = data.map(file => ({ name: file.name, size: this.format_size(file.size), sizeBytes: file.size,
          type: file.type === 0 ? 'REG' : 'DIR', metadataValid: file.meta.valid !== false,
          notes: file.meta.valid === false ? this.$t('properties.invalidmeta') : file.meta.notes, flags: file.meta.flags, amiibo: file.meta.amiibo }));
        // Filters remain usable while the listing is pending. Preserve the
        // user's current page decision, not the page captured before that edit.
        this.page = Math.min(Math.max(1, this.page), this.pageCount);
        const pending = this._renameReadback;
        if (pending && pending.dir === dir && pending.device === pixl.get_device_key()) {
          this.renameNotice = { from: pending.from, to: pending.to, dir, state: classifyRenameListing(data, pending) };
          this._renameReadback = null;
        }
        return data;
      } catch (error) { if (this.session_current(generation) && listing === this.listingGeneration) { this.listingError = true; this.show_transfer_error(error); } }
      finally { if (listing === this.listingGeneration) this.table_loading = false; }
    },

    format_size(size) {
      if (typeof size == 'number') {
        if (size < 1024) {
          return size + " B"
        } else if (size < 1024 * 1024) {
          return (size / 1024).toFixed(2) + " KB";
        } else {
          return (size / 1024 / 1024).toFixed(2) + " MB";
        }
      } else {
        return size;
      }
    },

    btn_disabled() { return !this.connected || !this.current_dir || this.busy; },
    write_disabled() { return this.btn_disabled() || this.deviceWriteBlocked; },
    reject_device_write() {
      if (!this.deviceWriteBlocked) return false;
      this.show_transfer_error(Object.assign(new Error('Recovery is read-only.'),{code:'RECOVERY_READ_ONLY'})); return true;
    },
    async refresh_recovery_status(generation=this.sessionGeneration) {
      this.assert_session(generation);
      try { return await proto.get_storage_recovery_diagnostics(this.firmwareVersion); }
      finally { if(this.session_current(generation))this.recoveryStatus=proto.get_storage_recovery_state(); }
    },

    append_segment(dir, seg) { return joinDevicePath(dir, seg); },
    new_entry_path(dir, name) {
      try { assertPortableEntryName(name); }
      catch (error) {
        if (error.code === 'NAME_LIMIT') throw error;
        throw new Error(this.$t('info.portableName'));
      }
      return assertWritableDevicePath(this.append_segment(dir, name));
    },
    async assert_new_entry_available(dir,name,generation,sourceName) {
      this.new_entry_path(dir,name);
      const entries=this.checked(await proto.vfs_read_folder(dir)); this.assert_session(generation);
      const key=portableNameKey(name);
      if(entries.some(entry=>entry.name!==sourceName && portableNameKey(entry.name)===key)) {
        throw new Error(this.$t('info.portableCollision'));
      }
      return entries;
    },

    delete_table_row_by_name(name) {
      for (var i = 0; i < this.tableData.length; i++) {
        if (this.tableData[i].name == name) {
          if (this.previewSelection?.row === this.tableData[i]) this.close_preview_selection();
          this.table_selection = this.table_selection.filter(row => row.name !== name);
          this.tableData.splice(i, 1);
          this.page = Math.min(this.page, this.pageCount);
          return;
        }
      }
    },

    report_filename(startup) {
      const name = this.language === 'de_DE' ? (startup ? 'Startdiagnose' : 'Diagnose') : (startup ? 'Startup-diagnostics' : 'Diagnostics');
      return 'Allmiibo-' + name + '-' + webVersion + '.json';
    },
    refresh_listing_language() {
      for (const [index, row] of this.tableData.entries()) {
        if (this.demoMode) {
          row.notes = this.$t('tools.previewData');
          if (row.demoFigure) continue;
          const folder = row.type === 'DIR';
          const prefix = this.$t(folder ? 'tools.previewFolder' : 'tools.previewFile');
          row.name = prefix + String(index + 1).padStart(3, '0') + (folder ? '' : '.bin');
        } else if (row.type === 'DRIVE') {
          row.size = row.driveStatus === 0 ? this.$t('drive.free', { free: this.format_size(row.freeBytes), total: this.format_size(row.sizeBytes) })
            : this.$t('drive.message') + row.driveStatus + this.$t('drive.messageend');
        } else if (row.metadataValid === false) {
          row.notes = this.$t('properties.invalidmeta');
        }
      }
    },
    async apply_language({ mode, locale }) {
      const serial=(this._languageLoadSerial || 0)+1;this._languageLoadSerial=serial;
      try {await prepareLanguage(locale);}
      catch {if(serial===this._languageLoadSerial)this.$message({type:'error',message:this.language.startsWith('de')?'Sprache konnte nicht geladen werden. Bisherige Sprache bleibt aktiv; erneut auswählen.':'Language could not be loaded. The previous language remains active; select it again to retry.'});return false;}
      if(serial!==this._languageLoadSerial)return false;
      this.languageMode = mode;
      this.language = locale;
      this.$i18n.locale = locale;
      document.documentElement.lang = locale.replace('_', '-');
      document.title = 'Allmiibo ' + this.$t('workflow.appTitle') + ' ' + webVersion;
      this.refresh_listing_language();
      this.connBtnText = this.$t(this.disconnecting ? 'info.disconnecting' : this.connected ? 'conn.disconnect' : this.connecting ? 'conn.connecting' : 'conn.connect');
      this.version = this.firmwareVersion ? this.$t('status.connected') + this.firmwareVersion : '';
      return true;
    },
    async handle_set_language(mode) {
      if (!window.AllmiiboLanguage.setMode(mode)) return;
      const preference={mode:window.AllmiiboLanguage.getMode(),locale:window.AllmiiboLanguage.getLocale()};
      if(await this.apply_language(preference))this.$message({ message: this.$t('lang.changeok'), type: 'success' });
    },
    refresh_bluetooth_access() {
      this.browserIssue = bluetoothAccessIssue(window);
    }
  }, mounted() {
    try { if (this.storage()?.getItem('allmiibo-folder-checkpoint-enabled') === '1') void this.toggle_stored_backup(true, false); } catch { /* storage disabled */ }
    this._metricsTimer = window.setInterval?.(() => this.refresh_local_metrics(), 500);
    this.refresh_bluetooth_access();
    window.addEventListener?.('focus', this.refresh_bluetooth_access);
    window.addEventListener?.('beforeunload', this.on_before_unload);
    var dispatcher = sharedEventDispatcher();
    proto.init();
    dispatcher.addListener("ble_connected", this.on_ble_connected);
    dispatcher.addListener("ble_disconnected", this.on_ble_disconnected);
    dispatcher.addListener("ble_disconnect_complete", this.on_ble_disconnect_complete);
    dispatcher.addListener("ble_connect_error", this.on_ble_connect_error);

    this._unsubscribeLanguage = window.AllmiiboLanguage.subscribe(this.apply_language);
    try {
      const params = new URL(window.location.href).searchParams;
      const workspace = params.get('workspace');
      if (workspace === 'update' && params.getAll('dfuPackage').length === 1) {
        this.requestedDfuPackage = [...releases.packages, ...lcdPreviewPackages].find(entry => entry.id === params.get('dfuPackage')) || null;
      }
      if (workspace === 'extras' && window.location.hash === '#versions-downloads') this.$nextTick(this.open_versions_downloads);
      else if (['extras', 'stream', 'catalogue', 'remote', 'update'].includes(workspace)) {
        this.$nextTick(() => this.show_workspace(workspace));
      }
    } catch { /* A missing or non-URL location leaves the regular file workspace selected. */ }
  },
  beforeUnmount() {
    setOfflineActivity(this,false);
    this._interruptedCaptureController?.abort();
    this._activeFolderUpload = null; this.syncResume = null;
    this.clear_device_nickname();
    this._unsubscribeLanguage?.();
    this.reset_figure_info();
    this.clear_dfu_attempt(); this.clear_migration_restart(); this._disconnectIntent = null;
    this.invalidate_sync(); this.invalidate_zip(); this._uploadController?.abort(); this._uploadController=null;
    if (this._metricsTimer != null) window.clearInterval?.(this._metricsTimer);
    this._backupController?.abort(); this.lastBackup = null; this.lastDownload = null;
    window.removeEventListener?.('beforeunload', this.on_before_unload);
    window.removeEventListener?.('focus', this.refresh_bluetooth_access);
    ++this.sessionGeneration; ++this.listingGeneration;
    this.connected = false; this.connecting = false;
    const dispatcher = sharedEventDispatcher();
    dispatcher.removeListener('ble_connected', this.on_ble_connected);
    dispatcher.removeListener('ble_disconnected', this.on_ble_disconnected);
    dispatcher.removeListener('ble_disconnect_complete', this.on_ble_disconnect_complete);
    dispatcher.removeListener('ble_connect_error', this.on_ble_connect_error);
    pixl.disconnect({ immediate: true });
  }
}
</script>

<style>
.guided-check-panel { margin:1rem 0; padding:1rem; border:1px solid var(--rule,#ccd8d3); border-radius:.7rem; }
.guided-check-panel>select { min-width:0; max-width:100%; }
.guided-check-panel>summary { overflow-wrap:anywhere; cursor:pointer; font-weight:600; }
.language-menu-popup { max-inline-size: min(18rem, calc(100vw - 1rem)); }
.language-menu-popup .el-dropdown-menu__item { white-space: normal; overflow-wrap: anywhere; }
/* A closing popup still uses its old position while a language or font change reflows its labels. */
.language-menu-popup.el-zoom-in-top-leave-active { display: none; }

.source-footer { display:flex; flex-wrap:wrap; align-items:center; gap:0 1rem; padding:.5rem 1rem; }
.source-footer>span { min-width:0; max-width:100%; overflow-wrap:anywhere; }
.source-footer a { display:inline-flex; align-items:center; min-height:44px; color:#12565d; text-underline-offset:.18em; }
.el-message--error .el-message__content {
  min-width: 0;
  overflow-wrap: anywhere;
  color: #8f2430;
  font-family: system-ui, sans-serif;
  line-height: 1.45;
}
.upload-choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:.7rem}.upload-choice{display:flex;flex-direction:column;gap:.6rem;border:1px solid #c9d7e8;border-radius:10px;padding:.8rem;font-weight:600;min-width:0}.upload-choice input{max-width:100%;font:inherit;font-size:.85rem}.upload-destination{overflow-wrap:anywhere}

.diagnostic-export-hint { line-height:1.6; font-size:14px; color:#395c67; }
.diagnostic-json-label { display:block; margin:14px 0 8px; font-size:12px; color:#54737d; }
.diagnostic-json { display:block; box-sizing:border-box; width:100%; max-width:100%; min-height:220px; resize:vertical; padding:12px; border:1px solid #bed3d7; border-radius:8px; background:#f5f9fa; color:#263e47; font:12px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace; tab-size:2; }
.diagnostic-json:focus-visible { outline:3px solid #268892; outline-offset:3px; }
.diagnostic-export-status { min-height:2.8em; padding:10px 12px; border-radius:7px; color:#3a6270; background:#edf5f7; font-size:13px; line-height:1.5; }
.diagnostic-export-actions { display:flex; gap:8px; flex-wrap:wrap; justify-content:flex-end; }
.diagnostic-export-actions button { min-height:42px; padding:10px 13px; border:1px solid #b3cdd3; border-radius:7px; background:white; color:#2b6874; font:inherit; font-size:12px; cursor:pointer; }
.diagnostic-export-actions button:disabled { opacity:.5; cursor:default; }
.diagnostic-export-actions button:focus-visible { outline:3px solid #268892; outline-offset:3px; }
@media(max-width:500px) { .diagnostic-export-actions button { flex:1 1 45%; } }
.quick-status { display:flex; align-items:center; flex-wrap:wrap; gap:10px; padding:12px 14px; margin:12px 0; background:#f4f8fc; border:1px solid #d3e0ec; border-radius:10px; clear:both; }
.quick-status-main { display:flex; align-items:center; flex-wrap:wrap; gap:10px; flex:1; min-width:180px; }
.connection-pill { padding:6px 10px; border-radius:18px; color:#536578; background:#e5edf4; font-size:.82rem; white-space:nowrap; }
.connection-pill.online { color:#205e42; background:#dcefe5; }
.quick-location { font-size:.84rem; overflow-wrap:anywhere; min-width:0; }
.quick-storage { color:#486a80; font-size:.8rem; }
.quick-status button,.selection-actions button { padding:9px 12px; min-height:40px; border:1px solid #a7bfd3; border-radius:7px; background:white; color:#24577e; cursor:pointer; }
.selection-actions { display:flex; align-items:center; flex-wrap:wrap; gap:8px; margin:10px 0; font-size:.82rem; }
.selection-actions button:disabled { opacity:.5; cursor:default; }
.visually-hidden { position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%); white-space:nowrap; }
@media(max-width:650px) { .quick-status { align-items:stretch; } .quick-status-main { flex-basis:100%; } .filemanager .el-button--small { min-height:38px; } .row-menu { min-width:36px; min-height:36px; } .sync-pages { display:flex; gap:8px; align-items:center; flex-wrap:wrap; } }

.backup-resume { margin:12px 0; padding:16px; border:1px solid #bfd5e8; border-radius:10px; background:#f3f8fc; line-height:1.5; overflow-wrap:anywhere; }
.backup-resume button { margin:10px 8px 0 0; padding:10px 14px; border:1px solid #9aadc4; border-radius:6px; background:white; color:#2459a6; cursor:pointer; }
.backup-resume button:disabled { opacity:.5; cursor:default; }
.backup-resume summary { cursor:pointer; }

.version-context { display:flex; gap:8px; flex-wrap:wrap; margin:-6px 0 16px; color:#607588; font-size:.76rem; } .version-context span { border:1px solid #dce5ed; background:#f7fafc; border-radius:20px; padding:5px 10px; } .version-context strong { font-weight:600; color:#315c7b; }
.property-filename { overflow-wrap:anywhere; font-size:.85rem; font-weight:600; color:#526575; margin:0 0 12px; }
.figure-file-read { margin:12px 0; padding:12px; border:1px solid #d8e5ee; border-radius:10px; background:#f6f9fc; } .figure-file-read button { min-height:42px; padding:9px 14px; border:1px solid #9fbdd4; border-radius:8px; color:#22577f; background:white; cursor:pointer; } .figure-file-read button:disabled { opacity:.5; cursor:default; } .figure-file-read p { font-size:.8rem; line-height:1.5; margin:8px 0 0; } .figure-file-read .read-only-label { color:#496d62; font-size:.75rem; } .figure-file-read summary,.property-edit summary { cursor:pointer; padding:10px 0; font-size:.8rem; color:#526b80; } .property-edit { margin-top:12px; border-top:1px solid #dce5ed; } .property-edit .el-form { padding-top:8px; }
.catalogue-toggle { margin: 4px 0 12px; padding: 8px 12px; cursor: pointer; }
.sync-picker { display: block; margin: 12px 0; overflow-wrap: anywhere; }
.sync-picker input { display: block; max-width: 100%; margin-top: 6px; }
.device-nickname-form { display:flex; flex-wrap:wrap; align-items:center; gap:8px; margin:14px 0; }
.device-nickname-form label,.device-nickname-form small,.device-nickname-form p { flex-basis:100%; }
.device-nickname-form input { min-width:0; max-width:100%; padding:7px 9px; }
.device-nickname-form button { min-height:36px; }
.device-nickname-context,.connected-nickname { overflow-wrap:anywhere; }
.sync-filter { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
.sync-filter button { min-height: 38px; padding: 5px 10px; border: 1px solid #87989f; border-radius: 6px; background: #fff; color: #233e47; }
.sync-filter button[aria-pressed="true"] { background: #135968; border-color: #135968; color: #fff; }
.sync-entries { max-height: 360px; overflow: auto; margin: 12px 0; border: 1px solid #cad9eb; }
.sync-entry { display: flex; flex-wrap: wrap; gap: 8px; padding: 10px; border-bottom: 1px solid #e1e8ef; overflow-wrap: anywhere; }
.sync-entry span { min-width: 0; flex: 1; }
.sync-entry label { min-width: 0; flex: 1 1 14em; }
.sync-entry small { width: 100%; }
.recovery-note { white-space: pre-wrap; overflow-wrap: anywhere; font-size: 12px; }
.device-panel { overflow-wrap:anywhere; margin: 16px 0; padding: 14px; border: 1px solid #cad9eb; border-radius: 8px; background: #f8fafd; }
.device-panel summary { font-weight: 600; cursor: pointer; }
.device-panel p { line-height: 1.5; }
.device-info-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 14px; }
.device-info-grid > div { min-width: 0; overflow-wrap: anywhere; }
.device-info-grid dt { color: #5a687b; font-size: 13px; line-height: 1.4; }
.device-info-grid dd { margin: 4px 0 0; font-weight: 600; overflow-wrap: anywhere; }
.drive-info { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 8px 0; }
.drive-info progress { accent-color: #2459a6; max-width: 100%; }
.info-actions { display: flex; flex-wrap: wrap; gap: 10px; }
.info-actions button { font: inherit; padding: 7px 12px; color: #2459a6; background: white; border: 1px solid #9aadc4; border-radius: 5px; cursor: pointer; }
.info-actions button:disabled { opacity: .5; cursor: default; }
.transfer-estimate-hint { flex-basis: 100%; color: #5a687b; line-height: 1.4; }
input[type="search"], select { font: inherit; border: 1px solid #c7d1df; border-radius: 6px; padding: 8px; background: white; color: #253047; }
.file-filters { display: flex; align-items: end; flex-wrap: wrap; gap: 16px; margin: 16px 0; }
.search-label { display: grid; gap: 5px; flex: 1; min-width: 210px; }
.entry-count { color: #5a687b; padding-bottom: 8px; }
.backup-hint { font-size: 13px; color: #5a687b; line-height: 1.5; margin: 8px 0; }
.pagination { display: flex; gap: 16px; align-items: center; justify-content: flex-end; padding: 16px 0; }
.pagination button { font: inherit; padding: 6px 12px; border: 1px solid #9aadc4; border-radius: 5px; background: white; cursor: pointer; }
.pagination button:disabled { cursor: default; opacity: .45; }
.notice, .transfer-panel, .backup-ready { padding: 14px; background: #eff5fc; border: 1px solid #cad9eb; border-radius: 8px; margin: 12px 0; }
.notice.error { background: #fff6e8; border-color: #e4c692; }
.transfer-panel, .backup-ready { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
.transfer-path { overflow-wrap: anywhere; flex: 1; min-width: 160px; }
.transfer-panel progress { width: 180px; accent-color: #2459a6; }
.transfer-panel button, .backup-ready button { padding: 7px 12px; cursor: pointer; border: 1px solid #9aadc4; border-radius: 5px; background: white; color: #253047; }
.backup-ready { background: #edf8f1; border-color: #b6dbc3; }
.backup-ready span { overflow-wrap: anywhere; flex: 1; }
.backup-archive small { display: block; margin-top: 4px; }
.preview-controls { padding: 12px; background: #eff5fc; border-radius: 8px; margin: 12px 0; }
.preview-controls button { font: inherit; padding: 7px 12px; color: #2459a6; background: white; border: 1px solid #9aadc4; border-radius: 5px; cursor: pointer; }
.preview-controls p { font-size: 14px; line-height: 1.5; margin: 10px 0 0; }
body { margin: 20px; background: #f5f7fa; color: #253047; }
.file-symbol { margin-right: 8px; color: #64758a; }
.file-name-action { border: 0; padding: 0; background: transparent; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.file-name-action:hover { color: #2459a6; }
.file-name-action:focus-visible { outline: 2px solid #2459a6; outline-offset: 3px; }
.file-name-action:disabled { cursor: default; opacity: .5; }
.upload-symbol { display: block; font-size: 48px; color: #8292a6; }
.el-button-group { margin: 3px; }
.dfu-page-link { display: inline-block; margin: 6px; color: #2459a6; text-underline-offset: 3px; }
.filemanager h2 { font-size: 26px; }
.row-menu { background: transparent; border: 0; cursor: pointer; padding: 6px; color: inherit; }
.row-menu:disabled { cursor: default; opacity: .5; }
.filemanager {
  font-family: Helvetica, sans-serif;
  max-width: 1120px;
  padding: 24px;
  background: white;
  border-radius: 12px;
  margin: 0 auto;
}

.action-left {
  float: left;
}

.action-right {
  float: right;
}

.folder-path {
  margin: 20px auto;
}

.folder-action {
  float: right;
}

.file-cell {
  padding: 4px 0 !important;
}

.header {
  clear: both;
  padding-top: 18px;
  text-align: center;
  margin: 30px auto;
}
@media (max-width: 650px) {
  body { margin: 8px; } .filemanager { padding: 12px; }
  .filemanager > .el-row > .el-col { max-width: 100%; flex-basis: 100%; }
  .filemanager > .el-row .action-right, .filemanager > .el-row .action-left { float: none; }
  .filemanager h2 { font-size: 23px; }
}
/* 3.26: task-focused shell. Existing transfer dialogs and confirmation gates
 * stay mounted; navigation only opens and focuses their surrounding areas. */
:root { --el-color-primary:#176b73; --el-color-primary-light-3:#53969b; --el-color-primary-light-5:#83b3b7; --el-color-primary-light-7:#b4d0d3; --el-color-primary-light-8:#cce0e2; --el-color-primary-light-9:#e8f2f3; --el-color-primary-dark-2:#11545b; }
body { box-sizing:border-box; margin:0; padding:28px 20px; background:#eef3f3; color:#22363d; }
.filemanager { box-sizing:border-box; max-width:1180px; padding:30px; border:1px solid #dae4e5; border-radius:20px; font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif; box-shadow:0 8px 40px #17383f08; }
.filemanager *, .filemanager *::before, .filemanager *::after { box-sizing:border-box; }
.filemanager button, .filemanager input, .filemanager select { font-family:inherit; }
.filemanager :where(button,a,input,select,summary,[tabindex]):focus-visible { outline:3px solid #268892; outline-offset:4px; }
.skip-link { position:absolute; top:8px; left:12px; transform:translateY(-200%); padding:12px 18px; z-index:100; color:white; background:#144e55; border-radius:8px; }
.skip-link:focus { transform:translateY(0); }
.app-header { display:flex; align-items:center; justify-content:space-between; gap:20px; }
.brand-lockup { display:flex; align-items:center; gap:15px; min-width:0; max-width:100%; }
.brand-lockup>div { min-width:0; overflow-wrap:anywhere; }
.brand-mark { width:54px; height:54px; display:grid; place-items:center; flex:none; border-radius:16px; color:#d6f5f1; background:#183f48; }
.brand-mark svg { width:36px; height:36px; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; }
.app-eyebrow,.section-eyebrow { margin:0 0 5px; color:#51757c; font-size:10px; font-weight:700; letter-spacing:.15em; }
.app-header h1 { margin:0; font-size:clamp(26px,3vw,34px); font-weight:700; line-height:1.15; letter-spacing:-.04em; color:#203e47; }
.app-subtitle { margin:7px 0 0; color:#627b82; font-size:12px; line-height:1.5; }
.header-tools { display:flex; align-items:center; flex-wrap:wrap; gap:10px; justify-content:flex-end; flex:none; }
.header-tools>.el-button { min-width:112px; min-height:42px; font-weight:600; border-radius:9px; }
.header-language .el-button { min-height:38px; color:#43656f; background:#fff; border-color:#d1dfe1; border-radius:9px; }
.version-context { margin:18px 0 12px; font-size:11px; }
.version-context span { border-color:#dfe8e9; background:#f7fafa; }
.version-context strong { color:#31545d; }
.quick-status { margin:0 0 22px; padding:12px 14px; background:#f7fafa; border-color:#dfe8e9; border-radius:11px; }
.connection-pill { display:inline-flex; align-items:center; gap:7px; background:#e8edef; color:#576a72; font-weight:600; font-size:12px; }
.connection-pill::before { content:""; width:6px; height:6px; border-radius:50%; background:currentColor; }
.connection-pill.online { background:#e1f0e8; color:#276a4e; }
.quick-status button { min-height:36px; padding:7px 11px; border-color:#cadadd; color:#35646c; font-size:12px; }
.quick-location,.quick-storage { color:#486771; font-size:12px; }
.workspace-nav { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; margin:0 0 20px; }
.workspace-nav button { display:flex; align-items:center; gap:12px; width:100%; min-height:88px; padding:16px 14px; text-align:left; background:#fff; border:1px solid #d6e2e3; border-radius:12px; color:#234851; cursor:pointer; }
.workspace-nav button:hover { border-color:#74a9ae; background:#f2f8f8; }
.workspace-nav strong { display:block; font-size:13px; line-height:1.4; }
.remote-workspace { margin:16px 0; border:1px solid #d4e1e4; border-radius:12px; padding:14px; scroll-margin-top:12px; }
.remote-workspace>summary { cursor:pointer; font-weight:600; min-height:32px; }
.remote-workspace[open]>summary { margin-bottom:12px; }
.workspace-nav small { display:block; margin-top:5px; color:#617b82; font-size:11px; line-height:1.5; }
.workspace-icon { display:grid; place-items:center; width:35px; height:38px; flex:none; border-radius:9px; background:#eaf3f3; color:#26747c; font-size:22px; }
.workspace-arrow { margin-left:auto; font-size:18px; color:#6a8e94; }
.workspace-panel { margin:10px 0; border:1px solid #dce6e7; border-radius:12px; background:#fafcfc; scroll-margin-top:20px; }
.workspace-panel>summary { padding:14px 16px; font-size:13px; font-weight:650; color:#355c65; cursor:pointer; }
.workspace-panel>summary>span { margin-left:12px; color:#71878d; font-size:11px; font-weight:400; }
.workspace-panel[open]>summary { border-bottom:1px solid #e1e9ea; }
.workspace-content { padding:16px; }
.workspace-description { margin:0 0 12px; color:#5a737c; font-size:13px; line-height:1.6; max-width:85ch; }
.workspace-location { font-size:12px; color:var(--studio-muted); overflow-wrap:anywhere; }
.workspace-location strong { color:#2b555e; }
.workspace-actions { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
.workspace-actions .el-button { margin:0; min-height:40px; }
.update-steps { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin:14px 0; }
.update-steps>div { padding:16px; background:white; border:1px solid #dce6e7; border-radius:10px; }
.update-steps>div>span { display:grid; place-items:center; width:26px; height:26px; border-radius:50%; background:#e8f3f3; color:#1c6972; font-size:12px; font-weight:700; }
.update-steps p { font-size:12px; color:#536f78; line-height:1.6; }
.update-steps .el-button,.dfu-page-link { min-height:40px; }
.dfu-page-link { display:inline-flex; align-items:center; gap:10px; margin:0; padding:10px 14px; border:1px solid #c3d7da; border-radius:8px; color:#176b73; font-size:12px; text-decoration:none; background:#fff; }
.files-workspace { margin:24px 0; padding-top:4px; scroll-margin-top:18px; outline-offset:7px; }
.section-heading { display:flex; justify-content:space-between; align-items:center; gap:12px; margin:0 0 16px; }
.filemanager .section-heading h2 { font-size:23px; letter-spacing:-.025em; margin:0; color:#23434c; }
.file-navigation,.file-toolbar { display:flex; flex-wrap:wrap; align-items:center; gap:8px; }
.file-toolbar { justify-content:flex-start; margin:0 0 12px; }
.filemanager .el-button--small { min-height:38px; font-size:12px; }
.file-navigation .el-button+.el-button { margin-left:0; }
.el-button-group { margin:0; }
.selection-counter { padding:5px 8px; color:#54717a; font-size:12px; }
.folder-path { margin:12px 0; padding:12px 14px; border:1px solid #e0e8e9; border-radius:9px; background:#f8fafa; overflow-wrap:anywhere; }
.folder-path .el-breadcrumb { line-height:1.6; }
.file-filters { gap:12px; margin:16px 0; font-size:12px; }
.file-filters input,.file-filters select { min-height:40px; border-color:#ccdce0; }
.search-label { min-width:180px; }
.file-filters>button { min-height:40px; padding:8px 12px; border:1px solid #cbdcdf; background:white; color:#276873; border-radius:7px; cursor:pointer; }
.connection-guide { display:flex; align-items:flex-start; gap:14px; padding:20px; margin:15px 0 0; background:#f1f7f7; border:1px dashed #b8d2d6; border-radius:11px; }
.connection-guide-symbol { font-size:26px; color:#387b84; }
.connection-guide h3 { margin:0 0 7px; font-size:14px; color:#284e58; }
.connection-guide p { margin:0; color:#617a83; font-size:12px; line-height:1.7; max-width:75ch; }
.preview-controls { padding:10px 0; background:transparent; }
.preview-controls button { font-size:12px; min-height:40px; color:#34727c; border-color:#c2d9dc; }
.device-panel { margin:24px 0 0; padding:16px; background:#f8fafa; border-color:#dbe5e6; border-radius:12px; scroll-margin-top:20px; }
.device-panel>summary { font-size:13px; color:#466670; }
.device-panel>p,.device-panel .backup-hint { font-size:12px; }
.device-info-grid { gap:18px; margin:20px 0; }
.device-info-grid dt { font-size:11px; color:var(--studio-muted); }
.device-info-grid dd { font-size:13px; color:#31535d; }
.extra-tools { margin:22px 0 0; padding:20px 0 0; border-top:1px solid #e0e9ea; }
.filemanager .extra-tools h2 { margin:0 0 7px; font-size:15px; color:#355760; }
.extra-tools>p { margin:0 0 12px; font-size:12px; color:#6b8189; }
.catalogue-toggle { padding:10px 14px; min-height:40px; border:1px solid #cadde0; border-radius:8px; background:white; color:#2e6974; font:inherit; font-size:12px; }
.transfer-panel,.backup-resume,.backup-ready { scroll-margin-top:18px; }
.transfer-panel { border-left:4px solid #348992; background:#eff7f7; }
.filemanager .el-table { --el-table-header-bg-color:#f4f8f8; --el-table-border-color:#e0e9ea; --el-table-row-hover-bg-color:#f1f7f7; border:1px solid #e0e9ea; border-radius:10px; font-size:12px; }
.filemanager .el-table th.el-table__cell { color:#58747d; font-weight:600; }
.filemanager .el-table td.el-table__cell { padding:9px 0; }
.file-name-action { min-height:30px; }
@media(max-width:850px) { .workspace-nav { gap:8px; } .workspace-nav button { padding:13px 10px; gap:8px; } .workspace-icon { display:none; } .app-subtitle { max-width:35ch; } }
@media(max-width:650px) { body { padding:10px; } .filemanager { padding:18px 14px; border-radius:14px; } .app-header { flex-wrap:wrap; gap:16px; } .header-tools { justify-content:space-between; width:100%; } .brand-mark { width:46px; height:46px; border-radius:13px; } .app-subtitle { max-width:none; font-size:11px; } .version-context { margin-top:14px; } .workspace-nav { grid-template-columns:1fr; gap:8px; } .workspace-nav button { min-height:64px; padding:11px 13px; } .workspace-icon { display:grid; } .workspace-nav small { margin-top:2px; } .workspace-panel>summary>span { display:block; margin:5px 0 0 15px; } .workspace-content { padding:12px; } .update-steps { grid-template-columns:1fr; } .section-heading { align-items:flex-start; flex-wrap:wrap; } .file-navigation { width:100%; } .file-navigation .el-button { flex:1; } .filemanager .el-button--small { min-height:42px; } .search-label { flex-basis:100%; min-width:0; } .entry-count { padding-bottom:0; } .quick-status-main { min-width:0; } .quick-status button { min-height:42px; } .info-actions button { min-height:42px; } .connection-guide { padding:14px; } }
@media(prefers-reduced-motion:reduce) { .filemanager *, .filemanager *::before, .filemanager *::after { scroll-behavior:auto!important; transition:none!important; animation:none!important; } }
/* Compact navigation and explicit path controls, without hiding file actions. */
.folder-breadcrumbs ol { display:flex; flex-wrap:wrap; gap:4px 8px; align-items:center; list-style:none; margin:0; padding:0; font-size:12px; }
.folder-breadcrumbs li { display:flex; align-items:center; gap:8px; min-width:0; max-width:100%; overflow-wrap:anywhere; }
.folder-breadcrumbs button { border:0; border-radius:6px; padding:8px 6px; background:transparent; color:#176b73; text-align:left; font:inherit; cursor:pointer; overflow-wrap:anywhere; min-height:36px; }
.folder-breadcrumbs button:hover { background:#e3f0f0; text-decoration:underline; text-underline-offset:3px; }
.folder-breadcrumbs button:disabled { opacity:.5; cursor:default; }
.folder-breadcrumbs [aria-current] { padding:8px 0; color:#254e59; font-weight:650; }
.metadata-note-hint { width:100%; margin:6px 0 0; font-size:12px; line-height:1.5; color:#536b80; overflow-wrap:anywhere; }
.metadata-note-hint.invalid { color:#a12a2a; }
.path-separator { color:#92a8ad; }
.table-footer { display:flex; align-items:center; flex-wrap:wrap; justify-content:space-between; gap:12px; padding:12px 0; }
.table-footer .pagination { padding:0; flex-wrap:wrap; gap:10px; }
.page-size { display:flex; gap:10px; align-items:center; color:#5b767e; font-size:12px; }
.page-size select { min-height:40px; }
@media(max-width:650px) {
  .workspace-nav { grid-template-columns:repeat(2,minmax(0,1fr)); gap:6px; margin-bottom:16px; }
  .workspace-nav button { min-height:74px; padding:10px 4px; display:flex; flex-direction:column; justify-content:center; text-align:center; gap:5px; }
  .workspace-nav strong { font-size:11px; overflow-wrap:anywhere; }
  .workspace-nav small,.workspace-arrow { display:none; }
  .workspace-icon { width:26px; height:26px; font-size:19px; border-radius:7px; }
  .quick-status { margin-bottom:14px; }
  .files-workspace { margin-top:16px; }
  .folder-path { padding:7px 9px; }
  .folder-breadcrumbs button { min-height:42px; }
  .table-footer { align-items:flex-start; }
  .table-footer .pagination button { min-height:42px; }
}

/* 3.32: persistent workspaces, quiet navigation and a selection context. */
:root{--el-color-primary:#26333d;--el-color-primary-dark-2:#16232d;--el-color-primary-light-3:#596772;--el-color-primary-light-5:#89949c;--el-color-primary-light-7:#b9c1c7;--el-color-primary-light-8:#d6dce0;--el-color-primary-light-9:#eef1f3}
body{padding:0;background:#f5f6f8;color:#2d3943}.filemanager{max-width:1680px;min-height:100vh;border:0;border-radius:0;margin:0 auto;padding:0;background:#fafbfc;box-shadow:none}.app-header{height:76px;padding:14px 28px;background:white;border-bottom:1px solid #e5e8ec;gap:16px}.brand-mark{width:38px;height:38px;border-radius:11px;background:#293942;color:#fff}.brand-mark svg{width:26px;height:26px}.brand-lockup{gap:11px}.app-header h1{font-size:21px;letter-spacing:-.03em;color:#27333d}.app-eyebrow{font-size:8px;letter-spacing:.15em;color:#8b959e;margin:0 0 3px}.app-subtitle{display:none}.header-tools>.el-button{min-height:36px}.header-language .el-button{min-height:34px}.version-context{margin:0;padding:10px 28px 0;background:white;font-size:10px}.version-context span{border:0;padding:0 16px 0 0;background:transparent;border-radius:0}.version-context strong{color:#65717b}.quick-status{margin:0;border:0;border-bottom:1px solid #e5e8ec;border-radius:0;padding:12px 28px;background:white;gap:10px}.quick-status button{min-height:30px;border:0;background:transparent;color:#5d6e7a;padding:6px}.quick-location{font-size:12px}.connection-pill{font-size:10px;padding:5px 9px}.quick-storage{font-size:11px}.app-layout{display:grid;grid-template-columns:210px minmax(0,1fr);align-items:start;min-height:calc(100vh - 135px)}.workspace-nav{display:flex;flex-direction:column;gap:7px;margin:0;padding:26px 14px;position:sticky;top:0;max-height:100vh;overflow:auto;align-self:start;border-right:1px solid #e5e8ec;min-height:calc(100vh - 135px);background:#fafbfc}.workspace-nav button{display:flex;align-items:center;text-align:left;width:100%;border:0;border-radius:8px;box-shadow:none;background:transparent;padding:12px 10px;gap:10px;min-height:52px}.workspace-nav button:hover{background:#edf0f3;transform:none}.workspace-nav button[aria-current="page"]{background:#e8ecef;color:#263c49}.workspace-nav button strong{font-size:12px;font-weight:600;color:#34444f}.workspace-nav button small{font-size:10px;line-height:1.4;margin-top:3px;color:#8b959e}.workspace-nav .workspace-icon{width:25px;height:25px;background:transparent;color:#607583;font-size:20px}.workspace-arrow{display:none}.workspace-body{min-width:0;padding:24px}.files-workspace{padding:0;border:1px solid #e3e7eb;border-radius:12px;background:white;box-shadow:0 2px 8px #20303a04;overflow:hidden}.collection-layout{display:grid;grid-template-columns:minmax(0,1fr) 260px}.collection-main{min-width:0;padding:24px}.selection-context{min-width:0;border-left:1px solid #e5e8ec;background:#fdfefe;align-self:stretch}.selection-context .selection-preview{position:sticky;top:0}.section-heading{gap:12px;flex-wrap:wrap;margin-bottom:18px}.filemanager .section-heading h2{font-size:21px;letter-spacing:-.03em;margin:0}.section-eyebrow{font-size:9px;color:#98a1a9;margin-bottom:5px}.file-toolbar{margin-bottom:10px}.file-toolbar .el-button{min-height:34px}.folder-path{margin:15px 0}.file-filters{gap:9px;margin:16px 0}.file-filters label{font-size:11px;color:#657783}.search-label{min-width:130px}.file-filters input,.file-filters select{min-height:36px;font-size:12px;border-color:#dde3e8}.entry-count{font-size:10px}.connection-guide{background:#fafbfc;border:1px dashed #d3dbe1;border-radius:10px;margin:12px 0}.connection-guide h3{font-size:14px}.connection-guide p{font-size:12px}.connection-guide-symbol{color:#6d7d88;background:#eef1f4}.preview-controls{background:transparent;padding:6px 0}.preview-controls button{font-size:11px;background:white;border-color:#dce3e8;color:#5c707d}.device-search{font-size:12px}.filemanager .el-table{font-size:12px;--el-table-header-bg-color:#fafbfc;--el-table-border-color:#edf0f3;--el-table-row-hover-bg-color:#f5f8fa}.filemanager .el-table th.el-table__cell{font-size:10px;font-weight:600;color:#8b959e;height:38px}.filemanager .el-table td.el-table__cell{height:44px}.file-name-action{font-size:12px}.file-name-action:hover{color:#12725f}.file-symbol{color:#9ba7af}.table-footer{margin-top:14px}.page-size,.pagination{font-size:11px}.workspace-body>.workspace-panel,.workspace-body>.device-panel,.workspace-body>.remote-workspace,.workspace-body>.extra-tools{margin:0;padding:24px;border:1px solid #e3e7eb;border-radius:12px;background:white;box-shadow:0 2px 8px #20303a04}.workspace-body>.workspace-panel>summary,.workspace-body>.device-panel>summary,.workspace-body>.remote-workspace>summary{padding:0 0 18px;font-size:18px;list-style:none;pointer-events:none}.workspace-content{padding:0}.transfer-panel,.backup-ready,.backup-resume{margin:0 0 16px;background:white;border-color:#e0e6eb}.transfer-panel{position:sticky;top:8px;z-index:4;box-shadow:0 5px 18px #22333f0b}.workspace-body>.backup-hint{font-size:10px;margin-bottom:10px}.workspace-body .extra-tools h2{font-size:20px}.workspace-body .extra-tools .catalogue-toggle{font-size:12px}.device-info-grid{grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}.device-info-grid dt{font-size:11px}.device-info-grid dd{font-size:13px}.filemanager>.notice{margin:12px 28px}.upload-choices input::file-selector-button{border:1px solid #d1dbe1;padding:8px;border-radius:6px;background:#fff;color:#394d5b}.el-upload-dragger{background:#fafbfc;border-color:#cbd5dd}.upload-symbol{color:#9aa9b5}
@media(max-width:1200px){.app-layout{grid-template-columns:175px minmax(0,1fr)}.workspace-body{padding:18px}.collection-layout{grid-template-columns:minmax(0,1fr) 225px}.collection-main{padding:18px}.workspace-nav{padding:20px 9px}.workspace-nav button small{display:none}.workspace-nav button{min-height:44px}.file-navigation{gap:4px}.filemanager .el-button--small{font-size:11px}}
@media(max-width:960px){.collection-layout{grid-template-columns:minmax(0,1fr)}.selection-context{border-left:0;border-top:1px solid #e5e8ec}.selection-context .selection-preview{position:static}.selection-preview .preview-picture{float:left;width:150px;margin:0 20px 15px 0;height:150px}.selection-preview .preview-picture img{max-height:140px}.selection-preview .preview-actions{clear:both;grid-template-columns:1fr 1fr}.selection-preview .preview-empty{padding:12px 0}.selection-preview dl{grid-template-columns:repeat(auto-fit,minmax(130px,1fr))}}
@media(max-width:650px){body{padding:0}.filemanager{padding:0;border-radius:0}.app-header{height:auto;min-height:70px;padding:14px 16px;align-items:center}.brand-lockup{gap:8px}.brand-mark{width:33px;height:33px}.app-header h1{font-size:18px}.header-tools{gap:5px;flex:none}.header-tools>.el-button{min-width:80px;min-height:36px;font-size:11px}.header-language .el-button{font-size:10px;max-width:100px;padding:8px}.version-context{padding:7px 16px 0}.quick-status{padding:10px 16px;gap:7px}.quick-status-main{min-width:0;flex-basis:auto}.quick-location{display:none}.quick-storage{font-size:10px}.app-layout{display:block;min-height:0}.workspace-nav{position:sticky;top:0;z-index:5;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;padding:8px 10px;min-height:0;max-height:none;border-right:0;border-bottom:1px solid #e1e6ea;background:#fafbfdf5;backdrop-filter:blur(10px)}.workspace-nav button{justify-content:center;min-height:42px;padding:8px 4px;gap:5px;text-align:center}.workspace-nav button strong{font-size:10px}.workspace-nav .workspace-icon{width:17px;height:20px;font-size:17px}.workspace-body{padding:12px 10px}.collection-main{padding:16px 12px}.filemanager .section-heading h2{font-size:19px}.workspace-body>.workspace-panel,.workspace-body>.device-panel,.workspace-body>.remote-workspace,.workspace-body>.extra-tools{padding:16px}.file-toolbar .el-button{font-size:11px}.file-filters{gap:8px}.file-filters .search-label{flex-basis:100%}.selection-preview .preview-picture{width:120px;height:145px;margin-right:15px}.selection-preview .preview-picture img{max-height:130px}.transfer-panel{position:static}.device-info-grid{grid-template-columns:1fr 1fr}.filemanager>.notice{margin:10px}.workspace-body>.workspace-panel>summary,.workspace-body>.device-panel>summary,.workspace-body>.remote-workspace>summary{font-size:17px}.el-dialog{max-width:96vw}.filemanager .file-navigation .el-button{min-height:32px}.filemanager .page-size select{min-height:34px}.filemanager .backup-hint{font-size:11px}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}

.sidebar-device{padding:22px 10px;margin-top:15px;border-top:1px solid #e3e8ec;font-size:11px;color:#6c7984}.sidebar-caption{font-size:9px;letter-spacing:.13em;color:#99a3ab}.sidebar-device strong{font-size:12px;color:#485b68}.sidebar-device p{line-height:1.6}.sidebar-path{overflow-wrap:anywhere}.sidebar-device progress{width:100%;height:5px;accent-color:#748e84;display:block;margin:12px 0}.workspace-nav .sidebar-upload{border:1px dashed #b7c5ce;background:white;justify-content:center;text-align:center;font-size:12px;margin-top:15px}.workspace-nav .sidebar-upload:disabled{opacity:.5;cursor:default}.background-work{padding:12px 16px;margin:0 0 12px;background:#eef5f2;border-radius:8px;font-size:12px}.background-work button{border:0;background:transparent;color:#397262;cursor:pointer;text-decoration:underline}@media(max-width:650px){.sidebar-device{display:none}}
.mobile-preview-close{display:none}@media(max-width:960px){.selection-context.has-selection{position:fixed;bottom:0;left:0;right:0;z-index:20;max-height:50svh;overflow:auto;border:1px solid #d7e0e5;border-radius:16px 16px 0 0;background:white;box-shadow:0 -10px 40px #20313e24;padding-bottom:env(safe-area-inset-bottom)}.selection-context.has-selection .mobile-preview-close{display:block;position:sticky;top:0;z-index:1;margin:0 0 0 auto;padding:12px 18px;border:0;background:white;color:#506b7a;font:inherit;font-size:12px;cursor:pointer}.selection-context.has-selection .selection-preview{padding-top:4px}.selection-context.has-selection .preview-caption{font-size:10px}.selection-context.has-selection .preview-eyebrow{margin-bottom:10px}}
.sample-note{padding:10px 12px;border-left:3px solid #7596ac;background:#edf4f8;color:#294c64;font-size:.8rem;line-height:1.5;overflow-wrap:anywhere}
:root {
  --shell-paper:#f6f5ef; --shell-rule:#d7dfd7; --shell-teal:#185c52; --shell-teal-wash:#e6f2eb;
  --shell-indigo:#484571; --shell-indigo-wash:#eeedf7;
  --el-color-primary:#21675b; --el-color-primary-dark-2:#194e45; --el-color-primary-light-3:#548a7f;
  --el-color-primary-light-5:#86aca2; --el-color-primary-light-7:#b6cec5;
  --el-color-primary-light-8:#d1e1d9; --el-color-primary-light-9:#ebf3ee;
}
body,.filemanager { background:var(--shell-paper); }
.app-header,.version-context,.quick-status { background:#fffdf7; border-color:var(--shell-rule); }
.app-header h1 { color:#173c37; }
.app-eyebrow,.section-eyebrow,.sidebar-caption { color:#536961; }
.brand-mark { background:#23594e; color:#f1f6dc; }
.workspace-nav { background:#faf9f3; border-color:var(--shell-rule); }
.workspace-nav button strong { color:#31453f; font-size:13px; }
.workspace-nav button small { color:#54695f; font-size:11px; }
.workspace-nav button:not(:disabled):hover { background:#edf2e9; }
.workspace-nav button[aria-current="page"] { background:#dfede3; color:var(--shell-teal); box-shadow:inset 3px 0 var(--shell-teal); }
.workspace-nav button[aria-current="page"] strong,.workspace-nav button[aria-current="page"] .workspace-icon { color:#174b42; }
.workspace-nav .workspace-icon { color:#537069; }
.files-workspace,.workspace-body>.workspace-panel,.workspace-body>.device-panel,.workspace-body>.remote-workspace,.workspace-body>.extra-tools { border-color:var(--shell-rule); }
.filemanager .section-heading h2,.workspace-body .extra-tools h2 { color:#20473d; }
.filemanager .el-table { --el-table-header-bg-color:#f0f5ee; --el-table-row-hover-bg-color:#f0f7f1; }
.filemanager .el-table th.el-table__cell { color:#4a6359; font-size:12px; }
.file-symbol { color:#52796c; }
.connection-guide { background:#f1f7f0; border-style:solid; border-color:#c7dbcb; }
.connection-guide-symbol { color:#266353; background:transparent; }
.connection-guide p,.extra-tools>p { color:#536860; }
#update-workspace>summary,#device-overview>summary { color:var(--shell-indigo); }
.update-steps>div>span { color:var(--shell-indigo); background:var(--shell-indigo-wash); }
.start-actions { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; margin:14px 24px; }
.start-actions button {
  --action-ink:#194f43; --action-border:#accbbb; --action-wash:var(--shell-teal-wash);
  display:grid; grid-template-columns:72px minmax(0,1fr) auto; align-items:center; gap:12px;
  padding:12px 17px 12px 10px; text-align:start; border:1px solid var(--action-border); border-radius:13px;
  background:var(--action-wash); color:var(--action-ink); cursor:pointer; font:inherit;
}
.start-actions .start-firmware { --action-ink:#45436c; --action-border:#c7c5db; --action-wash:var(--shell-indigo-wash); }
.start-actions button::after { content:""; width:7px; height:7px; border:solid currentColor; border-width:2px 2px 0 0; transform:rotate(45deg); }
.start-actions button:hover { border-color:var(--action-ink); box-shadow:0 2px 6px #243e3b12; }
.start-actions button:focus-visible { outline:3px solid var(--action-ink); outline-offset:3px; }
.action-art { display:block; width:72px; height:54px; image-rendering:pixelated; }
.action-copy { min-width:0; display:grid; gap:4px; overflow-wrap:anywhere; }
.action-copy strong { font-size:1rem; line-height:1.25; }
.action-copy>span { font-size:.82rem; line-height:1.45; color:#4e6058; }
.start-firmware .action-copy>span { color:#58576e; }
@media(max-width:650px) {
  .app-header { gap:8px; }
  .header-tools { width:auto; min-width:0; max-width:100%; margin-inline-start:auto; justify-content:flex-end; flex-wrap:wrap; }
  .header-language,.header-language .el-dropdown,.header-language .el-tooltip__trigger { min-width:0; max-width:100%; }
  .header-language .el-button,.header-tools>.el-button { max-width:100%; height:auto; white-space:normal; overflow-wrap:anywhere; line-height:1.25; }
  .header-language .el-button,.header-tools>.el-button,.quick-status button { min-height:44px; }
  .workspace-nav { gap:4px; padding:6px 8px; background:#faf9f3; }
  .workspace-nav button { min-height:46px; padding:5px 3px; gap:3px; }
  .workspace-nav button strong { font-size:12px; line-height:1.25; }
  .workspace-nav button[aria-current="page"] { box-shadow:inset 0 -3px var(--shell-teal); }
  .start-actions { grid-template-columns:1fr; margin:10px; gap:7px; }
  .start-actions button { grid-template-columns:48px minmax(0,1fr) auto; padding:9px 13px 9px 7px; gap:8px; }
  .action-art { width:48px; height:36px; }
  .action-copy { gap:2px; }
  .action-copy strong { font-size:.91rem; }
  .action-copy>span { font-size:.78rem; line-height:1.35; }
  .figure-import { scroll-margin-top:8rem; }
}
@media(max-width:430px) {
  .app-header { flex-direction:column; align-items:stretch; padding:10px 14px 6px; }
  .header-tools { flex-direction:row-reverse; justify-content:flex-end; align-self:start; margin-inline-start:0; gap:7px; }
}
.status-links { display:flex; flex-wrap:wrap; align-items:center; gap:6px 16px; }
.guide-link { color:#285d58; font-size:.875rem; font-weight:600; line-height:1.45; text-underline-offset:.18em; }
.guide-link:hover { color:#16443b; }
.guide-link:focus-visible { outline:3px solid #317b67; outline-offset:3px; }
.status-links .guide-link { font-size:.8rem; }

/* The native control is reset to allow choosing identical files again. Keep it
 * keyboard accessible, but render only our authoritative Vue selection count. */
.sync-picker-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:8px 0}.sync-picker-grid .sync-pick-action{position:relative;display:grid;place-items:center;min-height:44px;margin:0;padding:6px 10px;text-align:center;background:#f3f8f6;color:#164e55;border:1px solid #b9ced0;border-radius:7px;cursor:pointer}.sync-pick-action input[type=file]{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:pointer}.sync-pick-action:focus-within{outline:2px solid #268892;outline-offset:2px}.sync-pick-action.pick-disabled{opacity:.55;cursor:default}.sync-pick-action input:disabled{cursor:default}.sync-selection-count{font-weight:600;color:#315b62}.sync-picker-grid span{overflow-wrap:anywhere}@media(max-width:350px){.sync-picker-grid{grid-template-columns:1fr}}
.extras-actions {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,15rem),1fr));gap:.6rem}
.extras-actions button {text-align:left;background:#fff;border:1px solid #becdc3;border-radius:8px;padding:.7rem 1rem;color:#254238;cursor:pointer}
.extras-actions small {display:block;margin-top:.25rem}
.workspace-nav button[aria-current="location"] {background:#dfede3;color:#174b42}
</style>
<style src="./styles/workspaces.css"></style>
<style src="./styles/async-component.css"></style>
<style src="./styles/directory-list.css"></style>

<style>
.upload-dropzone {
  border: 1px dashed #cbd5dd;
  background: #fafbfc;
  border-radius: 10px;
  padding: 18px 12px;
  text-align: center;
}
.upload-dropzone p { margin: 8px 0 14px; }
.upload-dropzone[aria-busy="true"] { opacity: .8; }
.upload-dropzone .upload-dropzone-hint { text-align: left; }
.sync-compare-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.sync-compare-actions>p{flex-basis:100%;margin:0}.sync-compare-actions .el-button{margin:0;white-space:normal;min-height:42px;height:auto}.sync-measurement{display:grid;gap:2px;padding:8px 10px;background:#edf5f3;border-left:3px solid #236154;font-size:.85rem}.sync-entry-text{display:grid;gap:2px}.sync-entry-state{color:#526d70;font-size:.75rem}.sync-entry-name{overflow-wrap:anywhere;font-size:.88rem}.connected-quick-actions{display:flex;gap:8px;margin:8px 12px;flex-wrap:wrap}.connected-quick-actions button{min-height:44px;border:1px solid #b9ced0;border-radius:8px;background:#f3f8f6;color:#16535a;padding:8px 14px;font:inherit;flex:1 1 auto}
@media(max-width:650px){.sync-dialog-compact.el-dialog{--el-dialog-padding-primary:12px;margin:3vh auto;width:96vw!important}.sync-dialog-compact .el-dialog__body{font-size:.88rem;line-height:1.4}.sync-dialog-compact .el-dialog__header{margin:0;padding-bottom:8px}.sync-dialog-compact p{margin:7px 0}.sync-dialog-compact .backup-resume{padding:8px;margin:7px 0}.sync-dialog-compact .sync-filter{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:8px 0}.sync-dialog-compact .sync-filter button{min-height:44px;padding:5px;font-size:.8rem;overflow-wrap:anywhere}.sync-dialog-compact .sync-entry{padding:7px 6px;gap:4px}.sync-dialog-compact .sync-entry label{display:flex;gap:6px;align-items:flex-start}.sync-dialog-compact .sync-entry label>input{flex:0 0 auto;width:20px;height:20px}.sync-dialog-compact .sync-entry-name{font-size:.83rem;word-break:break-word}.sync-dialog-compact .sync-entries{max-height:42dvh;margin:8px 0}.sync-dialog-compact .selection-actions{gap:5px;margin:7px 0}.sync-dialog-compact .selection-actions button{min-height:44px;padding:5px 8px}.sync-dialog-compact .sync-pages button{min-height:44px}.sync-dialog-compact .sync-picker{margin:6px 0}.sync-dialog-compact .sync-compare-actions .el-button{flex:1 1 100%;min-height:44px}.sync-dialog-compact .sync-plan>.el-button--primary{width:100%;white-space:normal;height:auto;min-height:44px;margin-top:8px}.sync-dialog-compact .sync-plan>label{display:block;margin:7px 0}.filemanager .app-subtitle{display:none}.filemanager .version-context{margin:0;padding:3px 10px;gap:4px}.filemanager .version-context span{padding:3px 6px}.filemanager .quick-status{margin:4px 0}.filemanager .workspace-nav{grid-template-columns:repeat(4,minmax(0,1fr))}.filemanager .workspace-nav>button{min-height:48px}.filemanager .workspace-body{padding-top:8px}.filemanager .start-actions .action-art{width:40px;height:30px}.filemanager .start-actions .action-copy>span{display:none}}
</style>
<style src="./styles/color-studio.css"></style>
