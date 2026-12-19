"""Rebuild the offline Chinese UI font after changing interface copy.

Optional authoring dependency: pip install fonttools brotli
The normal HTML build only needs the generated WOFF2 file.
"""
from pathlib import Path
from fontTools import subset

root = Path(__file__).resolve().parent
font_dir = root / 'vendor' / 'fonts'
source = ''.join(p.read_text(encoding='utf-8') for p in sorted((root / 'src').glob('*'))
                 if p.suffix in {'.html', '.js'})
characters = ''.join(sorted({c for c in source if ord(c) > 127} | set('中文English0123456789%')))
options = subset.Options()
options.flavor = 'woff2'
options.notdef_glyph = True
options.recommended_glyphs = True
font = subset.load_font(font_dir / 'LXGWWenKai-Regular.ttf', options)
subsetter = subset.Subsetter(options=options)
subsetter.populate(text=characters)
subsetter.subset(font)
subset.save_font(font, font_dir / 'lxgw-wenkai-ui.woff2', options)
(font_dir / 'lxgw-wenkai-ui-characters.txt').write_text(characters, encoding='utf-8')
print(f'Subset LXGW WenKai: {len(characters)} characters.')
