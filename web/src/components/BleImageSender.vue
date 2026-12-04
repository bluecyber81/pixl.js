<template>
  <section class="image-sender" :aria-busy="loading || exporting">
    <div class="stream-heading"><div><p class="stream-eyebrow">LCD · 128 × 64</p><h2>{{ text.title }}</h2></div><span class="stream-tag">DE3.100 / App673+</span></div>
    <p class="stream-intro">{{ text.intro }}</p>
    <ol class="stream-steps"><li>{{ text.step1 }}</li><li>{{ text.step2 }}</li><li>{{ text.step3 }}</li></ol>
    <p v-if="blocked" class="stream-notice" role="status">{{ text.blocked }}</p>
    <p v-if="unavailable" class="stream-notice" role="status">{{ text.errors[unavailable] }}</p>
    <div class="stream-connection">
      <button v-if="!active" type="button" class="stream-primary" @click="connectStream" :disabled="blocked || !!unavailable || exporting || displayPhase === 'requesting'">{{ text.connect }}</button>
      <button v-else type="button" @click="stopStream('stopped')">{{ phase === 'connecting' ? text.cancel : text.disconnect }}</button>
      <span class="stream-state" :class="{'stream-online': connected}" role="status" aria-live="polite">{{ text.states[phase] || text.states.idle }}<template v-if="connected && deviceName"> · {{ deviceName }}</template></span>
    </div>
    <p v-if="error" class="stream-notice" :role="error === 'STREAM_NO_SELECTION' ? 'status' : 'alert'">{{ text.errors[error] || text.errors.STREAM_CONNECT_FAILED }}</p>
    <div class="stream-layout">
      <div class="stream-preview-card">
        <div class="stream-preview-heading"><h3>{{ text.preview }}</h3><span>128 × 64 px</span></div>
        <canvas ref="preview" class="stream-preview" width="128" height="64" role="img" :aria-label="previewLabel"></canvas>
        <p class="stream-source-name">{{ sourceName }}</p>
        <p v-if="sourceKind === 'text' && textLayout" class="stream-hint" role="status">{{ text.textPage }} {{ textRenderedPage + 1 }} {{ text.textOf }} {{ textLayout.pages.length }}</p>
        <p class="stream-hint">{{ text.previewHint }}</p>
        <video ref="video" v-show="sourceKind === 'video'" class="stream-video" :controls="!exporting" muted playsinline preload="auto" :loop="loopVideo" :aria-label="text.videoOriginal" @play="onVideoPlay" @pause="onVideoPause" @seeked="refreshPreview" @loadeddata="refreshPreview" @ended="onVideoEnded" @error="onMediaError"></video>
        <p v-if="sourceKind === 'video'" class="stream-hint">{{ text.videoHint }}</p>
        <video ref="displayVideo" class="stream-display-video" muted playsinline aria-hidden="true"></video>
      </div>
      <div class="stream-controls">
        <div class="stream-dropzone" :class="{'stream-dragging': dragging}" @dragover.prevent="dragging = !selectionLocked" @dragleave.prevent="dragging = false" @drop.prevent="dropFile">
          <label class="stream-file-label">{{ text.choose }}<input ref="fileInput" type="file" accept="image/png,image/jpeg,image/webp,image/bmp,image/gif,image/avif,video/*,.png,.jpg,.jpeg,.webp,.bmp,.gif,.avif,.mp4,.webm,.mov,.m4v,.ogv" @change="chooseFile" :disabled="selectionLocked" /></label>
          <p class="stream-hint">{{ text.dropHint }}</p>
        </div>
        <div class="stream-source-actions">
          <button type="button" @click="selectGenerated('ticker')" :aria-pressed="sourceKind === 'ticker'" :disabled="selectionLocked">{{ text.ticker }}</button>
          <button type="button" @click="selectGenerated('text')" :aria-pressed="sourceKind === 'text'" :disabled="selectionLocked">{{ text.textPages }}</button>
          <button type="button" @click="selectDemo" :disabled="selectionLocked">{{ text.demo }}</button><button type="button" @click="resetSender" :disabled="selectionLocked">{{ text.reset }}</button>
        </div>
        <fieldset v-if="sourceKind === 'ticker'" class="stream-options stream-ticker" :disabled="selectionLocked">
          <legend>{{ text.ticker }}</legend>
          <label>{{ text.tickerMessage }}<input ref="tickerInput" v-model="tickerText" type="text" maxlength="120" autocomplete="off" :placeholder="text.tickerPlaceholder" /></label>
          <label>{{ text.tickerSpeed }}<select v-model.number="tickerSpeed">
            <option :value="24">{{ text.slow }}</option><option :value="40">{{ text.normal }}</option><option :value="60">{{ text.fast }}</option>
          </select></label>
          <button type="button" :disabled="!tickerLayout" @click="toggleTickerPreview">{{ tickerPreviewing ? text.pausePreview : text.playPreview }}</button>
        </fieldset>
        <fieldset v-if="sourceKind === 'text'" class="stream-options stream-text-pages" :disabled="selectionLocked">
          <legend>{{ text.textPages }}</legend>
          <label>{{ text.textMessage }}<textarea ref="textInput" v-model="pageText" rows="5" maxlength="2048" :placeholder="text.textPlaceholder"></textarea></label>
          <label>{{ text.textFont }}<select v-model.number="textFontSize"><option :value="10">{{ text.textSmall }}</option><option :value="12">{{ text.textMedium }}</option><option :value="16">{{ text.textLarge }}</option></select></label>
          <p class="stream-hint">{{ text.textWrapHint }}</p>
          <p v-if="textValidation.error" class="stream-notice" role="alert">{{ text.errors[textValidation.error] }}</p>
          <p v-else-if="!textLayout" class="stream-hint">{{ text.textEmpty }}</p>
          <div v-if="textLayout" class="stream-page-navigation">
            <button type="button" @click="setTextPage(textPageIndex - 1)" :disabled="textPageIndex === 0">{{ text.textPrevious }}</button>
            <label>{{ text.textPage }}<select :value="textPageIndex" @change="setTextPage(Number($event.target.value))"><option v-for="(_, index) in textLayout.pages" :key="index" :value="index">{{ index + 1 }} {{ text.textOf }} {{ textLayout.pages.length }}</option></select></label>
            <button type="button" @click="setTextPage(textPageIndex + 1)" :disabled="textPageIndex === textLayout.pages.length - 1">{{ text.textNext }}</button>
          </div>
          <label class="stream-check"><input v-model="textAutoAdvance" type="checkbox" />{{ text.textAuto }}</label>
          <label>{{ text.textSeconds }}<input v-model.number="textPageSeconds" type="number" min="1" max="30" step="1" /></label>
          <p v-if="!textTimingValid" class="stream-hint" role="status">{{ text.errors.TEXT_PAGE_TIMING }}</p>
          <button type="button" :disabled="!textLayout || !textTimingValid" @click="toggleTextPreview">{{ textPreviewing ? text.textPreviewStop : text.textPreviewStart }}</button>
        </fieldset>
        <section class="stream-display-source" :aria-label="text.displayTitle">
          <button v-if="!['requesting', 'live'].includes(displayPhase)" type="button" @click="selectDisplaySource" :disabled="selectionLocked || !!displayUnavailable || loading">{{ text.displaySelect }}</button>
          <button v-else type="button" @click="stopDisplaySource">{{ displayPhase === 'requesting' ? text.displayCancel : text.displayStop }}</button>
          <p class="stream-hint" role="status" aria-live="polite">{{ text.displayStatuses[displayPhase] }}<template v-if="displayLabel"> · {{ displayLabel }}</template><template v-if="displaySurface"> · {{ text.displaySurface[displaySurface] }}</template></p>
          <p v-if="displayUnavailable" class="stream-hint">{{ text.errors[displayUnavailable] }}</p>
          <p class="stream-hint">{{ text.displayHint }}</p><p class="stream-hint">{{ text.displaySupport }}</p>
          <p v-if="sourceKind === 'display'" class="stream-hint">{{ text.displayPrivacy }}</p>
        </section>
        <p class="stream-hint">{{ text.local }}</p>
        <p v-if="sessionNotice" class="stream-hint" role="status">{{ text.sessionNotices[sessionNotice] }}</p>
        <p v-if="loading" role="status">{{ text.loading }}</p>
        <fieldset class="stream-options" :disabled="loading || exporting"><legend>{{ text.imageSettings }}</legend>
          <label>{{ text.fit }}<select v-model="fit" @change="refreshPreview"><option value="fit">{{ text.fitOptions.fit }}</option><option value="crop">{{ text.fitOptions.crop }}</option><option value="stretch">{{ text.fitOptions.stretch }}</option></select></label>
          <label>{{ text.rotation }}<select v-model.number="rotation" @change="refreshPreview"><option :value="0">0°</option><option :value="90">90°</option><option :value="180">180°</option><option :value="270">270°</option></select></label>
          <label>{{ text.conversion }}<select v-model="dither" @change="refreshPreview"><option value="threshold">{{ text.thresholdMode }}</option><option value="bayer">{{ text.bayerMode }}</option></select></label>
          <label>{{ text.threshold }} <output>{{ threshold }}</output><input v-model.number="threshold" type="range" min="0" max="255" step="1" @input="refreshPreview" /></label>
          <label class="stream-check"><input v-model="invert" type="checkbox" @change="refreshPreview" />{{ text.invert }}</label>
          <p v-if="dither === 'bayer'" class="stream-hint">{{ text.bayerHint }}</p>
        </fieldset>
        <fieldset v-if="!['image', 'text'].includes(sourceKind) || textAutoAdvance" class="stream-options" :disabled="exporting"><legend>{{ text.playSettings }}</legend>
          <label>{{ adaptive ? text.fpsMaximum : text.fps }}<select v-model.number="fps" :disabled="sending"><option :value="1">1</option><option :value="2">2</option><option :value="5">5</option><option :value="10">10</option><option :value="15">15</option></select></label>
          <label v-if="sourceKind === 'video'" class="stream-check"><input v-model="loopVideo" type="checkbox" />{{ text.loop }}</label>
          <label class="stream-check"><input v-model="adaptive" type="checkbox" :disabled="sending" />{{ text.adaptive }}</label>
          <p class="stream-hint">{{ adaptive ? text.adaptiveHint : text.fpsHint }}</p>
        </fieldset>
        <p class="stream-hint">{{ optionsStored ? text.optionsSaved : text.optionsSession }}</p>
        <div class="stream-send-actions"><button type="button" class="stream-primary" @click="startSending" :disabled="!canSend">{{ sendLabel }}</button><button v-if="sending" type="button" @click="stopStream('stopped')">{{ text.stop }}</button></div>
        <p v-if="notice" class="stream-receipt" role="status" aria-live="polite">{{ text.notices[notice] }}</p>
        <p v-if="sentFrames" class="stream-stats">{{ text.sent }}: <strong>{{ sentFrames }}</strong><template v-if="sentFrames > 1"> · {{ text.actualFps }}: {{ measuredFps }}</template><template v-if="sending && adaptive && adaptiveTarget"> · {{ text.adaptiveTarget }}: {{ adaptiveTarget }}</template></p>
      </div>
    </div>
    <details class="stream-export"><summary>{{ text.exportTitle }}</summary>
      <p>{{ text.exportIntro }}</p>
      <fieldset class="stream-options" :disabled="loading || exporting || sending"><legend>{{ text.exportClip }}</legend>
        <template v-if="sourceKind === 'video'"><label>{{ text.clipStart }}<input v-model.number="clipStart" type="number" min="0" :max="mediaDuration || undefined" step="0.1" /></label><label>{{ text.clipEnd }}<input v-model.number="clipEnd" type="number" min="0" :max="mediaDuration || undefined" step="0.1" /></label><p v-if="mediaDuration" class="stream-hint">{{ text.videoDuration }}: {{ mediaDuration.toFixed(1) }} s</p></template>
        <label v-else-if="sourceKind === 'demo'">{{ text.demoDuration }}<input v-model.number="clipEnd" type="number" min="0.1" step="0.1" /></label>
        <p v-else-if="sourceKind === 'ticker'" class="stream-hint">{{ tickerLayout ? text.tickerExport : text.tickerEmpty }}</p>
        <template v-else-if="sourceKind === 'text'"><label class="stream-check"><input v-model="textExportAll" type="checkbox" />{{ text.textExportAll }}</label><p class="stream-hint">{{ text.textExportHint }}</p><p v-if="textExportAll" class="stream-hint">{{ text.textExportRate }}</p></template>
        <p v-else-if="sourceKind === 'display'" class="stream-hint">{{ text.displayExport }}</p>
        <p v-else class="stream-hint">{{ text.stillExport }}</p>
        <p v-if="exportValidation.plan" class="stream-export-size">{{ exportValidation.plan.frames }} {{ text.frames }} · {{ formatBytes(exportValidation.plan.bytes) }} · {{ exportValidation.plan.fps }} {{ text.fpsUnit }}</p>
        <p v-else-if="exportValidation.error" class="stream-hint" role="status">{{ text.errors[exportValidation.error] }}</p>
        <p class="stream-hint">{{ sourceKind === 'ticker' ? text.tickerLimit : text.exportLimit }}</p>
      </fieldset>
      <div class="stream-send-actions"><button type="button" @click="startExport" :disabled="!canExport">{{ text.exportStart }}</button><button v-if="exporting" type="button" @click="cancelExport('cancelled')">{{ text.exportCancel }}</button></div>
      <div v-if="exporting" class="stream-export-progress" role="status"><progress :value="exportCompleted" :max="exportTotal || 1" :aria-label="text.exportProgress"></progress><span>{{ exportCompleted }} / {{ exportTotal }} {{ text.frames }}</span></div>
      <p v-if="exportError" class="stream-notice" role="alert">{{ text.errors[exportError] || text.errors.EXPORT_FAILED }}</p>
      <p v-if="exportNotice" class="stream-receipt" role="status">{{ text.exportNotices[exportNotice] }}</p>
      <p v-if="exportUrl" class="stream-export-download"><a :href="exportUrl" :download="exportFileName">{{ text.exportSave }} · {{ exportFileName }}</a><span>{{ formatBytes(exportBytes) }}</span></p>
      <p class="stream-hint">{{ text.exportDestination }}</p>
    </details>
    <details class="stream-help"><summary>{{ text.helpTitle }}</summary><p>{{ text.help }}</p><p>{{ text.hideHint }}</p><p>{{ text.imageHint }}</p></details>
  </section>
