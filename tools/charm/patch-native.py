"""Apply the Charm test ID and packaging options to a freshly generated project."""
from pathlib import Path
import re
base = Path(__file__).resolve().parents[2] / 'native' / 'engine' / 'android' / 'app'
gradle = base / 'build.gradle'
text = gradle.read_text()
if 'applicationIdSuffix ".charmtest"' not in text:
    text, n = re.subn(r'(\n        debug \{\s*\n)', r'\1            applicationIdSuffix ".charmtest"\n            versionNameSuffix "-charm"\n', text, count=1)
    if n != 1:
        raise ValueError('Missing debug build type')
if 'useLegacyPackaging = false' not in text:
    text = text.replace('android {\n', 'android {\n    packaging { jniLibs { useLegacyPackaging = false } }\n', 1)
gradle.write_text(text)
manifest = base / 'AndroidManifest.xml'
manifest.write_text(manifest.read_text().replace('android:extractNativeLibs="true"', 'android:extractNativeLibs="false"'))
# Avoid the debug inspector's socket assertion when running an offline build.
entry = base.parents[1] / 'common' / 'Classes' / 'Game.cpp'
code = entry.read_text()
if '#if CC_DEBUG\n  _debuggerInfo.enabled = true;' in code:
    entry.write_text(code.replace('#if CC_DEBUG\n  _debuggerInfo.enabled = true;',
                                  '#if CC_DEBUG && !defined(__ANDROID__)\n  _debuggerInfo.enabled = true;'))
