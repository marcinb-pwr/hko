"""Rebuild the supplemental dictionaries from pinned local copies.

python3 -B scripts/import_references.py SOURCE_DIR DESTINATION_DIR
See docs/SOURCES.md for the source files and terms of reuse.
"""
from pathlib import Path
import argparse
from collections import defaultdict
import gzip
import hashlib
import html
import json
import re
import xml.etree.ElementTree as ET
from import_books import EXCLUDE, UNRESOLVED, key

LOCK = Path(__file__).with_name('references.lock.json')
# Hand-selected noun senses. Descendants mean kinds of things, never prerequisites.
ROOTS = {
    'instruments': '03806455',
    'music-theory': '06827728 06869618 07041860',
    'genres': '07085982 07051211',
    'dance': '00429255',
    'art': '00935235 02746552 08483654 03458753 04963771 04936599',
    'architecture': '05849878 02737428 02901994 14810638',
    'textiles': '03314753 04186446 04328376 04424315',
    'meteorology': '11545095 11445694',
    'hydrology': '09248053',
    'geology': '06125308 09310874 11437786 14720954 14686753 09357302 09358146',
    'optics': '11494354',
    'measurement': '04154560 03739416',
    'electrical': '03274312 03283159',
    'machines': '03795479 03742461 03706297',
    'computer-hardware': '03086983 03749767',
    'programming': '06578068 05855965 06911128',
    'geometry': '13885789 13886094',
    'athletics': '00524569 00464307 00625978 00896250',
    'farming': '11550963 00918295 00920197 03327885 08455525',
    'food': '00244785 07723196 07818393 07721676 13157333 07827392 07828160 07859751 07637670 07714660',
    'music': '03806455 00544270 07034009 06827728 07085982 06869618',
    'visual': '00935235 02746552 08483654 03458753 00429255 04963771 04936599',
    'literature': '07106786 07107220 07120141 07097924 07108561 06389065 06379324 07020800',
    'linguistics': '06182505 06320373 06854415 06362609 07143654 06184139',
    'pedagogy': '00884975 00612720 05761561',
    'design': '05849878 02737428 03183448 02901994 14810638',
    'craft': '00607485 00716196 03314753 04186446 04328376 15122728 04424315',
    'earth': '06125308 09310874 11437786 11545095 11445694 09248053 14720954 14686753 09357302 09358146',
    'space': '09262646 06104629',
    'physics': '11439518 11494354 04154560',
    'engineering': '06134474 03795479 03742461 03274312 03739416 03283159 03706297',
    'software': '03086983 06138021 06578068 05855965 06911128 03749767',
    'math': '06009822 13805793 00871261 06744918 13885789 13886094 13625518',
    'logic': '05671913',
    'sport': '00524569 00464307 00625978 00896250',
    'agriculture': '00244785 11550963 00918295 00920197 07723196 03327885 08455525 07818393 07721676 13157333 07827392 07828160 07859751 07637670 07714660',
    'everyday': '03626258 03410635 03533443 04252125',
}
# Secondary screen for simplified dictionary senses, equipment and energy terms.
OMIT = re.compile(
    r'\b(nuclear|radioactiv\w*|war(?:fare|head)?|military|combat\w*|attack\w*|fighting|'
    r'arm(?:s|y|or|our)|blade\w*|bow(?:s|man|string)?|arrow\w*|archery|sword\w*|knife|knives|'
    r'spear\w*|projectile\w*|cannon\w*|revolver\w*|torpedo\w*|deton\w*|grenade\w*|munition\w*|'
    r'firework\w*|hunter\w*|hunting|killing|harmful|poison\w*|toxic\w*|dangerous|hazardous|'
    r'uranium|plutonium|fissile|fission|enrich(?:ed|ment)|isotopes?|deuterium|tritium|reactors?|'
    r'virus\w*|viral|bacteri\w+|biolog\w*|infect\w*|genomes?|DNA|RNA|genetic\w*|organism\w*|'
    r'cyber\w*|hacker\w*|hacking|password\w*|backdoor|intruder\w*|spyware|pirac\w*|illicit|illegal|'
    r'gambl\w*|betting|casino\w*|tobacco|beer|wine|whisk(?:e)?y|liquor|rum|brandy|inebri\w*|'
    r'offensive|derogatory|vulgar\w*|obsolete|slang|obscen\w*|porn\w*|indecent|nudity|naked|'
    r'vagina\w*|breasts?|bawdy|lewd|striptease|fetish\w*|sadism|masochism|bondage|'
    r'death|fatal\w*|cruel\w*|brutal\w*|racis\w*|religious rite|medicin\w*|therapy|treatment|disease\w*|'
    r'cure\w*|pesticide\w*|fertilizer\w*|flammable|ignit\w*|corrosive|acidic solution|'
    r'source:|nerc|ansi|astm|copyright|trademark|edition|as defined by|as published)\b',re.I)

def allowed(text):
    return not (EXCLUDE.search(text) or UNRESOLVED.search(text) or OMIT.search(text) or
                re.search(r'[©®™�<>]|https?://|\.org/|\.gov/|_{3}', text))


