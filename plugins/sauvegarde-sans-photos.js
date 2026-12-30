// Sauvegarde automatique Android activée, sans les photos avant/après (ADR 0003).
const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('fs');
const path = require('path');

// Doit rester identique au dossier utilisé par l'écran des photos.
const EXCLUSION = '<exclude domain="file" path="photos/" />';

// Android 12 et plus
const REGLES = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <cloud-backup>${EXCLUSION}</cloud-backup>
</data-extraction-rules>
`;

// Android 11 et moins
const REGLES_ANCIENNES = `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>${EXCLUSION}</full-backup-content>
`;

module.exports = function sauvegardeSansPhotos(config) {
  config = withDangerousMod(config, [
    'android',
    (c) => {
      const dossier = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res/xml');
      fs.mkdirSync(dossier, { recursive: true });
      fs.writeFileSync(path.join(dossier, 'sauvegarde_regles.xml'), REGLES);
      fs.writeFileSync(path.join(dossier, 'sauvegarde_regles_anciennes.xml'), REGLES_ANCIENNES);
      return c;
    },
  ]);
  return withAndroidManifest(config, (c) => {
    const app = c.modResults.manifest.application[0].$;
    app['android:dataExtractionRules'] = '@xml/sauvegarde_regles';
    app['android:fullBackupContent'] = '@xml/sauvegarde_regles_anciennes';
    return c;
  });
};
