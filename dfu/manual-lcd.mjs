// Local file validation only. No package bytes, catalogue entries or download URLs.
function reference(applicationCounter, firmwareVersion, otaBytes, otaSha256) {
    return Object.freeze({applicationCounter, firmwareVersion, otaBytes, otaSha256,
        board:'LCD', artifactStatus:'experimental-signed-application'});
}
export const manualLcdReferences = Object.freeze([
    reference(723,'2.22.0-DE4.6-t6',262905,'2ad43b3320abf216bb6cb626bb552e600335426693fec78002fc26568e83d9b8'),
    reference(724,'2.22.0-DE4.6-t7',262906,'e1e7fc59f705f3eac81c6378bd8b24e0f4b2e73f97494836073327d49a547e22'),
    reference(725,'2.22.0-DE4.6-t8',262910,'88eda217676e24a3e45df252a435e41e704630e980cba9dc9b1ab2ab47e98954'),
    reference(726,'2.22.0-DE4.6-t9',264593,'6ce5104376477e69efa41686c8017fdaa5b5cfcd4b50ef92df9134aa6dd032d5'),
    reference(727,'2.22.0-DE4.6-t10',247265,'f6a614409784f9043ed012b61e25579286e153b0eadc90ae05de5f65528592cf'),
    reference(728,'2.22.0-DE4.6-t11',247563,'ec8660fff1d1ba8a67318bb324ce3032c1fdfe8fc8c4c457f70cd8b8059d57e5'),
    reference(729,'2.22.0-DE4.6-t12',248211,'6ded3d5cdc5431156ec007bc96b10c014e63489531e261a242590181426721ad'),
    reference(731,'2.22.0-DE4.6-t14',254624,'9f5ef4479196f9444680f3ef9f58669825c931975172dff425e1eac5bf1ff478'),
]);