</template>
<script>
import { BleImageStream, rgbaToFrame, frameToRgba } from '../lib/ble-image-stream.js';
import { createFramePump, demoRgba, drawMediaFrame, loadLocalMedia, measureTicker, drawTicker } from '../lib/stream-media.js';
import { readStreamOptions, saveStreamOptions, resetStreamOptions } from '../lib/stream-options.js';
import { streamSession, STREAM_SESSION_MAX_FILE_BYTES } from '../lib/stream-session.js';
import { planPlayerExport, createPlayerExport, playerExportName, seekVideoFrame } from '../lib/stream-player-export.js';
import { layoutTextPages, drawTextPage, textPageAt } from '../lib/stream-text-pages.js';
import { createDisplaySource, displayCaptureCapability } from '../lib/stream-display-source.js';
import { mediaFeatureText } from '../lib/stream-media-text.js';

const TEXT = {
  de_DE: {
    tickerLimit:'Maximal 1 MiB. Für kleinere Dateien weniger Bilder pro Sekunde wählen, das Tempo erhöhen oder den Text kürzen.',
    title:'Bild, Video & Lauftext ans LCD', intro:'Wähle ein Bild oder Video oder gib einen Lauftext ein. Du kannst die Vorschau über Bluetooth auf dein LCD senden oder als Animation speichern.',
    ticker:'Lauftext', tickerMessage:'Dein Text (bis zu 120 Zeichen)', tickerPlaceholder:'Zum Beispiel: Grüße vom Allmiibo!', tickerSpeed:'Tempo', slow:'Langsam', normal:'Normal', fast:'Schnell', playPreview:'Vorschau abspielen', pausePreview:'Vorschau anhalten', sendTicker:'Lauftext senden', tickerExport:'Die Datei enthält einen vollständigen Textdurchlauf. Für Endloswiedergabe „Endlosschleife“ im Player einschalten.', tickerEmpty:'Gib einen Text für die Vorschau ein.',
    step1:'Dateiverbindung und Fernbedienung trennen.', step2:'Am LCD im Hauptmenü „BLE-Bildempfang“ öffnen.', step3:'Hier verbinden, Vorschau prüfen und Senden starten.',
    blocked:'Eine andere Verbindung oder Übertragung ist noch aktiv. Trenne die Dateiverbindung oben auf der Seite beziehungsweise die Fernbedienung in ihrem Bereich. Warte laufende Übertragungen ab; die Vorschau kannst du bereits vorbereiten.',
    connect:'Mit Bildempfang verbinden', cancel:'Verbindung abbrechen', disconnect:'Verbindung trennen',
    states:{idle:'Nicht verbunden',connecting:'Bildempfang wird verbunden …',connected:'Bildempfang bereit',error:'Verbindung beendet'},
    preview:'LCD-Vorschau',previewAlt:'Schwarz-Weiß-Vorschau mit 128 mal 64 Pixeln für das LCD',previewHint:'So wird das Bild umgerechnet. Die Taste rechts am Gerät kann die Anzeige zusätzlich invertieren.',
    choose:'Bild oder Video auswählen',demo:'Demo verwenden',demoName:'Demo · Kreis und Welle',local:'Datei und Text werden lokal verarbeitet.',loading:'Datei wird geladen …',
    imageSettings:'Bild anpassen',fit:'Bildformat',fitOptions:{fit:'Ganzes Bild einpassen',crop:'Bildfüllender Ausschnitt',stretch:'Auf 128 × 64 strecken'},threshold:'Hell-Dunkel-Grenze',invert:'Schwarz und Weiß tauschen',
    playSettings:'Wiedergabe',fps:'Ziel: Bilder pro Sekunde',loop:'Video wiederholen',fpsHint:'Die tatsächliche Bildrate hängt von Bluetooth und dem Bildinhalt ab. Beginne mit 5 Bildern/s.',
    videoOriginal:'Originalvideo zur Vorschau',videoHint:'Das Originalvideo ist stumm. Starte die Übertragung mit „Video senden“. Bei langsamer Verbindung werden Zwischenbilder ausgelassen.',
    sendImage:'Bild senden',startDemo:'Demo senden',startVideo:'Video senden',stop:'Senden stoppen',sent:'Gesendete Bilder',actualFps:'Ø Bilder/s',
    notices:{imageSent:'Bild übertragen. Du kannst die Vorschau ändern und erneut senden.',stopped:'Übertragung gestoppt und Verbindung getrennt.',hidden:'Übertragung gestoppt, weil die Seite verlassen oder ausgeblendet wurde. Zum Fortsetzen erneut verbinden.',ended:'Video beendet; Verbindung getrennt.',paused:'Video pausiert; Übertragung gestoppt und Verbindung getrennt.'},
    helpTitle:'Bedienung am Gerät und weitere Hinweise',help:'Der Bildempfang ist für LCD-Firmware DE3.100/App673 oder neuer vorgesehen. Am Gerät schaltet links die Bildinformationen um, rechts invertiert die Anzeige und Mitte beendet den Bildempfang. Nach dem Trennen im Browser kannst du mit der Mitteltaste zur normalen Bedienung zurückkehren.',
    hideHint:'Beim Wechsel in einen anderen Bereich, beim Ausblenden der Seite oder bei einem Verbindungsfehler wird die Übertragung beendet. Es gibt keine automatische Wiederaufnahme.',imageHint:'Aus einer GIF-Datei wird jeweils ein einzelnes Bild übertragen. Videos müssen von diesem Browser abspielbar sein, zum Beispiel MP4 oder WebM. OLED unterstützt diesen Bildempfang nicht.',
    errors:{STREAM_UNAVAILABLE:'Dieser Browser unterstützt Web Bluetooth nicht. Öffne die Seite in Chrome oder Edge auf einem unterstützten Computer oder Android-Gerät. Auf iPhone und iPad ist dieser Sender hier nicht verfügbar.',STREAM_INSECURE:'Bluetooth benötigt HTTPS oder den lokalen Portable-Dateimanager.',STREAM_NO_SELECTION:'Kein Gerät ausgewählt. Öffne am LCD „BLE-Bildempfang“ und wähle es beim nächsten Verbinden aus.',STREAM_PERMISSION:'Die Bluetooth-Berechtigung wurde nicht erteilt. Erlaube den Zugriff und verbinde erneut.',STREAM_WRONG_DEVICE:'Das gewählte Gerät passt nicht zum LCD-Bildempfang. Öffne „BLE-Bildempfang“ auf deinem Allmiibo und wähle dieses Gerät.',STREAM_BUSY:'Eine Bildübertragung ist bereits aktiv. Warte auf das Bild oder stoppe die Übertragung.',STREAM_CONNECT_FAILED:'Die Verbindung konnte nicht aufgebaut werden. Prüfe den Bildempfang am LCD und verbinde erneut.',STREAM_UNSUPPORTED:'Das Gerät stellt den benötigten Bildempfang nicht bereit. Prüfe LCD-Firmware DE3.100/App673 und öffne „BLE-Bildempfang“.',STREAM_HANDSHAKE_TIMEOUT:'Das Gerät hat den Bildempfang nicht bestätigt. Öffne am LCD „BLE-Bildempfang“ mit DE3.100/App673 oder neuer und verbinde erneut. Es wurden keine Bilddaten gesendet.',STREAM_ACK_TIMEOUT:'Eine Bestätigung des Geräts blieb aus. Die Übertragung wurde beendet. Prüfe Abstand und Bildempfang und verbinde erneut.',STREAM_PROTOCOL:'Die Antwort des Geräts war nicht gültig. Die Übertragung wurde beendet; verbinde den Bildempfang erneut.',STREAM_DISCONNECTED:'Die Bluetooth-Verbindung wurde getrennt. Öffne bei Bedarf den Bildempfang und verbinde erneut.',STREAM_CANCELLED:'Die Verbindung wurde abgebrochen.',STREAM_FRAME_INVALID:'Die Vorschau konnte nicht als 128×64-Bild gesendet werden. Wähle die Datei erneut.',MEDIA_TYPE:'Wähle eine Bild- oder Videodatei, zum Beispiel PNG, JPEG, MP4 oder WebM. SVG-Dateien werden hier nicht verwendet.',MEDIA_DECODE:'Der Browser konnte diese Datei nicht öffnen. Probiere PNG oder JPEG für Bilder beziehungsweise ein hier abspielbares MP4- oder WebM-Video.',MEDIA_DIMENSIONS:'Die Bildgröße wird nicht unterstützt. Verwende ein Bild oder Video mit höchstens 40 Millionen Pixeln pro Bild.',MEDIA_TIMEOUT:'Die Datei konnte nicht rechtzeitig geladen werden. Wähle sie erneut oder probiere eine andere Datei.',MEDIA_UNSUPPORTED:'Die Medienvorschau wird in diesem Browser nicht unterstützt.',MEDIA_PLAY:'Das Video konnte nicht gestartet werden. Prüfe die Vorschau und starte erneut.',MEDIA_PREVIEW:'Die Vorschau konnte nicht gelesen werden. Wähle die Datei erneut.',MEDIA_CANCELLED:'Die Dateiauswahl wurde abgebrochen.'}
  },
  en: {
    tickerLimit:'Maximum 1 MiB. For a smaller file, reduce the frame rate, increase scrolling speed or shorten the message.',
    title:'Images, video & scrolling text on the LCD',intro:'Choose an image or video, or enter scrolling text. Send the preview to your LCD over Bluetooth or save it as an animation.',
    ticker:'Scrolling text', tickerMessage:'Your message (up to 120 characters)', tickerPlaceholder:'For example: Hello from Allmiibo!', tickerSpeed:'Speed', slow:'Slow', normal:'Normal', fast:'Fast', playPreview:'Play preview', pausePreview:'Pause preview', sendTicker:'Send scrolling text', tickerExport:'The file contains one full pass of the message. Turn on Loop in the player for continuous playback.', tickerEmpty:'Enter a message to preview.',
    step1:'Disconnect file transfer and remote control.',step2:'Open “BLE image stream” in the LCD main menu.',step3:'Connect here, check the preview, then start sending.',blocked:'Another connection or transfer is active. Disconnect file transfer at the top of this page, or remote control in its workspace. Wait for active transfers to finish; you can prepare the preview now.',
    connect:'Connect image receiver',cancel:'Cancel connection',disconnect:'Disconnect',states:{idle:'Disconnected',connecting:'Connecting image receiver …',connected:'Image receiver ready',error:'Connection ended'},
    preview:'LCD preview',previewAlt:'Monochrome 128 by 64 pixel preview for the LCD',previewHint:'This is the converted image. The right device button can also invert its display.',choose:'Choose image or video',demo:'Use demo',demoName:'Demo · circle and wave',local:'Files and text are processed on this device.',loading:'Loading file …',
    imageSettings:'Adjust image',fit:'Image format',fitOptions:{fit:'Fit whole image',crop:'Crop to fill',stretch:'Stretch to 128 × 64'},threshold:'Light/dark threshold',invert:'Swap black and white',playSettings:'Playback',fps:'Target frames per second',loop:'Loop video',fpsHint:'Actual frame rate depends on Bluetooth and image content. Start with 5 frames/s.',
    videoOriginal:'Original video preview',videoHint:'The original video is muted. Use “Send video” to begin transmission. Slow connections skip intermediate frames.',sendImage:'Send image',startDemo:'Send demo',startVideo:'Send video',stop:'Stop sending',sent:'Frames sent',actualFps:'Average frames/s',
    notices:{imageSent:'Image sent. You can adjust the preview and send it again.',stopped:'Transmission stopped and connection closed.',hidden:'Transmission stopped because the page was left or hidden. Reconnect to continue.',ended:'Video ended; connection closed.',paused:'Video paused; transmission stopped and connection closed.'},
    helpTitle:'Device controls and further information',help:'Image streaming requires LCD firmware DE3.100/App673 or newer. On the device, Left toggles image information, Right inverts the display, and Center exits the receiver. After disconnecting in the browser, use the center button to return to normal operation.',hideHint:'Changing workspace, hiding this page, or a connection failure ends transmission. It never resumes automatically.',imageHint:'A GIF file sends one individual image at a time. The browser must be able to play your video, for example MP4 or WebM. OLED does not support this image receiver.',
    errors:{STREAM_UNAVAILABLE:'This browser does not support Web Bluetooth. Open this page in Chrome or Edge on a supported computer or Android device. This sender is not available here on iPhone or iPad.',STREAM_INSECURE:'Bluetooth requires HTTPS or the local portable file manager.',STREAM_NO_SELECTION:'No device selected. Open “BLE image stream” on the LCD and select it when connecting again.',STREAM_PERMISSION:'Bluetooth permission was not granted. Allow access and reconnect.',STREAM_WRONG_DEVICE:'This device does not match the LCD image receiver. Open “BLE image stream” on your Allmiibo and choose that device.',STREAM_BUSY:'An image transfer is already running. Wait for the image or stop transmission.',STREAM_CONNECT_FAILED:'Could not connect. Check the LCD image receiver and reconnect.',STREAM_UNSUPPORTED:'This device does not provide the required receiver. Check for LCD firmware DE3.100/App673 and open “BLE image stream”.',STREAM_HANDSHAKE_TIMEOUT:'The device did not confirm image reception. Open “BLE image stream” on LCD firmware DE3.100/App673 or newer, then reconnect. No image data was sent.',STREAM_ACK_TIMEOUT:'A device acknowledgement did not arrive. Transmission ended. Check range and the receiver, then reconnect.',STREAM_PROTOCOL:'The device sent an invalid response. Transmission ended; reconnect the image receiver.',STREAM_DISCONNECTED:'Bluetooth disconnected. Open the image receiver if needed and reconnect.',STREAM_CANCELLED:'Connection cancelled.',STREAM_FRAME_INVALID:'The preview could not be sent as a 128×64 image. Select the file again.',MEDIA_TYPE:'Choose an image or video, such as PNG, JPEG, MP4, or WebM. SVG files are not used here.',MEDIA_DECODE:'The browser could not open this file. Try PNG or JPEG images, or a playable MP4 or WebM video.',MEDIA_DIMENSIONS:'Unsupported dimensions. Use an image or video with at most 40 million pixels per frame.',MEDIA_TIMEOUT:'The file did not load in time. Select it again or try another file.',MEDIA_UNSUPPORTED:'This browser cannot display the media preview.',MEDIA_PLAY:'The video could not start. Check the preview and try again.',MEDIA_PREVIEW:'The preview could not be read. Select the file again.',MEDIA_CANCELLED:'File selection cancelled.'}
  }
};
Object.assign(TEXT.de_DE, {
  fpsMaximum:'Höchstens Bilder pro Sekunde', adaptive:'Bildrate automatisch an die Verbindung anpassen', adaptiveTarget:'Auto-Ziel Bilder/s', adaptiveHint:'Die Übertragungszeit regelt die Bildrate bis zur gewählten Obergrenze. Bei einer langsameren Verbindung werden Zwischenbilder ausgelassen. Player-Dateien behalten die gewählte feste Bildrate.',
  dropHint:'Am Computer kannst du eine Datei auch hier ablegen.', reset:'Zurücksetzen', rotation:'Drehen', conversion:'Schwarz-Weiß-Umrechnung', thresholdMode:'Klare Flächen', bayerMode:'Punktraster für Fotos',
  bayerHint:'Das feste Raster kann Helligkeitsabstufungen besser zeigen. Feinere Muster brauchen eventuell mehr Übertragungszeit.',
  optionsSaved:'Bildoptionen werden auf diesem Gerät gemerkt. Zurücksetzen stellt die Ausgangswerte wieder her.', optionsSession:'Bildoptionen gelten für diese Sitzung; der Browser erlaubt hier keine dauerhafte Speicherung.',
  sessionNotices:{remembered:'Diese eine Datei bleibt für höchstens 30 Minuten in dieser geöffneten Seite verfügbar. Sie wird nicht dauerhaft gespeichert.',restored:'Deine lokale Datei wurde wiederhergestellt. Die Bluetooth-Verbindung und das Senden bleiben ausgeschaltet.',tooLarge:'Dateien über 128 MiB werden beim Bereichswechsel nicht gemerkt. Du kannst diese Datei trotzdem verwenden.'},
  exportTitle:'Für den Animationsplayer speichern', exportIntro:'Erstelle eine Player-Datei aus der eingestellten Vorschau. Das funktioniert lokal und benötigt keine Bluetooth-Verbindung.', exportClip:'Player-Datei vorbereiten', clipStart:'Anfang (Sekunden)', clipEnd:'Ende (Sekunden)', demoDuration:'Dauer (Sekunden)', videoDuration:'Videolänge', stillExport:'Ein einzelnes Bild wird als Player-Datei mit einem Bild gespeichert.', frames:'Bilder', fpsUnit:'Bilder/s', exportLimit:'Höchstens 1 MiB pro Export. Kürze den Ausschnitt oder reduziere die Bildrate, wenn die Datei zu groß wird.', exportStart:'Player-Datei erstellen', exportCancel:'Export abbrechen', exportProgress:'Fortschritt der Player-Datei', exportSave:'Datei speichern', exportDestination:'Speichere die fertige BIN-Datei und übertrage sie anschließend im Dateibereich nach E:/player/. Die normale Speicherplatzprüfung bleibt dabei erhalten. Es wird nichts automatisch auf das Gerät geschrieben.',
  exportNotices:{ready:'Player-Datei fertig. Mit „Datei speichern“ herunterladen.',cancelled:'Export abgebrochen. Es wurde keine unvollständige Datei bereitgestellt.',hidden:'Export abgebrochen, weil die Seite ausgeblendet wurde. Er startet nicht automatisch neu.'},
});
Object.assign(TEXT.en, {
  fpsMaximum:'Maximum frames per second', adaptive:'Adapt frame rate to the connection', adaptiveTarget:'Auto target frames/s', adaptiveHint:'Measured transfer time adjusts the frame rate up to your limit. Slower connections skip intermediate frames. Exported player files keep the selected fixed frame rate.',
  dropHint:'On a computer you can also drop one file here.', reset:'Reset', rotation:'Rotation', conversion:'Monochrome conversion', thresholdMode:'Clear shapes', bayerMode:'Photo dot pattern',
  bayerHint:'The fixed pattern can preserve tonal detail. Finer patterns may take longer to transfer.',
  optionsSaved:'Image options are remembered on this device. Reset restores the defaults.', optionsSession:'Image options apply to this session; the browser does not allow persistent storage here.',
  sessionNotices:{remembered:'This one file remains available in this open page for up to 30 minutes. It is not saved permanently.',restored:'Your local file was restored. Bluetooth and transmission remain off.',tooLarge:'Files over 128 MiB are not remembered when changing workspace. You can still use this file.'},
  exportTitle:'Save for the animation player', exportIntro:'Create a player file from the adjusted preview. This runs locally and needs no Bluetooth connection.', exportClip:'Prepare player file', clipStart:'Start (seconds)', clipEnd:'End (seconds)', demoDuration:'Duration (seconds)', videoDuration:'Video duration', stillExport:'A still image is saved as a single-frame player file.', frames:'frames', fpsUnit:'frames/s', exportLimit:'At most 1 MiB per export. Shorten the clip or reduce its frame rate if the file is too large.', exportStart:'Create player file', exportCancel:'Cancel export', exportProgress:'Player file progress', exportSave:'Save file', exportDestination:'Save the completed BIN file, then transfer it to E:/player/ in the Files workspace. The usual free-space check still applies. Nothing is written to the device automatically.',
  exportNotices:{ready:'Player file ready. Use “Save file” to download it.',cancelled:'Export cancelled. No incomplete file was made available.',hidden:'Export cancelled because the page was hidden. It will not restart automatically.'},
});
Object.assign(TEXT.de_DE.errors, {MEDIA_MULTIPLE:'Bitte genau eine Bild- oder Videodatei ablegen.',MEDIA_ROTATION:'Diese Bilddrehung wird nicht unterstützt.',EXPORT_RANGE:'Wähle einen gültigen Anfang und ein späteres Ende innerhalb des Videos.',EXPORT_TOO_LARGE:'Der Ausschnitt ist größer als 1 MiB. Kürze ihn oder wähle weniger Bilder pro Sekunde.',EXPORT_FRAME:'Ein Bild konnte nicht für die Player-Datei aufbereitet werden.',EXPORT_SEEK_TIMEOUT:'Das Video konnte die nächste Bildposition nicht rechtzeitig laden. Versuche einen kürzeren Ausschnitt oder eine andere Datei.',EXPORT_FAILED:'Die Player-Datei konnte nicht erstellt werden. Wähle die Datei erneut und versuche es noch einmal.'});
Object.assign(TEXT.en.errors, {MEDIA_MULTIPLE:'Please drop exactly one image or video file.',MEDIA_ROTATION:'This image rotation is not supported.',EXPORT_RANGE:'Choose a valid start and a later end within the video.',EXPORT_TOO_LARGE:'This clip exceeds 1 MiB. Shorten it or choose fewer frames per second.',EXPORT_FRAME:'A frame could not be prepared for the player file.',EXPORT_SEEK_TIMEOUT:'The video did not load the next frame position in time. Try a shorter clip or a different file.',EXPORT_FAILED:'The player file could not be created. Select the file again and retry.'});
export default {
  props:{locale:{type:String,default:'de_DE'},blocked:Boolean},emits:['active','sending','exporting'],
  data(){return {tickerText:'',tickerSpeed:40,tickerPreviewing:false,pageText:'',textFontSize:12,textPageIndex:0,textRenderedPage:0,textPageSeconds:3,textAutoAdvance:false,textExportAll:true,textPreviewing:false,displayPhase:'idle',displayLabel:'',displaySurface:'',displayUnavailable:displayCaptureCapability({secureContext:globalThis.isSecureContext,mediaDevices:globalThis.navigator?.mediaDevices}),...readStreamOptions(),phase:'idle',deviceName:'',error:'',notice:'',sourceKind:'demo',fileName:'',ready:true,loading:false,sending:false,sentFrames:0,measuredFps:'0.0',adaptiveTarget:'',dragging:false,optionsStored:true,sessionNotice:'',mediaDuration:0,clipStart:0,clipEnd:10,exporting:false,exportCompleted:0,exportTotal:0,exportError:'',exportNotice:'',exportUrl:'',exportBytes:0,exportFileName:'',unavailable:globalThis.isSecureContext === false ? 'STREAM_INSECURE' : !globalThis.navigator?.bluetooth?.requestDevice ? 'STREAM_UNAVAILABLE' : ''};},
  computed:{
    text(){const base=TEXT[this.locale] || TEXT.en,features=mediaFeatureText(this.locale);return {...base,...features,errors:{...base.errors,...features.errors}};},
    active(){return this.phase === 'connecting' || this.phase === 'connected';},
    connected(){return this.phase === 'connected';},
    selectionLocked(){return this.sending || this.exporting || this.phase === 'connecting' || this.displayPhase === 'requesting';},
    tickerLayout(){return this.sourceKind === 'ticker' ? measureTicker(this._context, this.tickerText) : null;},
    textValidation(){if(this.sourceKind !== 'text')return {};try{return {layout:layoutTextPages(this._context,this.pageText,{fontSize:this.textFontSize})};}catch(error){return {error:error.code || 'TEXT_PAGE_LENGTH'};}},
    textLayout(){return this.textValidation.layout || null;},
    textTimingValid(){return Number.isInteger(this.textPageSeconds) && this.textPageSeconds>=1 && this.textPageSeconds<=30;},
    previewLabel(){return this.tickerLayout ? this.text.previewAlt+' · '+this.tickerLayout.text : this.textLayout ? this.text.previewAlt+' · '+this.textLayout.pages[this.textRenderedPage]?.join(' ') : this.text.previewAlt;},
    sourceName(){return {ticker:this.text.ticker,text:this.text.textPages,display:this.text.displayTitle,demo:this.text.demoName}[this.sourceKind] || this.fileName || this.text.choose;},
    sendLabel(){return this.sourceKind === 'text' ? this.text[this.textAutoAdvance?'sendTextPages':'sendTextPage'] : this.text[{image:'sendImage',video:'startVideo',demo:'startDemo',ticker:'sendTicker',display:'sendDisplay'}[this.sourceKind]];},
    canSend(){return this.connected && !this.blocked && !this.sending && !this.exporting && !this.loading && this.ready && (this.sourceKind !== 'ticker' || !!this.tickerLayout) && (this.sourceKind !== 'text' || !!this.textLayout && (!this.textAutoAdvance || this.textTimingValid));},
    preferenceOptions(){return {fit:this.fit,rotation:this.rotation,dither:this.dither,threshold:this.threshold,invert:this.invert,fps:this.fps,adaptive:this.adaptive,loopVideo:this.loopVideo};},
    exportValidation(){
      if (this.sourceKind === 'ticker' && !this.tickerLayout) return {};
      if (this.sourceKind === 'text') {
        if(!this.textLayout)return {error:this.textValidation.error};
        if(this.textExportAll && !this.textTimingValid)return {error:'TEXT_PAGE_TIMING'};
        try{return {plan:planPlayerExport({kind:this.textExportAll?'demo':'image',end:this.textLayout.pages.length*this.textPageSeconds,fps:1})};}
        catch(error){return {error:error.code || 'EXPORT_RANGE'};}
      }
      const end = this.sourceKind === 'ticker' ? this.tickerLayout.period / this.tickerSpeed : this.clipEnd;
      try{return {plan:planPlayerExport({kind:this.sourceKind==='display'?'image':this.sourceKind,start:this.sourceKind==='video'?this.clipStart:0,end,fps:this.fps,duration:this.mediaDuration})};}
      catch(error){return {error:error.code || 'EXPORT_RANGE'};}
    },
    canExport(){return this.ready && !this.loading && !this.selectionLocked && !!this.exportValidation.plan;},
  },
  created(){
    this._streamMounted = true; this._selection = 0; this._operation = 0; this._demoFrame = 0; this._exportSerial = 0;
    this._client = new BleImageStream({onState: state => {
      if(!this._streamMounted) return;
      this.phase = state.phase; this.deviceName = state.deviceName || '';
      if(state.error) this.error = state.error;
      if(state.phase !== 'connected' && state.phase !== 'connecting'){this.haltPlayback();this.closeDisplaySource();}
      this.$emit('active', this.active);
    }});
    this._pump = createFramePump({capture:()=>{
      if(this.sourceKind === 'ticker')return this.captureFrame(false,this.tickerFrameAt(this._started));
      if(this.sourceKind === 'text')return this.captureFrame(false,0,textPageAt(this.textLayout.pages.length,(performance.now()-this._started)/1000,this.textPageSeconds,this._textPlaybackStartPage));
      return this.captureFrame(true);
    },send:frame=>this._client.sendFrame(frame),onFrame:()=>this.recordFrame(),onRate:rate=>{if(this._streamMounted)this.adaptiveTarget=rate.adaptive?rate.targetFps.toFixed(rate.targetFps<1?2:1):'';},onError:error=>this.sendFailed(error)});
    this._displaySource=createDisplaySource({mediaDevices:globalThis.navigator?.mediaDevices,secureContext:globalThis.isSecureContext,onState:state=>{
      if(!this._streamMounted)return;
      this.displayPhase=state.phase;this.displayLabel=state.label;this.displaySurface=state.surface;
    },onEnded:()=>{
      if(!this._streamMounted)return;
      ++this._selection;this.ready=false;this.loading=false;this._source=null;this.cancelExport();this.clearExport();
      this.stopStream('ended');this.displayPhase='ended';
    }});
  },
  mounted(){
    this._canvas = document.createElement('canvas'); this._canvas.width = 128; this._canvas.height = 64;
    this._context = this._canvas.getContext('2d', {willReadFrequently:true});
    this._previewContext = this.$refs.preview.getContext('2d');
    if(!this._context || !this._previewContext){this.ready=false;this.error='MEDIA_UNSUPPORTED';}
    else {
      const restored = streamSession.get();
      if(restored) void this.selectFile(restored.file,{restored:true,clip:restored.clip});
      else this.refreshPreview();
    }
    this.optionsStored=saveStreamOptions(this.preferenceOptions);
    document.addEventListener('visibilitychange',this.visibilityChanged);
    globalThis.addEventListener?.('pagehide',this.pageHidden);
  },
  beforeUnmount(){
    this._streamMounted=false; ++this._selection; ++this._operation;
    document.removeEventListener('visibilitychange',this.visibilityChanged);
    globalThis.removeEventListener?.('pagehide',this.pageHidden);
    this.cancelExport(); this.clearExport();
    this.haltPlayback();this._displaySource?.stop(); this._media?.dispose(); this._media=null; this._source=null; this._client.disconnect();
    this._generatedCanvas=this._generatedContext=null;
    this.$emit('active',false); this.$emit('sending',false); this.$emit('exporting',false);
  },
  watch:{
    blocked(value){if(value && this.active)this.stopStream();},
    preferenceOptions:{deep:true,handler(value){this.optionsStored=saveStreamOptions(value);if(this.exporting)this.cancelExport('cancelled');this.clearExport();}},
    clipStart(){this.clipChanged();},clipEnd(){this.clipChanged();},
    tickerText(){this.tickerChanged();},tickerSpeed(){this.tickerChanged();},
    pageText(){this.textChanged(true);},textFontSize(){this.textChanged(true);},textPageSeconds(){this.textChanged();},textAutoAdvance(){this.textChanged();},textExportAll(){this.textChanged();},
  },
  methods:{
    async connectStream(){
      if(this.blocked || this.active || this.exporting || this.unavailable || this.displayPhase==='requesting' || document.hidden)return;
      const operation=++this._operation; this.error=''; this.notice='';
      try{await this._client.connect();}
      catch(error){if(this._streamMounted && operation === this._operation)this.error=error?.code || 'STREAM_CONNECT_FAILED';}
    },
    haltPlayback(){
      this._pump?.stop(); this.adaptiveTarget=''; this.setSending(false); this.cancelPreview(); this.$refs.video?.pause();
    },
    setSending(value){this.sending=value; if(this._streamMounted)this.$emit('sending',value);},
    stopStream(notice=''){
      ++this._operation; this.haltPlayback();this.closeDisplaySource(); this._client.disconnect();
      this.error=''; this.notice=notice;
    },
    visibilityChanged(){if(document.hidden)this.pageHidden();},
    pageHidden(){if(this.exporting)this.cancelExport('hidden');if(this.active || this.sending)this.stopStream('hidden');else{this.cancelPreview();this.closeDisplaySource();this.$refs.video?.pause();}},
    prepareSourceChange(){
      // No write can be pending: both selectors reject connecting/sending.
      // Keep an acknowledged receiver connected while the user prepares media.
      ++this._operation;this.haltPlayback();this.closeDisplaySource();this.error='';this.notice='';
    },
    closeDisplaySource(){
      if(['requesting','live'].includes(this._displaySource?.state.phase))this._displaySource.stop();
      if(this.sourceKind==='display'){this._source=null;this.ready=false;this.loading=false;}
    },
    stopDisplaySource(){
      ++this._selection;this.cancelExport('cancelled');this.clearExport();this.stopStream('stopped');
    },
    async selectDisplaySource(){
      if(this.selectionLocked || this.loading || this.displayUnavailable || document.hidden)return;
      this.prepareSourceChange();const selection=++this._selection;
      streamSession.clear();this.sessionNotice='';this.clearExport();this.exportError='';this.exportNotice='';
      this._media?.dispose();this._media=null;this._source=null;this.sourceKind='display';this.fileName='';this.ready=false;this.loading=true;this.sentFrames=0;this.mediaDuration=0;
      try{
        const selected=await this._displaySource.start(this.$refs.displayVideo);
        if(!this._streamMounted || selection!==this._selection)return;
        this._source=selected.source;this.ready=true;this.refreshPreview();this.startDisplayPreview();
      }catch(error){
        if(this._streamMounted && selection===this._selection && error?.code!=='DISPLAY_CANCELLED')this.error=error?.code || 'DISPLAY_START_FAILED';
      }finally{if(this._streamMounted && selection===this._selection)this.loading=false;}
    },
    startDisplayPreview(){
      if(this.sourceKind!=='display' || this.displayPhase!=='live' || !this.ready || this.sending || this.exporting || document.hidden)return;
      this.cancelPreview();let last=-1;
      const tick=()=>{
        this._previewRaf=null;
        if(!this._streamMounted || this.sourceKind!=='display' || this.displayPhase!=='live' || !this.ready || this.sending || this.exporting || document.hidden)return;
        const frame=Math.floor(performance.now()*this.fps/1000);
        if(frame!==last){this.refreshPreview();last=frame;}
        if(this.ready)this._previewRaf=globalThis.requestAnimationFrame?.(tick);
      };
      this._previewRaf=globalThis.requestAnimationFrame?.(tick);
    },
    async chooseFile(event){
      const file=event.target?.files?.[0]; if(!file || this.selectionLocked)return;
      // Reset the picker value so the same file can be retried after a decode
      // error or timeout; selecting it again must produce another change.
      if(event.target)event.target.value='';
      return this.selectFile(file);
    },
    dropFile(event){
      this.dragging=false;if(this.selectionLocked)return;
      const files=Array.from(event.dataTransfer?.files || []);
      if(files.length!==1){this.error='MEDIA_MULTIPLE';return;}
      void this.selectFile(files[0]);
    },
    async selectFile(file,{restored=false,clip={}}={}){
      if(!file || this.selectionLocked)return;
      const selection=++this._selection;
      // A restored File must survive another workspace change while its new
      // decoder is still loading. Reopening also must not extend its lifetime.
      if(!restored)streamSession.clear();this.sessionNotice='';this.clearExport();this.exportError='';this.exportNotice='';
      this.prepareSourceChange(); this._media?.dispose(); this._media=null; this._source=null;
      this.ready=false;this.loading=true;this.fileName=file.name;this.sentFrames=0;this.mediaDuration=0;
      try{
        const media=loadLocalMedia(file,{video:this.$refs.video});this._media=media;this.sourceKind=media.kind;
        const loaded=await media.ready;
        if(!this._streamMounted || selection!==this._selection)return;
        this._source=loaded.source;this.ready=true;
        this.mediaDuration=media.kind==='video' && Number.isFinite(loaded.source.duration) && loaded.source.duration>0?loaded.source.duration:0;
        const maximum=media.kind==='video'?this.mediaDuration:0;
        this.clipStart=maximum>0 && Number.isFinite(clip.start) && clip.start>=0 && clip.start<maximum?clip.start:0;
        this.clipEnd=maximum>0?(Number.isFinite(clip.end) && clip.end>this.clipStart && clip.end<=maximum?clip.end:Math.min(maximum,this.clipStart+10)):10;
        const remembered=restored?streamSession.get()?.file===file:streamSession.remember(file,{start:this.clipStart,end:this.clipEnd});
        if(remembered)streamSession.updateClip({start:this.clipStart,end:this.clipEnd});
        this.sessionNotice=remembered?(restored?'restored':'remembered'):file.size>STREAM_SESSION_MAX_FILE_BYTES?'tooLarge':'';
        this.refreshPreview();
      }catch(error){if(this._streamMounted && selection===this._selection){if(restored)streamSession.clear();this.error=error?.code || 'MEDIA_DECODE';this._media?.dispose();this._media=null;}}
      finally{if(this._streamMounted && selection===this._selection)this.loading=false;}
    },
    selectDemo(){this.selectGenerated('demo');},
    selectGenerated(kind){
      if(this.selectionLocked || !['demo','ticker','text'].includes(kind))return;
      streamSession.clear();this.sessionNotice='';this.clearExport();this.exportError='';this.exportNotice='';
      ++this._selection;this.prepareSourceChange();this._media?.dispose();this._media=null;this._source=null;
      this.sourceKind=kind;this.fileName='';this.ready=!!this._previewContext;this.loading=false;this.sentFrames=0;this._demoFrame=0;this.mediaDuration=0;this.clipStart=0;this.clipEnd=10;
      if(this.$refs.fileInput)this.$refs.fileInput.value='';this.refreshPreview();
      if(kind === 'ticker')this.$nextTick(()=>this.$refs.tickerInput?.focus?.());
      if(kind === 'text')this.$nextTick(()=>this.$refs.textInput?.focus?.());
    },
    resetSender(){
      if(this.selectionLocked)return;
      this.stopStream();Object.assign(this,resetStreamOptions());this.tickerText='';this.tickerSpeed=40;this.pageText='';this.textFontSize=12;this.textPageIndex=0;this.textRenderedPage=0;this.textPageSeconds=3;this.textAutoAdvance=false;this.textExportAll=true;this.selectDemo();
    },
    captureFrame(advance=false,frameIndex=this.sourceKind==='ticker'?0:this._demoFrame,pageIndex=this.textPageIndex){
      if(!this.ready || !this._previewContext)throw Object.assign(Error('preview'),{code:'MEDIA_PREVIEW'});
      let rgba;
      if(['demo','ticker','text'].includes(this.sourceKind)){
        if(this.sourceKind==='demo')rgba=demoRgba(frameIndex);
        if(this.rotation || this.sourceKind==='ticker' || this.sourceKind==='text'){
          if(!this._generatedCanvas){this._generatedCanvas=document.createElement('canvas');this._generatedCanvas.width=128;this._generatedCanvas.height=64;this._generatedContext=this._generatedCanvas.getContext('2d');}
          if(!this._generatedContext)throw Object.assign(Error('canvas'),{code:'MEDIA_UNSUPPORTED'});
          if(this.sourceKind==='ticker'){
            drawTicker(this._generatedContext,this.tickerLayout,frameIndex/this.fps,this.tickerSpeed);
          }else if(this.sourceKind==='text'){
            drawTextPage(this._generatedContext,this.textLayout,pageIndex);this.textRenderedPage=pageIndex;
          }else{
            const image=this._generatedContext.createImageData(128,64);image.data.set(rgba);this._generatedContext.putImageData(image,0,0);
          }
          rgba=drawMediaFrame(this._context,this._generatedCanvas,this.fit,this.rotation);
        }
      }else rgba=drawMediaFrame(this._context,this._source,this.fit,this.rotation);
      const frame=rgbaToFrame(rgba,{threshold:this.threshold,invert:this.invert,dither:this.dither});
      const image=this._previewContext.createImageData(128,64);image.data.set(frameToRgba(frame));
      this._previewContext.putImageData(image,0,0);
      if(advance && this.sourceKind==='demo')this._demoFrame++;
      return frame;
    },
    refreshPreview(){
      if(!this._streamMounted || !this.ready || !this._previewContext || (['image','video','display'].includes(this.sourceKind) && !this._source))return;
      try{this.captureFrame();}catch(_){this.error='MEDIA_PREVIEW';this.ready=false;this.closeDisplaySource();if(this.active)this._client.disconnect();}
    },
    async startSending(){
      if(!this.canSend || document.hidden)return;
      const operation=++this._operation;
      this.error='';this.notice='';this.sentFrames=0;this.measuredFps='0.0';this._started=performance.now();this.setSending(true);this.cancelPreview();
      this._textPlaybackStartPage=this.textPageIndex;
      try{
        if(this.sourceKind==='image' || this.sourceKind==='text' && !this.textAutoAdvance){
          await this._client.sendFrame(this.captureFrame(),{forceKeyframe:true});
          if(!this._streamMounted || operation!==this._operation)return;
          this.recordFrame();this.setSending(false);this.notice='imageSent';
        }else{
          if(this.sourceKind==='video'){
            if(this._source.ended)this._source.currentTime=0;
            await this._source.play();
            if(!this._streamMounted || operation!==this._operation)return;
          }
          this._pump.start({fps:this.fps,adaptive:this.adaptive});
        }
      }catch(error){if(this._streamMounted && operation===this._operation)this.sendFailed(error);}
    },
    recordFrame(){this.sentFrames++;const seconds=(performance.now()-this._started)/1000;this.measuredFps=seconds>0?(this.sentFrames/seconds).toFixed(1):'0.0';},
    sendFailed(error){
      if(!this._streamMounted)return;
      ++this._operation;this.haltPlayback();this.closeDisplaySource();this._client.disconnect();this.error=error?.code || 'MEDIA_PLAY';this.notice='';
    },
    cancelPreview(){if(this._previewRaf!=null){globalThis.cancelAnimationFrame?.(this._previewRaf);this._previewRaf=null;}this.tickerPreviewing=false;this.textPreviewing=false;},
    textChanged(resetPage=false){
      if(this.sourceKind!=='text')return;
      this.cancelPreview();if(resetPage)this.textPageIndex=0;this.clearExport();this.exportError='';this.refreshPreview();
    },
    setTextPage(page){
      if(this.selectionLocked || !this.textLayout || !Number.isInteger(page) || page<0 || page>=this.textLayout.pages.length)return;
      this.textPageIndex=page;this.textChanged();
    },
    toggleTextPreview(){
      if(this.textPreviewing){this.textPageIndex=this.textRenderedPage;this.cancelPreview();this.clearExport();this.refreshPreview();return;}
      if(this.selectionLocked || !this.textLayout || !this.textTimingValid || document.hidden)return;
      this.cancelPreview();this.textPreviewing=true;const start=performance.now(),first=this.textPageIndex;let last=-1;
      const tick=()=>{
        this._previewRaf=null;if(!this.textPreviewing || !this._streamMounted)return;
        const page=textPageAt(this.textLayout.pages.length,(performance.now()-start)/1000,this.textPageSeconds,first);
        if(page!==last){this.captureFrame(false,0,page);last=page;}
        this._previewRaf=globalThis.requestAnimationFrame?.(tick);
      };
      tick();
    },
    tickerChanged(){
      if(this.sourceKind !== 'ticker')return;
      this.cancelPreview();this.clearExport();this.exportError='';this.refreshPreview();
    },
    tickerFrameAt(start){return Math.floor(Math.max(0,performance.now()-start)*this.fps/1000);},
    toggleTickerPreview(){
      if(this.tickerPreviewing){this.cancelPreview();return;}
      if(!this.tickerLayout || this.selectionLocked || document.hidden)return;
      const start=performance.now();let last=-1;
      this.tickerPreviewing=true;
      const tick=()=>{
        if(!this.tickerPreviewing)return;
        const frame=this.tickerFrameAt(start);
        if(last!==frame){this.captureFrame(false,frame);last=frame;}
        this._previewRaf=globalThis.requestAnimationFrame(tick);
      };
      tick();
    },
    onVideoPlay(){
      if(this.exporting){this.$refs.video?.pause();return;}
      if(this.sending || !this.ready || document.hidden)return;
      const tick=()=>{this._previewRaf=null;if(!this._streamMounted || this.sending || document.hidden || this.$refs.video?.paused)return;this.refreshPreview();this._previewRaf=globalThis.requestAnimationFrame?.(tick);};
      this.cancelPreview();this._previewRaf=globalThis.requestAnimationFrame?.(tick);
    },
    onVideoPause(){this.cancelPreview();if(this.sending && this.sourceKind==='video')this.stopStream(this.$refs.video?.ended?'ended':'paused');else this.refreshPreview();},
    onVideoEnded(){if(this.sending)this.stopStream('ended');},
    onMediaError(){if(this._streamMounted && this.sourceKind==='video' && this.ready){if(this.exporting)this.cancelExport();this.ready=false;this.sendFailed({code:'MEDIA_DECODE'});}},
    clipChanged(){
      streamSession.updateClip({start:this.clipStart,end:this.clipEnd});
      if(this.exporting)this.cancelExport('cancelled');
      this.clearExport();
    },
    formatBytes(bytes){return Number(bytes).toLocaleString(this.locale==='de_DE'?'de-DE':'en-US')+' B';},
    setExporting(value){this.exporting=value;if(this._streamMounted)this.$emit('exporting',value);},
    clearExport(){
      if(this.exportUrl)globalThis.URL?.revokeObjectURL?.(this.exportUrl);
      this.exportUrl='';this.exportBytes=0;this.exportFileName='';
      if(this.exportNotice==='ready')this.exportNotice='';
    },
    cancelExport(notice=''){
      ++this._exportSerial;this._exportController?.abort();this._exportController=null;this.setExporting(false);
      if(notice){this.exportNotice=notice;this.exportError='';}
    },
    async startExport(){
      if(!this.canExport || document.hidden)return;
      const plan=this.exportValidation.plan, serial=++this._exportSerial;
      this.clearExport();this.exportError='';this.exportNotice='';this.exportCompleted=0;this.exportTotal=plan.frames;
      this.haltPlayback();
      const controller=new AbortController();this._exportController=controller;this.setExporting(true);
      const source=this._source, kind=this.sourceKind, name=playerExportName(({ticker:'ticker',text:'text_pages',display:'screen'}[kind]) || this.fileName || 'demo');
      const textAll=this.textExportAll,textSelected=this.textPageIndex,textSeconds=this.textPageSeconds,textCount=this.textLayout?.pages.length;
      try{
        const bytes=await createPlayerExport(plan,{
          signal:controller.signal,
          capture:async(index,seconds)=>{
            if(kind==='video')await seekVideoFrame(source,seconds,{signal:controller.signal});
            if(!this._streamMounted || serial!==this._exportSerial || controller.signal.aborted)throw Object.assign(Error('cancel'),{code:'EXPORT_CANCELLED'});
            return this.captureFrame(false,index,kind==='text' && textAll?textPageAt(textCount,seconds,textSeconds):textSelected);
          },
          onProgress:progress=>{if(this._streamMounted && serial===this._exportSerial)this.exportCompleted=progress.completed;},
        });
        if(!this._streamMounted || serial!==this._exportSerial || controller.signal.aborted)return;
        const url=globalThis.URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
        this.exportUrl=url;this.exportBytes=bytes.length;this.exportFileName=name;this.exportNotice='ready';
      }catch(error){
        if(this._streamMounted && serial===this._exportSerial){
          if(error?.code==='EXPORT_CANCELLED')this.exportNotice='cancelled';
          else this.exportError=error?.code || 'EXPORT_FAILED';
        }
      }finally{
        if(serial===this._exportSerial){this._exportController=null;this.setExporting(false);if(this.sourceKind==='display')this.startDisplayPreview();else if(this.sourceKind==='text')this.refreshPreview();}
      }
    },
  }
};
</script>
<style scoped>
.stream-layout,.stream-controls,.stream-preview-card{min-width:0;}.stream-file-label input{width:100%;min-width:0;}.stream-source-actions>button{flex-basis:130px;}.stream-options label,.stream-options select{min-width:0;}
.stream-display-video{display:none;}.stream-display-source{padding:12px;border:1px solid #c9dddf;border-radius:8px;background:#fff;}.stream-display-source>button{width:100%;}.stream-text-pages textarea{display:block;width:100%;min-height:120px;resize:vertical;padding:10px;box-sizing:border-box;border:1px solid #8aafb7;border-radius:7px;background:#fff;color:inherit;font:inherit;line-height:1.5;}.stream-text-pages textarea:focus-visible{outline:3px solid #388294;outline-offset:3px;}.stream-text-pages input[type=number]{width:90px;max-width:100%;min-height:44px;padding:8px;border:1px solid #8aafb7;border-radius:7px;box-sizing:border-box;font:inherit;}.stream-page-navigation{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:12px 0;}.stream-page-navigation label{flex:1;}.stream-page-navigation button{flex:1;}.stream-page-navigation select{min-width:80px;}.stream-text-pages>button{margin-top:10px;width:100%;}
.stream-ticker input[type=text]{width:100%;min-height:44px;box-sizing:border-box;padding:8px 10px;border:1px solid #8aafb7;border-radius:7px;color:inherit;background:#fff;font:inherit;font-size:1rem;}
.stream-ticker button{margin-top:8px;}
.image-sender{color:#24434b;max-width:1050px;padding:clamp(14px,2.5vw,26px);background:#f6fafb;border:1px solid #c9dddf;border-radius:16px;overflow-wrap:anywhere;}
.stream-heading,.stream-connection,.stream-preview-heading,.stream-send-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;}.stream-heading{justify-content:space-between;}.stream-eyebrow{font-size:.74rem;letter-spacing:.1em;font-weight:700;margin:0 0 6px;color:#526e74;}.image-sender h2{font-size:clamp(1.35rem,3vw,1.8rem);line-height:1.25;margin:0;}.stream-tag{font-size:.75rem;padding:6px 9px;border-radius:6px;background:#e4eef1;color:#49666e;}.stream-intro{max-width:75ch;line-height:1.65;}.stream-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;padding-left:24px;font-size:.86rem;line-height:1.55;margin:20px 0;}.stream-steps li{padding:6px 10px 6px 2px;}.stream-connection{padding:14px 0;margin-bottom:12px;}.stream-state{font-size:.87rem;}.stream-online{font-weight:700;color:#236351;}.stream-layout{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(260px,1fr);gap:24px;align-items:start;}.stream-preview-card{background:#e6eff0;padding:16px;border:1px solid #c4d8da;border-radius:12px;}.stream-preview-heading{justify-content:space-between;margin-bottom:12px;}.stream-preview-heading h3{font-size:1rem;margin:0;}.stream-preview-heading span{font-size:.77rem;color:#4e686e;}.stream-preview{display:block;width:100%;height:auto;aspect-ratio:2/1;image-rendering:pixelated;background:#000;border-radius:3px;box-sizing:border-box;border:6px solid #29434a;}.stream-source-name{font-size:.9rem;font-weight:600;margin:12px 0 5px;}.stream-hint{font-size:.78rem;line-height:1.55;color:#4d666e;margin:8px 0 0;}.stream-video{display:block;max-width:100%;width:100%;max-height:230px;margin-top:16px;border-radius:6px;background:#000;}.stream-controls{display:flex;flex-direction:column;gap:12px;}.stream-file-label{display:flex;flex-direction:column;gap:7px;font-size:.88rem;font-weight:600;}.stream-file-label input{max-width:100%;min-height:44px;padding:8px 0;box-sizing:border-box;font:inherit;font-weight:400;font-size:.82rem;}.image-sender button,.image-sender select{min-height:44px;padding:9px 12px;border:1px solid #8aafb7;border-radius:8px;background:#fff;color:#24434b;font:inherit;font-size:.88rem;}.image-sender button{cursor:pointer;}.image-sender button:disabled{opacity:.5;cursor:default;}.image-sender .stream-primary{background:#236d7c;border-color:#236d7c;color:#fff;font-weight:600;}.image-sender button:focus-visible,.image-sender input:focus-visible,.image-sender select:focus-visible,.stream-help summary:focus-visible{outline:3px solid #388294;outline-offset:3px;}.stream-options{margin:4px 0 0;padding:10px 12px 12px;border:1px solid #c9dddf;border-radius:8px;min-width:0;}.stream-options legend{font-size:.8rem;font-weight:600;padding:0 5px;}.stream-options label{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:.84rem;min-height:42px;}.stream-options label+label{margin-top:8px;}.stream-options select{max-width:100%;}.stream-options input[type=range]{width:100%;accent-color:#236d7c;min-height:24px;}.stream-options .stream-check{justify-content:flex-start;}.stream-check input{width:20px;height:20px;accent-color:#236d7c;margin:0;flex-shrink:0;}.stream-options output{font-variant-numeric:tabular-nums;}.stream-send-actions{margin-top:4px;}.stream-send-actions button:first-child{flex:1;}.stream-notice{padding:12px 14px;border:1px solid #d4b987;border-radius:8px;background:#fff8e9;color:#614a20;font-size:.87rem;line-height:1.6;}.stream-receipt,.stream-stats{font-size:.85rem;line-height:1.6;margin:0;}.stream-stats{font-variant-numeric:tabular-nums;}.stream-help{margin-top:22px;padding-top:12px;border-top:1px solid #c9dddf;font-size:.85rem;line-height:1.65;}.stream-help summary{cursor:pointer;min-height:44px;align-content:center;font-weight:600;}.stream-help p{margin:6px 0 12px;}
@media(max-width:760px){.stream-layout{grid-template-columns:minmax(0,1fr);gap:18px;}.stream-steps{grid-template-columns:1fr;gap:0;}.stream-preview-card{max-width:560px;width:100%;box-sizing:border-box;}.stream-options select{flex:1;}.stream-connection>button{width:100%;}}
.stream-dropzone{border:1px dashed #8aafb7;border-radius:9px;padding:10px 12px;background:#fff;}.stream-dragging{background:#dceded;border-color:#236d7c;}.stream-source-actions{display:flex;gap:10px;flex-wrap:wrap;}.stream-source-actions>button{flex:1;}.stream-export{margin-top:24px;padding:14px 16px;border:1px solid #c4d8da;border-radius:12px;background:#fff;line-height:1.6;}.stream-export>summary{font-weight:650;cursor:pointer;min-height:44px;align-content:center;}.stream-export p{font-size:.85rem;}.stream-export .stream-options{max-width:620px;}.stream-export input[type=number]{width:140px;max-width:100%;min-height:44px;padding:8px;border:1px solid #8aafb7;border-radius:7px;box-sizing:border-box;font:inherit;color:inherit;background:#fff;}.stream-export-size{font-variant-numeric:tabular-nums;font-weight:600;}.stream-export-progress{display:flex;align-items:center;gap:12px;margin-top:14px;font-size:.86rem;}.stream-export-progress progress{flex:1;min-width:0;accent-color:#236d7c;}.stream-export-download{display:flex;gap:12px;align-items:center;flex-wrap:wrap;}.stream-export-download a{color:#155a6a;font-weight:600;overflow-wrap:anywhere;padding:10px 0;}.stream-export>summary:focus-visible,.stream-export-download a:focus-visible{outline:3px solid #388294;outline-offset:3px;}
.stream-source-actions>button{flex:1 1 130px;}
@media(max-width:480px){.stream-page-navigation>*{width:100%;flex:auto;}.stream-export{padding:10px 12px;}.stream-export input[type=number]{width:100%;}.stream-export-progress{align-items:flex-start;flex-direction:column;}.stream-export-progress progress{width:100%;flex:auto;}}
</style>
