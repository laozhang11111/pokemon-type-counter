#!/usr/bin/env python3
"""Merge separately generated, exact-form records into the introduction catalogue."""
import argparse,json,csv,pathlib,collections
p=argparse.ArgumentParser();p.add_argument('--sources',type=pathlib.Path,required=True);p.add_argument('--generated',type=pathlib.Path,required=True);a=p.parse_args();root=pathlib.Path(__file__).resolve().parents[1];out=root/'public/assets/introduction'
def rows(n):return list(csv.DictReader(open(a.sources/'csv'/(n+'.csv'))))
extra=json.load(open(root/'scripts/introduction/catalogue-extra.json'));stats=collections.defaultdict(dict);statkeys={1:'hp',2:'atk',3:'def',4:'spa',5:'spd',6:'spe'}
for row in rows('pokemon_stats'):stats[int(row['pokemon_id'])][statkeys[int(row['stat_id'])]]=int(row['base_stat'])
pa={int(x['id']):x for x in rows('pokemon')};sp={int(x['id']):x for x in rows('pokemon_species')};abi=collections.defaultdict(list);an={x['id']:x for x in json.load(open(a.sources/'abilities.json'))};azh={int(x['ability_id']):x['name'] for x in rows('ability_names') if x['local_language_id']=='12'}
for row in rows('pokemon_abilities'):abi[int(row['pokemon_id'])].append(row)
choices={}
for file in out.glob('*.json'):
 if file.name=='index.json':continue
 for c in json.load(open(file))['abilities']:choices.setdefault(c['name'],c)
for item in extra:
 record=json.load(open(a.generated/(item['key']+'.json')));pid=item['id']
 if len(stats[pid])==6:record['stats']=stats[pid]
 if not record['abilities']:
  for row in abi[pid]:
   aid=int(row['ability_id']);name=an.get(aid,{}).get('name','');c=choices.get(name)
   if c:record['abilities'].append({**c,'kind':'隐藏特性 · 梦特' if row['is_hidden']=='1' else '普通特性'})
   elif name:record['abilities'].append({'name':name,'nameZh':azh.get(aid,name),'kind':'隐藏特性 · 梦特' if row['is_hidden']=='1' else '普通特性','effectZh':'暂无详细说明'})
 if record['form'] is None:
  record['form']=item['key'];record['formWarning']=None if record['stats'] and record['abilities'] else '该形态部分资料尚未收录。'
 if record['stats'] is None:raise ValueError('Unverified base stats: '+item['key'])
 (out/(item['key']+'.json')).write_text(json.dumps(record,ensure_ascii=False,separators=(',',':'))+'\n')
index=json.load(open(out/'index.json'));present={x['key'] for x in index['pokemon']};generated={x['key']:x for x in json.load(open(a.generated/'index.json'))['pokemon']}
for item in extra:
 if item['key'] not in present:index['pokemon'].append(generated[item['key']])
# Explicitly name and map both families; PokeDB's default differs from PokeAPI's.
key='maushold-family-of-four';d=json.load(open(a.generated/(key+'.json')));d['name']='一家鼠（四只家庭）';(out/(key+'.json')).write_text(json.dumps(d,ensure_ascii=False,separators=(',',':'))+'\n')
for item in index['pokemon']:
 if item['key']==key:item['name']=d['name']
(out/'index.json').write_text(json.dumps(index,ensure_ascii=False,separators=(',',':'))+'\n');print('Form catalogue',len(index['pokemon']))
