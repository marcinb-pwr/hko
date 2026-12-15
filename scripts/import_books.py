"""Build the reference graph from local OpenStax CNXML at pinned CC BY 4.0 revisions.

Usage: python3 scripts/import_books.py SOURCE_DIR DESTINATION_DIR
For example SOURCE_DIR/astronomy/collections/astronomy-2e.collection.xml.
Only the text files in collections/, modules/ and LICENSE are needed.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET

LOCK = Path(__file__).with_name('books.lock.json')
# Exclude sensitive or high-risk excerpts even when an entire book is licensed.
# Screened extracts still need editorial review before use with a specific audience.
EXCLUDE = re.compile(
    r'\b(sex(?:ual\w*|es)?|porn\w*|rape\w*|genital\w*|penis|vagin\w*|erotic\w*|intercourse|'
    r'prostitut\w*|masturba\w*|nude|explicit content|nsfw|ejaculat\w*|orgasm\w*|puberty|'
    r'weapon\w*|artillery|guns?|gunpowder|firearms?|bullets?|rifles?|pistols?|bomb\w*|'
    r'explosive\w*|missiles?|ammunition|shoot\w*|murder\w*|abuse|torture|trafficking|suicide|tortur\w*|suicid\w*|self.harm|'
    r'drug\w*|cocaine|heroin|opioid\w*|cannabis|marijuana|alcohol\w*|'
    r'dna sequencing|cloning|viral replicat\w*|pathogen\w*|genetic engineering|'
    r'biotechnology|pcr|polymerase chain reaction|recombinant|crispr|plasmids?|'
    r'ransomware|exploit code|malware|steal|shoplift|launder money|commit fraud|'
    r'fair use|copyrighted|all rights reserved|used with permission)\b', re.I)
UNRESOLVED = re.compile(
    r'(https?://|www\.|[\w.]+@[\w.]+|[Ff]igure \d|[Tt]able \d|[Ss]ee (?:the )?(?:above|below)|'
    r'\(\s*\)|\[\s*\]|[«»]|[Cc]redit:|©|^by the end|^in the following|^the following|'
    r'[Ww]hich of the following (?:is|are) shown|^as (?:we|you) (?:saw|can see))')
BAD_TAGS = {'math','figure','table','media','image','video','footnote','equation','sup','sub','quote','cite','list','newline'}
CLASS_SKIP = re.compile(r'student-sample|public-domain|permission|excerpt|fair-use|quotation')

def xml(file):
    root = ET.parse(file).getroot()
    for element in root.iter():
        element.tag = element.tag.rsplit('}',1)[-1]
    return root

def plain(el):
    return ' '.join(''.join(el.itertext()).split()) if el is not None else ''

def clean(el, limit=900):
    if el is None:
        return ''
    for child in el.iter():
        if child.tag in BAD_TAGS or CLASS_SKIP.search(child.get('class','')):
            return ''
        if child.tag == 'link' and not plain(child):
            return ''
    s = plain(el)
    if not s or len(s)>limit or EXCLUDE.search(s) or UNRESOLVED.search(s):
        return ''
    return s

def key(text):
    return hashlib.sha256(text.encode()).hexdigest()[:12]

def paragraphs(section):
    return [t for p in section.findall('./para') if len(t:=clean(p,1400))>=50 and t[-1] in '.?!.”']

def checks(root):
    # Only use self-contained question/solution pairs. Preserve source option order.
    found = {}
    independent = ('review-questions','self-check-questions','assessment-questions','critical-thinking')
    exercises = [ex for sec in root.findall('.//section') if sec.get('class') in independent
                 for ex in sec.findall('exercise')]
    for ex in exercises:
        problem, solution = ex.find('problem'), ex.find('solution')
        if problem is None or solution is None or len(problem.findall('para'))!=1:
            continue
        if any(c.tag not in ('para','list') for c in problem) or len(solution)!=1:
            continue
        q, a = clean(problem.find('para'),420), clean(solution.find('para'),850)
        if len(q)<12 or not a or re.search(r'(preceding|previous|graph shown|image|diagram|[Ff]igure|[Tt]able |this case|this example|case study|this information|this scenario|was mentioned|as discussed|previously|the data|above example|[Ee]xercise \d|this chapter|this section|the text |the reading|the passage|[Aa]ccording to the)',q):
            continue
        items = [clean(x,250) for x in problem.findall('list/item')]
        if items:
            if not (3<=len(items)<=6 and all(items) and len(set(items))==len(items)):
                continue
            if not re.fullmatch('[a-fA-F][.]?',a):
                continue
            index = ord(a[0].lower()) - ord('a')
            if index >= len(items):
                continue
            answer = dict(options=items,correctIndex=index)
        else:
            if len(a)<20 or q[-1] not in '?.' or 'following' in q or '___' in q:
                continue
            answer = dict(answer=a)
        found[q] = dict(id=key(q),question=q,**answer)
        if len(found)==4:
            break
    return list(found.values())

def extract(el, slug, module):
    title = clean(el.find('title'),180)
    if slug == 'physics' and module == 'm54574':  # Omit an ambiguous account of binding energy.
        return
    if not title or re.search(r'^(preface|introduction|references|answer key|chapter review|glossary|further reading|index|chapter summary|review questions)$',title,re.I):
        return
    if re.search('student sample|trailblazer|reading sample|annotated sample|annotated text|annotated reading|[Ll]iteracy [Nn]arrative of', title, re.I):
        return
    sections = el.findall('.//section')
    objectives = el.findall('metadata/abstract/list/item')
    if slug == 'college-success':
        objectives += [i for i in el.findall('content/list/item') if plain(i).endswith('?')]
    for s in sections + el.findall('.//note'):
        if s.get('class')=='learning-objectives' or plain(s.find('title')).lower() in ('learning objectives','learning outcomes'):
            objectives += s.findall('list/item')
    obj = list(dict.fromkeys(t for x in objectives if len(t:=clean(x,290))>=12))[:6]
    definitions = {}
    for d in el.findall('.//glossary/definition'):
        name, meaning = clean(d.find('term'),110), clean(d.find('meaning'),720)
        if name and len(meaning)>6 and len(name)>=2:
            definitions[name] = dict(id=key(name),term=name,definition=meaning)
    texts = [p for s in sections if s.get('class') in ('summary','section-summary') for p in paragraphs(s)]
    texts += [p for s in sections if s.get('class') in ('summary','section-summary')
              for item in s.findall('list/item') if len(p:=clean(item,700))>=45]
    if slug=='college-success':
        texts = []
    kind = 'summary'
    if not texts and obj:
        kind = 'excerpt'
        for s in [el.find('content'),*el.findall('content/section')]:
            if s is None or s.get('class')=='learning-objectives':
                continue
            texts += [p for p in paragraphs(s) if not re.search(r'^(This chapter|Many other|In this|Look |Read |[Tt]his (section|chapter)|Note:|[Ff]or example|[Aa]s you |[Ss]ee |[Ii]n the last|[Tt]o do so|[Rr]ecall|We (saw|now)|[Tt]hese |[Ss]uppose |[Ii]t |[Tt]hey |[Tt]hus|[Hh]owever|[Qq]uestion|[Aa]nswer|[Ll]earning )|following:|[“”].{100}',p)]
            if texts:
                break
    overview = texts[0] if texts else ''
    terms = list(definitions.values())
    if not terms and not overview:
        return
    if not obj and len(terms)<2 and not overview:
        return
    return dict(id=module,title=title,objectives=obj,**({kind:overview} if overview else {}),
                concepts=terms,checks=checks(el))

def convert(directory, source):
    src = directory / source['repository'].split('osbooks-')[-1]
    root = xml(src/'collections'/(source['slug']+'.collection.xml'))
    license_url = root.find('metadata/license').get('url')
    if not (license_url.endswith('/by/4.0/') and (src/'LICENSE').read_text().startswith('Attribution 4.0 International')):
        raise ValueError('Check license for '+source['slug'])
    preface = root.find('content/module')
    blocks = []
    seen = set()
    for sub in root.findall('.//subcollection'):
        title = clean(sub.find('title'),240)
        if not title or re.search(r'\b(reproductive|viruses|virus|immunity|immune system|prokaryotes|infectious|microbial|nuclear physics|bacteria|virology|gene regulation|molecular cloning|genomes|DNA replication)\b',title,re.I):
            continue
        if source['slug']=='chemistry-2e' and not re.search(
                r'^(Essential Ideas|Atoms, Molecules, and Ions|Electronic Structure|Chemical Bonding|'
                r'Advanced Theories of Covalent Bonding|Gases|Liquids and Solids|Thermochemistry|'
                r'Solutions and Colloids|Fundamental Equilibrium Concepts|Thermodynamics|Acid-Base Equilibria)', title):
            continue
        if source['slug']=='lifespan-development' and re.search(r'Genetic|Prenatal|Death, Dying',title):
            continue
        if source['slug']=='biology-2e' and not re.search(
                r'Photosynthesis|Plant Form|Plant Nutrition|Animal Body|Nervous System|'
                r'Endocrine System|Respiratory System|Circulatory System|Sensory Systems|'
                r'Musculoskeletal System|Animal Nutrition|Biosphere|Community Ecology|'
                r'Ecosystems|Conservation Biology|Vertebrates|Invertebrates|Seed Plants|'
                r'Evolution of Populations|Origin of Species|Phylogenies', title):
            continue
        sections = []
        for mod in sub.findall('content/module'):
            mid = mod.get('document')
            if mid in seen:
                continue
            doc = xml(src/'modules'/mid/'index.cnxml')
            rec = extract(doc,source['slug'],mid)
            if rec:
                sections.append(rec)
                seen.add(mid)
        if sections:
            blocks.append(dict(id=key(title),title=title,sections=sections))
    if not blocks:
        raise ValueError('No material in '+source['slug'])
    return dict(version=1,**source,title=plain(root.find('metadata/title')),
                rights='OpenStax, Rice University and credited authors',
                license='CC-BY-4.0',creditsModule=preface.get('document') if preface is not None else '',
                chapters=blocks)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    parser.add_argument('destination',type=Path)
    parser.add_argument('--book',action='append',help='Only import this slug. May be repeated.')
    args = parser.parse_args()
    args.destination.mkdir(parents=True,exist_ok=True)
    for spec in json.loads(LOCK.read_text()):
        if args.book and spec['slug'] not in args.book:
            continue
        data = convert(args.source,spec)
        target = args.destination / (spec['slug']+'.json')
        target.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
        print(target)

if __name__ == '__main__':
    main()
