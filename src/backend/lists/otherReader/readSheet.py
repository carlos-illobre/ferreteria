# RF-LP-22 RNF-30 ADR-0067 §5: a supplier's file opened by a second program that shares nothing with SheetJS. It only says what each cell
# holds; it knows no recipe, product nor price. Run by otherReading.ts as `python3 -I -S -c <this> <kind> <libraries> <megabytes> <seconds>`:
# the file comes by its input and the cells go out as JSON, row by row; what fails goes as a word by the errors' output, with exit status 3.
# It opens no other file, no connection and no program.
import io
import json
import math
import os.path
import re
import sys

KIND, LIBRARIES, MEGABYTES, SECONDS = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])


class Failed(Exception):
    pass


def text_of(what):
    return json.dumps(what, ensure_ascii=False, separators=(",", ":"), allow_nan=False)


def keep_limits():
    import resource

    resource.setrlimit(resource.RLIMIT_AS, (MEGABYTES << 20, MEGABYTES << 20))
    resource.setrlimit(resource.RLIMIT_CPU, (SECONDS, SECONDS))
    resource.setrlimit(resource.RLIMIT_FSIZE, (0, 0))
    resource.setrlimit(resource.RLIMIT_CORE, (0, 0))


# Python's own codecs are read when they are first needed; nothing else may be opened from here on.
def keep_inside():
    own = tuple({os.path.join(os.path.abspath(one), "") for one in (sys.prefix, sys.base_prefix, LIBRARIES)})
    barred = ("socket.", "subprocess.", "os.", "shutil.", "ctypes.", "urllib.", "http.", "ftplib.", "smtplib.")

    def watch(event, details):
        if event == "open":
            path, mode = details[0], details[1]
            # «<libraries>/../» is outside.
            is_own = isinstance(path, str) and os.path.abspath(path).startswith(own)
            if not is_own or (isinstance(mode, str) and set(mode) & set("wax+")):
                raise Failed("outside")
        elif event.startswith(barred) and event not in ("os.listdir", "os.scandir"):
            raise Failed("outside")

    sys.addaudithook(watch)


# What the supplier hid or merged in a tab, then its rows: [row, [column, value, format]…], with a format only of a number.
def write_tab(facts, rows):
    sys.stdout.write(text_of(facts)[:-1] + ',"rows":[')
    sign = ""
    for row, cells in rows:
        if cells:
            sys.stdout.write(sign + text_of([row, cells]))
            sign = ","
    sys.stdout.write("]}")


class Formats:
    def __init__(self):
        self.places = {}

    def at(self, text):
        return self.places.setdefault(text, len(self.places))


def cell_xlsx(cell, column, formats, serial_of):
    value = cell.value
    if isinstance(value, (bool, str)):
        return [column, value]
    if isinstance(value, (int, float)):
        return [column, value, formats.at(cell.number_format)]
    # A date, a time or how long something takes: the number the file keeps.
    return [column, serial_of(value), formats.at(cell.number_format)]


# Each cell is let go once written: a long list takes half the memory.
def rows_xlsx(sheet, formats, serial_of):
    cells = sheet._cells
    row, found = None, []
    for place in sorted(cells):
        cell = cells.pop(place)
        if cell.value is None:
            continue
        if place[0] != row:
            yield row, found
            row, found = place[0], []
        found.append(cell_xlsx(cell, place[1] - 1, formats, serial_of))
    yield row, found


def workbook_xlsx(data, formats):
    from openpyxl import load_workbook
    from openpyxl.utils.datetime import to_excel

    # data_only: what a formula gave when it was saved, never the formula.
    book = load_workbook(io.BytesIO(data), data_only=True, keep_links=False, keep_vba=False)
    for sheet in book.worksheets:
        columns = sheet.column_dimensions.values()
        facts = {
            "name": sheet.title,
            "hidden": sheet.sheet_state != "visible",
            "merges": [[one.min_row, one.min_col - 1, one.max_row, one.max_col - 1] for one in sheet.merged_cells.ranges],
            "hiddenRows": [row for row, size in sheet.row_dimensions.items() if size.hidden or size.ht == 0],
            "hiddenColumns": [[one.min - 1, one.max - 1] for one in columns if one.hidden or one.width == 0],
        }
        yield facts, rows_xlsx(sheet, formats, lambda value: to_excel(value, book.epoch))


