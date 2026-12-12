// Presentation only. Catalogue validation and transfer authorization remain separate.
export function packageLabel(entry, currentId, migrationId) {
    if (entry.privatePreview) return ['Privates LCD-Prüfpaket', 'Private LCD test package'];
    if (entry.board === 'OLED') return entry.counter === 88
        ? ['OLED-Testversion 8', 'OLED test release 8']
        : ['OLED-Archiv', 'OLED archive'];
    if (entry.id === currentId) return ['DE4.6 Final', 'DE4.6 Final'];
    if (entry.id === migrationId) return ['Archiv · SPIFFS-Umstellung', 'Archive · SPIFFS migration'];
    return entry.channel === 'prerelease' ? ['Testversion', 'Test release'] : ['Archiv', 'Archive'];
}

export function checkedPackageHint(entry, currentId, migrationId, reference, ready) {
    if (entry.id === migrationId) return [
        'App719 ist für die SPIFFS-Umstellung vorgesehen. Prüfe nach der Wiederherstellung Dateien und Zusatzdaten. Aktualisiere anschließend auf App730.',
        'App719 is for SPIFFS migration. Verify the restored files and metadata, then update to App730.'
    ];
    if (entry.id === currentId && reference?.board === 'LCD' && reference.app === entry.counter) return [
        'Das LCD meldet bereits App730. Ein erneutes Update ist in der Regel nicht nötig.',
        'The LCD already reports App730. You can usually skip this update.'
    ];
    const name = 'App' + entry.counter;
    return ready
        ? [name + ' wurde als Paket geprüft.', name + ' package checked.']
        : [name + ' ist ausgewählt. Tippe auf „Paket laden und prüfen“.', name + ' is selected. Choose “Load and check package”.'];
}
