#!/usr/bin/env python3
"""Import the referenced chat's source-faithful Sword snapshot, without merging dex data."""
import argparse,json,pathlib,hashlib,re
parser=argparse.ArgumentParser();parser.add_argument('--source',type=pathlib.Path,required=True);args=parser.parse_args();root=pathlib.Path(__file__).resolve().parents[1]
rows=json.load(open(args.source/'work/sword-data.json'));sprites=json.load(open(args.source/'work/sprite-data.json'));images=json.load(open(args.source/'work/image-map.json'));catalog=json.load(open(root/'public/assets/introduction/index.json'))['pokemon'];locations=list(dict.fromkeys(x['region'] for x in images[2:]));names=sorted(set(r['name'] for r in rows));keys={}
for name in names:
 sprite=sprites[name];entry=next((x for x in catalog if x['id']==sprite['id']),None)
 if not entry:entry=next((x for x in catalog if x['dex']==sprite['id']),None)
 keys[name]=entry['key'] if entry else None
assert len(rows)==1930 and len(names)==264 and len(locations)==40
assert all(r['mode'] in ['明雷','暗雷'] and 0<r['rate']<=100 for r in rows)
package={'rows':rows,'sprites':{n:sprites[n] for n in names},'profileKeys':keys,'locations':locations,'missing':['6号道路','9号道路（战竞湾）'],'sourceThread':'01a1349e-fabd-7901-b5f3-c3d1d899e589','sourceUrl':'https://www.zhihu.com/collection/777809256','importedAt':'2026-10-13','sourceSha256':hashlib.sha256((args.source/'work/sword-data.json').read_bytes()).hexdigest()}
(root/'public/assets/sword-locations.json').write_text(json.dumps(package,ensure_ascii=False,separators=(',',':')))
print('Sword rows:',len(rows),'species:',len(names),'locations:',len(locations),'unmapped:',[n for n,v in keys.items() if not v])