def rows_xls(xlrd, book, sheet, formats):
    def cell_at(row, column, kind, value):
        if kind in (xlrd.XL_CELL_NUMBER, xlrd.XL_CELL_DATE):
            looks = book.format_map[book.xf_list[sheet.cell_xf_index(row, column)].format_key]
            return [column, value, formats.at(looks.format_str)]
        if kind == xlrd.XL_CELL_BOOLEAN:
            return [column, bool(value)]
        return [column, xlrd.error_text_from_code.get(value, "#") if kind == xlrd.XL_CELL_ERROR else value]

    for row in range(sheet.nrows):
        cells = enumerate(zip(sheet.row_types(row), sheet.row_values(row)))
        blank = (xlrd.XL_CELL_EMPTY, xlrd.XL_CELL_BLANK)
        yield row + 1, [cell_at(row, column, kind, value) for column, (kind, value) in cells if kind not in blank]


def workbook_xls(data, formats):
    import xlrd

    book = xlrd.open_workbook(file_contents=data, formatting_info=True, logfile=io.StringIO())
    for sheet in book.sheets():
        columns = sheet.colinfo_map.items()
        facts = {
            "name": sheet.name,
            "hidden": sheet.visibility != 0,
            "merges": [[top + 1, left, bottom, right - 1] for top, bottom, left, right in sheet.merged_cells],
            "hiddenRows": [row + 1 for row, size in sheet.rowinfo_map.items() if size.hidden or size.height == 0],
            "hiddenColumns": [[column, column] for column, size in columns if size.hidden or size.width == 0],
        }
        yield facts, rows_xls(xlrd, book, sheet, formats)


def decoded(data):
    try:
        return data.decode("utf-8-sig")
    except UnicodeDecodeError:
        return data.decode("cp1252", "replace")


def cut(text, sign):
    import csv

    csv.field_size_limit(1 << 24)
    return list(csv.reader(io.StringIO(text, newline=""), delimiter=sign))


# The sign that cuts the most rows in the same number of columns, and the most columns: counted over the rows already cut.
def sign_of(text):
    from collections import Counter

    def score(sign):
        widths = Counter(len(row) for row in cut(text, sign) if any(row))
        wide = [(rows, width) for width, rows in widths.items() if width > 1]
        return max(wide, default=(0, 0))

    return max(";\t|,", key=score)


def text_csv(data, _):
    text = decoded(data)
    if text.lstrip().startswith("<"):
        raise Failed("unsupported")
    said = re.match(r"sep=(.)[\r\n]+", text)
    body = text[said.end() :] if said else text
    rows = enumerate(cut(body, said.group(1) if said else sign_of(body)), 2 if said else 1)
    facts = {"name": "", "hidden": False, "merges": [], "hiddenRows": [], "hiddenColumns": []}
    yield facts, ((row, [[at, value] for at, value in enumerate(cells) if value.strip()]) for row, cells in rows)


READERS = {"xlsx": workbook_xlsx, "xls": workbook_xls, "csv": text_csv}


def read():
    data = sys.stdin.buffer.read()
    keep_limits()
    sys.path.insert(0, LIBRARIES)
    try:
        import csv, datetime, collections, openpyxl, xlrd, defusedxml  # noqa: E401, F401
    except ImportError as error:
        raise Failed("noLibraries") from error
    if not openpyxl.DEFUSEDXML:
        raise Failed("noLibraries")
    keep_inside()
    formats = Formats()
    sign = '{"tabs":['
    for facts, rows in READERS[KIND](data, formats):
        sys.stdout.write(sign)
        write_tab(facts, rows)
        sign = ","
    sys.stdout.write('],"formats":' + text_of(list(formats.places)) + "}")
    sys.stdout.flush()


def why(error):
    if isinstance(error, Failed):
        return str(error)
    if isinstance(error, MemoryError):
        return "tooMuch"
    return "protected" if re.search(r"encrypt|password", str(error), re.IGNORECASE) else "unsupported"


try:
    sys.stdout.reconfigure(encoding="utf-8")
    read()
except Exception as error:  # Whatever it is, the list waits.
    sys.stderr.write(why(error))
    sys.exit(3)
