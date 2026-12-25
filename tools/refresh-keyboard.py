#!/usr/bin/env python3
"""Refresh the editable keyboard settings modules in the packaged Gaia bundle."""
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
source=(ROOT/'gaia/apps/keyboard/js/settings/layout_dictionary_downloader.js').read_text()
path=ROOT/'assets/webapps/keyboard.gaiamobile.org/gaia_build_defer_settings.js'
bundle=path.read_text().replace('this._downloader.load()', 'this._downloader.load(this.fileSize)')
start=bundle.index('(function(exports){var LayoutDictionaryDownloader=')
end=bundle.index('exports.LayoutDictionaryDownloader=LayoutDictionaryDownloader;}(window));',start)
end+=len('exports.LayoutDictionaryDownloader=LayoutDictionaryDownloader;}(window));')
out=ROOT/'overrides/keyboard.gaiamobile.org/gaia_build_defer_settings.js'
bundle=bundle[:start]+source+'\n'+bundle[end:]
start=bundle.index('(function(exports){var DownloadPreference=')
end=bundle.index('exports.LayoutEnabler=LayoutEnabler;}(window));',start)
end+=len('exports.LayoutEnabler=LayoutEnabler;}(window));')
items=(ROOT/'gaia/apps/keyboard/js/settings/layout_item_list.js').read_text()
out.write_text(bundle[:start]+items+'\n'+bundle[end:])
print(out.relative_to(ROOT))
