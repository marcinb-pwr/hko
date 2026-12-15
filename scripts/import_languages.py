"""Build the HKO language comparison table from a local WALS CLDF v2020.6 checkout."""
import csv
import hashlib
import json
import sys
from pathlib import Path

FEATURES = {
    '81A': 'clause-order', '87A': 'adjective-order', '89A': 'numeral-order',
    '85A': 'adpositions', '33A': 'nominal-plural', '116A': 'polar-question',
    '13A': 'linguistic-tone', '129A': 'lexical-distinction',
    '131A': 'numeral-base', '139A': 'signed-negation',
}
HASHES = {
    'chapters': '6bce4c27fd1ee9ee5f859e580fc14736fb1ae2b82153df1efa3befb431ba9e68',
    'codes': '88c402d840ddeaf08545aea8395b593e9a1c44fe18353306a01dc839ea6a49b9',
    'languages': '10e0742f158dadd4ef9484797ef7606a337306ee49a110a58c8e658826d3290e',
    'parameters': '8f84ecf07e67ec59a750c52544cc2654e461a1ff6fed44bd4a7259579c7cd894',
    'values': '2d672f80dbe8cf1839061af0301650bde60c326bbb486835c93ab7304b5b06cd',
}


def build(root):
    def read(name):
        path = root / (name + '.csv')
        if hashlib.sha256(path.read_bytes()).hexdigest() != HASHES[name]:
            raise ValueError(f'Check release and encoding of {path}')
        with path.open(encoding='utf-8-sig', newline='') as source:
            yield from csv.DictReader(source)

    chapters = {row['ID']: row for row in read('chapters')}
    params = {row['ID']: row for row in read('parameters')}
    codes = {f: {} for f in FEATURES}
    for row in read('codes'):
        if row['Parameter_ID'] in FEATURES:
            codes[row['Parameter_ID']][row['Number']] = row['Name']

    features = {}
    for key, concept in FEATURES.items():
        chapter = chapters[params[key]['Chapter_ID']]
        features[key] = dict(title=params[key]['Name'], concept='hko-' + concept,
                             author=chapter['Contributor'], codes=codes[key])
    # Preserve WALS variety IDs, distinctions, notes and source keys. No imputation.
    values = {}
    for row in read('values'):
        f, k, v = row['Parameter_ID'], row['Language_ID'], row['Value']
        if f not in features:
            continue
        if row['Code_ID'] != f + '-' + v or v not in codes[f] or f in values.setdefault(k, {}):
            raise ValueError(row)
        values[k][f] = [v, row['Source']] + ([row['Comment']] if row['Comment'] else [])
    languages = {}
    for row in read('languages'):
        k = row['ID']
        if k in values:
            languages[k] = dict(name=row['Name'], area=row['Macroarea'],
                                glottocode=row['Glottocode'], values=values[k])
    if set(languages) != set(values):
        raise ValueError('Missing variety record')
    return dict(release='v2020.6', doi='10.5281/zenodo.23010827',
                license='https://creativecommons.org/licenses/by/4.0/',
                source='https://github.com/cldf-datasets/wals/tree/81298aa26d01fdc11b769bcc7fa87ad9e43d7ccd',
                features=features, languages=languages)


if __name__ == '__main__':
    data = build(Path(sys.argv[1]) / 'cldf')
    # One row per variety keeps diffs local.
    print(json.dumps({k: v for k, v in data.items() if k != 'languages'}, ensure_ascii=False, indent=2)[:-2] + ',')
    print('  "languages": {')
    print(',\n'.join('    ' + json.dumps(k) + ': ' + json.dumps(row, ensure_ascii=False)
                      for k, row in data['languages'].items()))
    print('  }\n}')
