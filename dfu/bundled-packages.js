/* Local reviewed firmware catalogue and bounded loader. MIT; see LICENSE.txt. */
(function(root,factory){
    if(typeof module==='object'&&module.exports)module.exports=factory(require('./validation-error.js'));
    else root.AllmiiboBundledPackages=factory(root.DfuValidationError);
}(typeof globalThis!=='undefined'?globalThis:this,function(DfuValidationError){
    'use strict';
    const MAX_BYTES=2*1024*1024;
    const MAX_PACKAGES=50; // Includes the public LCD App733 test.
    const keys=['id','version','counter','file','bytes','sha256','board','storage','bootloader','softDevice','applicationOnly','migrationRequired'];
    const need=(ok,de,en)=>{if(!ok)throw new DfuValidationError(de,en);};
    function validateCatalog(input){
        need(input&&Object.keys(input).sort().join(',')==='packages,schema'&&input.schema===1&&Array.isArray(input.packages)&&input.packages.length<=MAX_PACKAGES,'Ungültiger lokaler Firmware-Katalog.', 'Invalid local firmware catalogue.');
        const seen=new Set();
        const packages=input.packages.map(item=>{
            const fields = item?.channel === 'prerelease' ? [...keys, 'channel'] : keys;
            need(item&&Object.keys(item).sort().join(',')===[...fields].sort().join(','),'Unvollständiger Firmware-Eintrag.', 'Incomplete firmware entry.');
            const oledTest = {
                '2.22.0-DE4.6-OLEDt7': {id:'de4.6-oled-t7-app', counter:87, file:'Allmiibo_OLED_DE4_6_Test7_App87_NUR_APP_TEST.zip',
                    bytes:255229, sha256:'f061cda9080d056b17458719e872212a2879c292d38c0754ea20be9ac1029d48'},
                '2.22.0-DE4.6-OLEDt8': {id:'de4.6-oled-t8-app', counter:88, file:'Allmiibo_OLED_DE4_6_Test8_App88_NUR_APP_TEST.zip',
                    bytes:255446, sha256:'0b729415f9c841614dbed14562c20d06dc5f37220527edfd57a3c17411878b9a'},
            };
            const oledProfile = Object.hasOwn(oledTest, item.version) ? oledTest[item.version] : null;
            if (oledProfile || item.id === 'de4.6-oled-t7-app' || item.id === 'de4.6-oled-t8-app') {
                const expected = { ...oledProfile, board:'OLED', storage:'SPIFFS/LittleFS', bootloader:'OLED Secure DFU',
                    softDevice:'S112 7.2.0', applicationOnly:true, migrationRequired:false, channel:'prerelease' };
                need(oledProfile && !seen.has(item.id) && Object.entries(expected).every(([key, value]) => item[key] === value),
                    'Unpassendes OLED-Testpaket.', 'Incorrect OLED test package.');
                seen.add(item.id);
                return Object.freeze({...item});
            }
            const de41 = item.version === '2.22.0-DE4.1';
            if (de41) need(item.id === 'de4.1-lcd-app' && item.board === 'LCD' && item.counter === 678 &&
                item.file === 'Allmiibo_LCD_DE4_1_678_NUR_APP.zip' && !item.channel && item.bootloader === 'Z21',
                'Unpassendes LCD-App678-Profil.', 'Incorrect LCD App678 profile.');
            const transfers = {
                '2.22.0-DE4.6-t16': {"counter": 733, "id": "de4.6-app733-lcd-test", "file": "Allmiibo_LCD_App733_NUR_APP.zip", "bytes": 255211, "sha256": "2a8209ba46cedc4fc3fb7e267101f3fe4f6762bbfd4ed98659e517752af24254"},
                '2.22.0-DE4.6-t15': {"counter": 732, "id": "de4.6-app732-lcd-app", "file": "Allmiibo_LCD_App732_NUR_APP.zip", "bytes": 254709, "sha256": "baff6ca200cfad71e50c437e78e0f5e0b9eaec12d40297a0565f58c69285e8d5"},
                '2.22.0-DE4.6-t13': {"counter": 730, "id": "de4.6-app730-lcd-app", "file": "Allmiibo_LCD_App730_NUR_APP.zip", "bytes": 253417, "sha256": "3696edb003a0b05eb0752ed7194d48df70db74c0a2a2687a14bf5e59478bb02e"},
                '2.22.0-DE4.6-t5': {"counter": 722, "id": "de4.6-t5-lcd-app-test", "file": "Allmiibo_LCD_DE4_6_t5_App722_NUR_APP_TEST.zip", "bytes": 262833, "sha256": "c7a5633b88277f3de631dd3adfc4dd660216a7e9827e6edcb9e388f6128c514c"},
                '2.22.0-DE4.6-t4': {"counter": 721, "id": "de4.6-t4-lcd-app-test", "file": "Allmiibo_LCD_DE4_6_t4_App721_NUR_APP_TEST.zip", "bytes": 266268, "sha256": "723047f690437466ef995d1fc8d29f076b634efe0abb49e962c31187b1bd8236"},
                '2.22.0-DE4.6-t3': {"counter": 720, "id": "de4.6-t3-lcd-app-test", "file": "Allmiibo_LCD_DE4_6_t3_App720_NUR_APP_TEST.zip", "bytes": 266231, "sha256": "c73a00f79d6988f38c4db69615727abf8d55dbe4f22b68287d63add96d472670"},
                '2.22.0-DE4.6-t2': {"counter": 719, "id": "de4.6-lcd-app", "file": "Allmiibo_LCD_DE4_6_App719_NUR_APP.zip", "bytes": 265778, "sha256": "12ff98b823ea536985a6aa91ebf2e80569e9ad4facdf040a827dc617187d76f6"},
                '2.22.0-DE4.5': {"counter": 717, "id": "de4.5-lcd-app", "file": "Allmiibo_LCD_DE4_5_App717_NUR_APP.zip", "bytes": 265813, "sha256": "80cfc7b9e2f2b8ae3980bba8cf184af8e5040ebfd87e742fc9ef28f48407ab53"},
                '2.22.0-DE4.4-t22': {"counter": 716, "id": "de4.4-t22-lcd-app-test", "file": "Allmiibo_LCD_DE4_4_t22_App716_NUR_APP_TEST.zip", "bytes": 264372, "sha256": "a63c3290a60c49fc1be798316e691070043b89fca8310fa2788dbf028f4f6f22"},
                '2.22.0-DE4.4-t14': {"counter": 708, "id": "de4.4-t14-lcd-app-test", "file": "Allmiibo_LCD_DE4_4_t14_App708_NUR_APP_TEST.zip", "bytes": 262570, "sha256": "897f204aa751c43d452c9a8ea916dae4880c4c66be0524a8b68b5c0fd5f38727"},
                '2.22.0-DE4.4-t13': {counter:707, id:'de4.4-lcd-app', file:'Allmiibo_LCD_DE4_4_App707_NUR_APP.zip', bytes:261529, sha256:'df828f94c10371e43bf1394f08ea11188a49e1c241cdd5da1105bd0a65eaefc7'},
                '2.22.0-DE4.3-o5': {counter:690, id:'de4.3-o5-lcd-app-test', file:'Allmiibo_LCD_DE4_3_o5_App690_NUR_APP_TEST.zip', bytes:357245, sha256:'8e947d4e632dbf76ad4b8b8463684411aab0f34a5925acdff02221cff6c7c77c'},
                '2.22.0-DE4.3-b7': {counter:688, id:'de4.3-b7-lcd-app-test', file:'Allmiibo_LCD_DE4_3_b7_App688_NUR_APP_TEST.zip', bytes:255250, sha256:'60bc4a8f4af9fda3cb5ab5622f0fe2c95fd454a957a7b716b3dafbaa36a4f31b'},
                '2.22.0-DE4.3-b4': {counter:685, id:'de4.3-b4-lcd-app-test', file:'Allmiibo_LCD_DE4_3_b4_App685_NUR_APP_TEST.zip', bytes:255383, sha256:'c1173f4260c020c94359105591a9b6ef1f6bbd9c24e73e3956f802472156db38'},
                '2.22.0-DE4.3-b3': {counter:684, id:'de4.3-b3-lcd-app-test', file:'Allmiibo_LCD_DE4_3_b3_App684_NUR_APP_TEST.zip', bytes:265216, sha256:'30978b023a7f55f8f36a3885a00e761edc003ff8a0d444274c8aac924166654b'},
                '2.22.0-DE4.3-b2': {counter:683, id:'de4.3-b2-lcd-app-test', file:'Allmiibo_LCD_DE4_3_b2_App683_NUR_APP_TEST.zip', bytes:255217, sha256:'6ca4c5c7184ebe303812185026969f69b704b88171e320fb2ac08c19f6e6a36b'},
                '2.22.0-DE4.2-b1': {counter:679, id:'de4.2-b1-lcd-app-test', file:'Allmiibo_LCD_DE4_2_b1_App679_NUR_APP_TEST.zip', bytes:257000, sha256:'1e508061e86d75addb1345d5d8c9b0eac94ebf02081c519517461e952a7f5f17'},
                '2.22.0-DE4.2-b2': {counter:680, id:'de4.2-lcd-app', file:'Allmiibo_LCD_DE4_2_App680_NUR_APP.zip', bytes:257040, sha256:'4348e1757224b076064039feda58b86329b4db0d84681f15fcb22918f148f7ca'},
            };
            const transfer = Object.hasOwn(transfers, item.version) && transfers[item.version];
            if (item.counter === 733 || item.id === 'de4.6-app733-lcd-test')
                need(transfer?.counter === 733, 'Unpassendes LCD-App733-Profil.', 'Incorrect LCD App733 profile.');
            if (item.counter === 732 || item.id === 'de4.6-app732-lcd-app')
                need(transfer?.counter === 732, 'Unpassendes LCD-App732-Profil.', 'Incorrect LCD App732 profile.');
            if (transfer) {
                need(!seen.has(item.id) && Object.entries(transfer).every(([key,value]) => item[key] === value) &&
                    item.board === 'LCD' && item.storage === 'PFS1' && item.bootloader === 'Z21' && item.softDevice === 'S112 7.3.0' &&
                    ([680,707,717,719,730,732].includes(transfer.counter) ? !item.channel : item.channel === 'prerelease') && item.applicationOnly === true && item.migrationRequired === false,
                    `Das Paket passt nicht zum signierten LCD-App${transfer.counter}.`, `The package does not match the signed LCD App${transfer.counter} release.`);
                seen.add(item.id);
                return Object.freeze({...item});
            }
            const oled = item.board === 'OLED';
            const version = oled
                ? /^2\.22\.0-DE3\.([1-9][0-9]{0,3})-OLEDt([1-9][0-9]{0,2})$/.exec(item.version)
                : /^2\.22\.0-DE(?:3|4)\.([1-9][0-9]{0,3}(?:t[1-9][0-9]{0,2})?)$/.exec(item.version);
            need(typeof item.version === 'string' && (oled || item.version.startsWith('2.22.0-DE3.') || de41), 'Unbekannte LCD-Firmware.', 'Unknown LCD firmware.');
            const previewCounters = {84:657,85:658,86:659,87:660,88:661};
            const lcdPreview = !oled && version && Object.hasOwn(previewCounters,version[1]) &&
                item.channel === 'prerelease' && item.counter === previewCounters[version[1]] && item.bootloader === 'Z21';
            const measurementCounters = {96:669,97:670};
            const lcdMeasurementTest = !oled && version && Object.hasOwn(measurementCounters,version[1]) && item.channel === 'prerelease' &&
                item.counter === measurementCounters[version[1]] && item.bootloader === 'Z21';
            if (!oled && version?.[1] === '97') need(lcdMeasurementTest, 'Unpassendes LCD-App670-TEST1-Profil.', 'Incorrect LCD App670 TEST1 profile.');
            const publicTestCounters = {103:676, 104:677};
            const publicLcdTest = !oled && version && Object.hasOwn(publicTestCounters, version[1]);
            if (publicLcdTest) need(item.channel === 'prerelease' && item.counter === publicTestCounters[version[1]] && item.bootloader === 'Z21' &&
                item.file === 'Allmiibo_LCD_DE3_' + version[1] + '_' + item.counter + '_NUR_APP.zip', 'Unpassendes LCD-Testprofil.', 'Incorrect LCD test profile.');
            const expectedId = de41 ? 'de4.1-lcd-app' : oled ? version && `de3.${version[1]}-oled-t${version[2]}-app`
                : publicLcdTest || lcdMeasurementTest ? `de3.${version[1]}-lcd-app-test1`
                : lcdPreview ? `de3.${version[1]}-lcd-test1-app` : version && `de3.${version[1]}-lcd-app`;
            need(version&&item.id===expectedId&&!seen.has(item.id)&&Number.isSafeInteger(item.counter)&&item.counter>0&&item.counter<=0xffffffff,'Ungültige Firmware-Version.', 'Invalid firmware version.');
            if (!oled && version[1] === '89') need(!item.channel && item.counter === 662 && item.bootloader === 'Z21' && item.file === 'Allmiibo_LCD_DE3_89_662_NUR_APP.zip', 'Unpassendes LCD-App662-Profil.', 'Incorrect LCD App662 profile.');
            const testBuild = version[1].includes('t');
            const names = de41 ? ['Allmiibo_LCD_DE4_1_678_NUR_APP.zip'] : oled ? [`Allmiibo_OLED_DE3_${version[1]}_Test${version[2]}_APP.zip`] : testBuild
                ? [`Allmiibo_DE3_${version[1]}_App${item.counter}_NUR_APP_SIGNIERT.zip`]
                : [`Allmiibo_LCD_DE3_${version[1]}_${item.counter}.zip`,`Allmiibo_LCD_DE3_${version[1]}_${item.counter}_TESTSTAND.zip`,`Allmiibo_LCD_DE3_${version[1]}_${item.counter}_NUR_APP.zip`];
            if (!oled && item.channel === 'prerelease' && !testBuild) names.push(`Allmiibo_LCD_DE3_${version[1]}_App${item.counter}_TEST_DFU.zip`);
            if (lcdMeasurementTest) names.splice(0, names.length, `Allmiibo_LCD_DE3_${version[1]}_${item.counter}_TEST1_NUR_APP.zip`);
            need(names.includes(item.file) && (!testBuild || item.channel === 'prerelease'),'Ungültiger Firmware-Dateiname.', 'Invalid firmware filename.');
            need(Number.isInteger(item.bytes)&&item.bytes>0&&item.bytes<=MAX_BYTES&&typeof item.sha256==='string'&&/^[a-f0-9]{64}$/.test(item.sha256)&&!/^0{64}$/.test(item.sha256),'Paketgröße oder SHA-256 fehlt.', 'The package size or SHA-256 is missing or invalid.');
            const profile = oled
                ? item.storage === 'SPIFFS/LittleFS' && item.bootloader === 'OLED Secure DFU' && item.softDevice === 'S112 7.2.0' && item.channel === 'prerelease'
                : item.board === 'LCD' && item.storage === 'PFS1' && ['BL8','BL8/Z13','BL8/Z13/Z15','BL8/Z13/Z15/Z17','BL8/Z13/Z15/Z17/Z19','Z19','Z19/Z20','Z19/Z20/Z21','Z21'].includes(item.bootloader) && item.softDevice === 'S112 7.3.0';
            need(profile && item.applicationOnly === true && item.migrationRequired === false,
                'Dieses Paket gehört nicht zum lokalen Display-/Speicherprofil.', 'This package does not match a local display/storage profile.');
            seen.add(item.id);return Object.freeze({...item});
        });
        return Object.freeze({schema:1,packages:Object.freeze(packages)});
    }
    function validatePackage(candidate, board, catalog, preview) {
        need(board === 'LCD' || board === 'OLED', 'Wähle das Display deines Geräts.', 'Choose your device display.');
        const references = Array.isArray(preview) ? preview : [preview];
        const reference = references.find(item => item && typeof item.otaSha256 === 'string' && candidate.archiveSha256 === item.otaSha256 && candidate.archiveBytes === item.otaBytes);
        const entry = reference ? {board: reference.board, counter: reference.applicationCounter, version: reference.firmwareVersion,
            privatePreview: reference.applicationCounter !== 733 && reference.artifactStatus !== 'stable-signed-application'}
            : catalog.packages.find(item => item.sha256 === candidate.archiveSha256 && item.bytes === candidate.archiveBytes);
        const targetCounter = candidate.image?.target?.counter;
        if (targetCounter === 733) {
            need(entry?.counter === 733 && entry.board === 'LCD' && entry.version === '2.22.0-DE4.6-t16' &&
                candidate.archiveBytes === 255211 &&
                candidate.archiveSha256 === '2a8209ba46cedc4fc3fb7e267101f3fe4f6762bbfd4ed98659e517752af24254' &&
                Array.isArray(candidate.image.target.softDevices) && candidate.image.target.softDevices.length === 1,
                'Wähle die unveränderte signierte App733-ZIP für LCD.', 'Select the original signed App733 ZIP for LCD.');
        }
        if ((targetCounter >= 723 && targetCounter <= 729) || targetCounter === 731) {
            need(reference?.board === 'LCD' && reference.applicationCounter === targetCounter &&
                (targetCounter < 731 || reference.firmwareVersion === '2.22.0-DE4.6-t14') &&
                reference.artifactStatus === 'experimental-signed-application' &&
                Array.isArray(candidate.image.target.softDevices) && candidate.image.target.softDevices.length === 1,
                `Wähle die unveränderte private LCD-ZIP für App${targetCounter}.`,
                `Select the original private LCD ZIP for App${targetCounter}.`);
        }
        if (targetCounter === 718) {
            need(reference?.board === 'LCD' && reference.applicationCounter === 718 &&
                reference.firmwareVersion === '2.22.0-DE4.6-t1' && reference.softwareQualification === 'passed' &&
                reference.artifactStatus === 'experimental-signed-application' && candidate.image.target.softDevices?.length === 1,
                'App718 erfordert das geprüfte, signierte LCD-Prüfpaket.',
                'App718 requires the qualified, signed LCD test package.');
        }
        if (board === 'LCD' && [679,680,683,684,685,688,690,707,708,709,710,711,712,713,714,715,716,717,719,720,721,722,730,732].includes(targetCounter)) {
            const required = {679:'2.22.0-DE4.2-b1',680:'2.22.0-DE4.2-b2',683:'2.22.0-DE4.3-b2',684:'2.22.0-DE4.3-b3',685:'2.22.0-DE4.3-b4',688:'2.22.0-DE4.3-b7',690:'2.22.0-DE4.3-o5',707:'2.22.0-DE4.4-t13',708:'2.22.0-DE4.4-t14',709:'2.22.0-DE4.4-t15',710:'2.22.0-DE4.4-t16',711:'2.22.0-DE4.4-t17',712:'2.22.0-DE4.4-t18',713:'2.22.0-DE4.4-t19',714:'2.22.0-DE4.4-t20',715:'2.22.0-DE4.4-t21',716:'2.22.0-DE4.4-t22',717:'2.22.0-DE4.5',719:'2.22.0-DE4.6-t2',720:'2.22.0-DE4.6-t3',721:'2.22.0-DE4.6-t4',722:'2.22.0-DE4.6-t5',730:'2.22.0-DE4.6-t13',732:'2.22.0-DE4.6-t15'}[targetCounter];
            need(entry?.version === required && Array.isArray(candidate.image.target.softDevices) && candidate.image.target.softDevices.length === 1,
                `Wähle für App${targetCounter} die passende signierte LCD-ZIP.`, `For App${targetCounter}, select the matching signed LCD ZIP.`);
        }
        need(!entry || entry.board === board, 'Diese ZIP gehört zum anderen Display. Wähle das passende Gerät und Paket.',
            'This ZIP targets the other display. Select the matching device and package.');
        need(board !== 'OLED' || entry, 'Für OLED bitte die veröffentlichte OLED-App-ZIP wählen.',
            'For OLED, choose the published OLED application ZIP.');
        if (entry) {
            const target = candidate.image?.target;
            const fwid = entry.board === 'OLED' ? 0x0103 : 0x0126;
            need(target?.counter === entry.counter && target.hardware === 52 && Array.isArray(target.softDevices) && target.softDevices.includes(fwid) &&
                (entry.board !== 'OLED' || target.softDevices.length === 1),
                'Startpaket und Katalogprofil widersprechen sich.', 'The init packet conflicts with its catalogue profile.');
        }
        return entry;
    }
    function packageUrl(entry,pageUrl){
        const page=new URL(pageUrl);
        need(['https:','http:'].includes(page.protocol)&&!page.username&&!page.password,'Kein gültiger lokaler Seitenursprung.', 'Invalid local page origin.');
        const url=new URL('../firmware/'+entry.file,page);
        need(url.origin===page.origin&&!url.search&&!url.hash,'Paket muss vom selben Seitenursprung stammen.', 'The package must come from the same origin as this page.');
        return url.href;
    }
    class Loader{
        constructor({catalog,updater,pageUrl,fetchImpl=(...args)=>globalThis.fetch(...args),cryptoImpl=globalThis.crypto,onStatus=()=>{},onState=()=>{},timeoutMs=20000}){
            this.catalog=validateCatalog(catalog);Object.assign(this,{updater,pageUrl,fetchImpl,cryptoImpl,onStatus,onState,timeoutMs});
            this.sequence=0;this.loading=false;this.controller=null;this.timer=null;
        }
        invalidate(){
            ++this.sequence;this.controller?.abort();this.controller=null;clearTimeout(this.timer);this.timer=null;
            this.loading=false;this.updater.setPackage(null);this.onState({loading:false});
        }
        cancel(){
            if(this.updater.busy)return false;
            this.invalidate();this.onStatus('Paketauswahl abgebrochen. Bitte erneut wählen.', 'Package selection cancelled. Choose a package again.');return true;
        }
        manual(file){
            if(this.updater.busy)return Promise.resolve(false);
            this.invalidate();return this.updater.setPackage(file);
        }
        async load(id){
            if(this.updater.busy)return false;
            this.invalidate();const sequence=this.sequence;
            this.loading=true;this.onState({loading:true});
            const controller=this.controller=new AbortController();
            const current=()=>sequence===this.sequence&&!controller.signal.aborted;
            let reader;
            this.timer=setTimeout(()=>{if(current()){this.invalidate();this.onStatus('Paketladen hat zu lange gedauert. Bitte erneut versuchen.', 'Package download timed out. Please try again.');}},this.timeoutMs);
            try{
                const entry=this.catalog.packages.find(item=>item.id===id);
                need(entry,'Kein mitgeliefertes Paket ausgewählt.', 'No bundled package selected.');
                need(typeof this.cryptoImpl?.subtle?.digest==='function','SHA-256 ist in diesem Browser nicht verfügbar. Paket wurde nicht geladen.', 'SHA-256 is unavailable in this browser.');
                const url=packageUrl(entry,this.pageUrl);
                this.onStatus('Mitgeliefertes Paket wird geladen und mit SHA-256 geprüft …', 'Downloading and checking the bundled package with SHA-256 …');
                const response=await this.fetchImpl(url,{signal:controller.signal,redirect:'error',credentials:'same-origin',cache:'no-store'});
                if(!current())return false;
                need(response.ok&&!response.redirected&&response.url===url,'Paket konnte nicht vom vorgesehenen lokalen Pfad geladen werden.', 'The package could not be loaded from the expected local address.');
                const announced=response.headers?.get('content-length');
                need(announced===null||announced===undefined||/^\d+$/.test(announced)&&Number(announced)===entry.bytes,'Angekündigte Paketgröße stimmt nicht.', 'The reported package size does not match.');
                need(typeof response.body?.getReader==='function','Begrenztes Paketladen ist hier nicht verfügbar.', 'This browser cannot download the package with a size limit.');
                reader=response.body.getReader();const bytes=new Uint8Array(entry.bytes);let used=0;
                while(true){
                    const {done,value}=await reader.read();if(!current())return false;
                    if(done)break;
                    need(value instanceof Uint8Array&&used+value.byteLength<=entry.bytes,'Paket überschreitet seine freigegebene Größe.', 'The package exceeds its published size.');
                    bytes.set(value,used);used+=value.byteLength;
                }
                need(used===entry.bytes,'Paket ist unvollständig.', 'The package is incomplete.');
                const digest=await this.cryptoImpl.subtle.digest('SHA-256',bytes);if(!current())return false;
                const actual=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
                need(actual===entry.sha256,'SHA-256 stimmt nicht. Dieses Paket wird nicht übertragen.', 'The package SHA-256 does not match. Transfer was blocked.');
                const file={name:entry.file,size:bytes.byteLength,arrayBuffer:async()=>bytes.buffer.slice(0)};
                const ready=await this.updater.setPackage(file);if(!current())return false;
                need(ready,'Die vorhandene ZIP-Prüfung hat das Paket abgewiesen.', 'The ZIP failed validation.');
                this.onStatus(`${entry.version}: SHA-256 der Firmware-ZIP bestätigt.`,
                    `${entry.version}: Firmware ZIP SHA-256 verified.`);
                return true;
            }catch(error){
                if(current()){this.updater.setPackage(null);this.onStatus('Paket nicht geladen: '+error.message, 'Package not loaded: '+(error.english ?? error.message));}
                return false;
            }finally{
                if(reader){try{await reader.cancel();}catch{}try{reader.releaseLock();}catch{}}
                if(sequence===this.sequence){clearTimeout(this.timer);this.timer=null;this.controller=null;this.loading=false;this.onState({loading:false});}
            }
        }
    }
    return Object.freeze({validateCatalog,validatePackage,packageUrl,Loader,MAX_BYTES,MAX_PACKAGES});
}));
