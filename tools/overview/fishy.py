"""Run after node tools/overview/fishy.mjs. The page is the source of every row."""
import base64
import json
import subprocess
import re
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

from PIL import Image
from openpyxl import Workbook, load_workbook
from openpyxl.drawing.image import Image as Drawing
from openpyxl.drawing.spreadsheet_drawing import AnchorMarker, TwoCellAnchor
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.utils.units import pixels_to_EMU as emu

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'fishy-business/pieces'
FILE = OUT / 'fishy-business-pieces.xlsx'
page = (OUT / 'index.html').read_text(encoding='utf8')
rows = json.loads(re.search(r'^const rows = (\[.*\])$', page, re.M)[1])
by_number = {r['number']: r for r in rows}
assert len(by_number) == len(rows)
ink = '101E3C'
live = json.loads(subprocess.check_output(['node', Path(__file__).with_name('fishy-previews.mjs')]))


@lru_cache(maxsize=4)
def sheet(path):
    with Image.open(ROOT / path) as image:
        return image.convert('RGBA')


def crop(row):
    art = sheet(row['file'])
    x, y = row.get('x', 0), row.get('y', 0)
    w, h = row['w'], row['h']
    assert 0 <= x < x+w <= art.width and 0 <= y < y+h <= art.height, row
    return art.crop((x, y, x+w//row.get('strip', 1), y+h))


@lru_cache(maxsize=None)
def preview(number):
    row = by_number[number]
    if 'scene' in row or 'seconds' in row:
        art = Image.open(BytesIO(base64.b64decode(live[str(number)]))).convert('RGBA')
    elif 'layers' in row:
        art = Image.new('RGBA', (row['w'], row['h']))
        for part in row['layers']:
            if part.get('frame', 0) == 0:
                art.alpha_composite(crop(part), (part['dx'], part['dy']))
    elif 'strip' in row:
        # The kitten's eyes are visible halfway through the loading loop.
        width = row['w'] // row['strip']
        art = crop({**row, 'x': 3*width, 'w': width, 'strip': 1})
    else:
        art = crop(row)
    box = art.getbbox()
    assert box, row
    art = art.crop(box)
    k = min(150/art.width, 90/art.height)
    if k >= 1:
        k = int(k)
    mode = Image.Resampling.LANCZOS if k < 1 else Image.Resampling.NEAREST
    art = art.resize((max(1, round(art.width*k)), max(1, round(art.height*k))), mode)
    mat = Image.new('RGB', (152, 92), '#' + ink)
    mat.paste(art, ((152-art.width)//2, (92-art.height)//2), art.getchannel('A'))
    out = BytesIO()
    mat.save(out, 'PNG')
    return out.getvalue()


def plain(text):
    return text.replace(' · ', ', ')


def values(r):
    return (r['number'], None, plain(r['name']), r['group'], r['where'],
            r.get('w'), r.get('h'), r.get('seconds'), r['file'], plain(r['source']), None)


book = Workbook()
book.remove(book.active)
book.properties.title = 'Fishy Business pieces'
book.properties.creator = 'Party Trio'
book.calculation.calcMode = 'autoNoTable'
book.calculation.iterate = True
book.calculation.iterateCount = 100
book.calculation.iterateDelta = .001
groups = {'Everything': rows}
for row in rows:
    groups.setdefault(row['group'], []).append(row)

columns = [('Number', 13), ('Picture', 24), ('Name', 32), ('Group', 25),
           ('Where it appears', 34), ('Width (px)', 15), ('Height (px)', 16),
           ('Seconds', 14), ('File', 43), ('Artwork source', 51), ('What should change?', 39)]
headings = tuple(name for name, _ in columns)
fills = {color: PatternFill('solid', fgColor=color) for color in
         (ink, '16325B', 'FFFFFF', 'EFF5FB', 'FFF5DB', 'FFEFCA')}


def make_tab(name, entries):
    ws = book.create_sheet(name)
    ws.sheet_view.showGridLines = False
    ws.sheet_view.zoomScale = 85
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.sheet_properties.tabColor = ('DA8C32' if name == 'Everything' else
                                    '267974' if name in ('Songs', 'Sounds') else '315D90')
    ws.page_setup.orientation = 'landscape'
    ws.page_setup.paperSize = ws.PAPERSIZE_A3
    ws.page_setup.fitToWidth, ws.page_setup.fitToHeight = 1, 0
    ws.page_margins.left = ws.page_margins.right = .25
    ws.print_title_rows = '1:1'
    ws.freeze_panes = 'D2'
    ws.append(headings)
    ws.row_dimensions[1].height = 31
    for i, (_, width) in enumerate(columns, 1):
        ws.column_dimensions[get_column_letter(i)].width = width
        cell = ws.cell(1, i)
        cell.font = Font(name='Calibri', size=11, bold=True, color='FFFFFF')
        cell.fill = fills['16325B']
        cell.alignment = Alignment(horizontal='left', vertical='center', indent=1)
    for n, r in enumerate(entries, 2):
        ws.append(values(r))
        ws.row_dimensions[n].height = 75
        for i in range(1, len(columns)+1):
            cell = ws.cell(n, i)
            cell.font = Font(name='Calibri', size=11, bold=i in (1, 3),
                             color='174C71' if i in (1, 3) else '223855')
            cell.alignment = Alignment(horizontal='right' if i in (1, 6, 7, 8) else 'left',
                                       vertical='center', wrap_text=True, indent=1)
            color = 'FFFFFF' if n % 2 else 'EFF5FB'
            if i == 2:
                color = ink
            if i == 11:
                color = 'FFF5DB' if n % 2 else 'FFEFCA'
            cell.fill = fills[color]
        ws.cell(n, 1).number_format = '"#"0'
        ws.cell(n, 8).number_format = '0.000'
        img = Drawing(BytesIO(preview(r['number'])))
        # Both corners stay in the same row when the sheet is filtered.
        img.anchor = TwoCellAnchor(editAs='twoCell',
            _from=AnchorMarker(col=1, row=n-1, colOff=emu(7), rowOff=emu(4)),
            to=AnchorMarker(col=1, row=n-1, colOff=emu(159), rowOff=emu(96)))
        ws.add_image(img)
    ws.auto_filter.ref = ws.dimensions


for title, items in groups.items():
    make_tab(title, items)
book.save(FILE)
with ZipFile(FILE) as archive:
    assert archive.testzip() is None
check = load_workbook(FILE)
assert check.sheetnames == list(groups)
for ws, items in zip(check, groups.values()):
    assert ws.freeze_panes == 'D2' and ws.auto_filter.ref == ws.dimensions
    assert list(ws.values) == [headings, *map(values, items)], ws.title
    assert len(ws._images) == len(items), ws.title
    for n, (img, row) in enumerate(zip(ws._images, items), 1):
        start, end = img.anchor._from, img.anchor.to
        assert start.row == end.row == n and start.col == end.col == 1, ws.title
        assert img._data() == preview(row['number']), row
    assert all(cell.data_type != 'e' for line in ws for cell in line), ws.title
print('Reopened and verified', len(rows), 'numbers in', len(groups), 'tabs')