def parse(src):
    lookup={}
    records={}
    valid=False
    with gzip.open(src,'rb') as f:
        for _,el in ET.iterparse(f):
            if el.tag=='LexicalEntry':
                lemma=el.find('Lemma')
                if lemma.get('partOfSpeech')=='n':lookup[el.get('id')]=lemma.get('writtenForm')
                el.clear()
            elif el.tag=='Synset':
                if el.get('partOfSpeech')=='n':
                    names=list(dict.fromkeys(lookup[k] for k in el.get('members').split() if k in lookup))
                    parents=[e.get('target') for e in el.findall('SynsetRelation') if e.get('relType')=='hypernym']
                    records[el.get('id')]=[names,el.findtext('Definition'),parents,el.get('lexfile')]
                el.clear()
            elif el.tag=='Lexicon':
                valid=el.get('id')=='oewn' and el.get('version')=='2026' and el.get('license')=='https://creativecommons.org/licenses/by/4.0'
    if not valid: raise ValueError('Check the Open English Wordnet edition and license')
    return records

def wordnet(directory):
    data = parse(directory/'oewn.xml.gz')
    children = defaultdict(list)
    for k,(_,_,parents,_) in data.items():
        for p in parents:
            children[p].append(k)
    entries = {}
    for domain, roots in ROOTS.items():
        for root in roots.split():
            todo = ['oewn-'+root+'-n']
            while todo:
                k = todo.pop()
                if k in entries:
                    continue
                names,meaning,parents,_ = data[k]
                if not names or not meaning:
                    continue
                screening=' '.join(names)+' '+meaning
                if domain=='instruments' and 'string' in meaning:
                    screening=re.sub(r'\bbow\b','',screening)
                if not allowed(screening):
                    continue
                todo.extend(children[k])
                # Omit an overly narrow string count, voltage described as power,
                # sedimentary rock restricted to clay and an obsolete count of planets.
                if k in ('oewn-02807289-n','oewn-11543971-n','oewn-14722161-n','oewn-09416900-n'):
                    continue
                if not 2 <= len(names[0]) <= 70 or not 19 <= len(meaning) <= 460:
                    continue
                if re.search(r'\b(someone|somebody|a person who|a man who|someone who)\b',meaning):
                    continue
                entries[k]=dict(id=k,term=names[0],definition=meaning,domain=domain,
                                aliases=names[1:4],broader=parents)
    for k,r in sorted(entries.items()):
        r['broader']=[p for p in r['broader'] if p in entries]
        yield r

def energy_field(term):
    rules = [
        ('renewables',r'solar|wind|hydro(?:electric|power)|renewable|biomass|biofuel|geothermal|photovoltaic'),
        ('energy-economics',r'price|cost|bill|credit|subsid|expenditure|trade|tax|tari[f]+|profit|incentive|market|revenue|debt|ratio|contract|compensation|earnings|income|asset|liabilit|equity|accounting'),
        ('end-use',r'heat pump|furnace|air condition|space heat|appliance|refrigerat|building|household|cooling|insulation|lighting|residential|window|heater'),
        ('grid',r'power|load|volt|current|electric|alternat|circuit|grid|transmission|generat|watt|utility|utilities|transformer|ampere|frequency|outage'),
        ('fossil-energy',r'coal|gas|oil|petrol|petrochem|refin|lignite|bitumin|propane|kerosene|diesel|crude|shale|fossil'),
        ('environment',r'emission|pollution|climate|greenhouse|carbon dioxide|global warming'),
    ]
    return next((field for field,pattern in rules if re.search(r'\b(?:'+pattern+')',term,re.I)),'energy-systems')

def energy(directory):
    # Only plain complete paragraphs that identify their source anchor.
    # Omit third-party glossaries, inline media, measurements with markup and cross-references.
    pattern = r'<p><strong><a name="([A-Za-z0-9_-]+)"></a>([^<]+?):</strong>([^<]+?)</p>'
    def text(s):
        return ' '.join(html.unescape(s).split())
    seen=set()
    for path in sorted((directory/'eia').glob('*.html')):
        for anchor,t,d in re.findall(pattern,path.read_text(encoding='utf-8',errors='replace'),re.I):
            term,meaning=text(t),text(d)
            if not (4<=len(term)<=90 and 40<=len(meaning)<=620 and meaning.endswith(('.',')'))):
                continue
            if (not allowed(term+' '+meaning) or not re.search('[a-z]',term) or
                re.match(r'(?:see |refers? to |see also |as (defined|used)|the abbreviation|acronym)',meaning,re.I)
                or re.search(r'\b(?:sources?|reference|cited|glossary|[12]\d{3} edition|see also|see:)\b[:]|[“”"]',meaning,re.I)):
                continue
            locator=path.stem+'#'+anchor
            if locator in seen:
                continue
            seen.add(locator)
            yield dict(id='eia-'+key(locator),term=term,definition=meaning,domain=energy_field(term),
                       aliases=[],broader=[],locator=locator)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('destination',type=Path)
    a=parser.parse_args()
    lock=json.loads(LOCK.read_text())
    for name,digest in lock['sha256'].items():
        if hashlib.sha256((a.source/name).read_bytes()).hexdigest()!=digest:
            raise ValueError('Source changed. Inspect the new revision before updating '+name)
    if {p.name for p in (a.source/'eia').glob('*.html')}!={Path(k).name for k in lock['sha256'] if k.startswith('eia/')}:
        raise ValueError('Unexpected EIA file list')
    a.destination.mkdir(exist_ok=True,parents=True)
    for name,extract in [('oewn',wordnet),('eia',energy)]:
        records=list(extract(a.source))
        data=dict(version=1,**lock['sources'][name],entries=records)
        (a.destination/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        print(name,len(records))

if __name__=='__main__':
    main()
