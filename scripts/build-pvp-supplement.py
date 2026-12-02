#!/usr/bin/env python3
"""Build independent historical recommendations; never rewrite Champions records."""
import argparse,csv,json,pathlib,re,hashlib
p=argparse.ArgumentParser();p.add_argument('--sources',type=pathlib.Path,required=True);p.add_argument('--pvp',type=pathlib.Path,required=True);p.add_argument('--projection',type=pathlib.Path,required=True);a=p.parse_args();root=pathlib.Path(__file__).resolve().parents[1]
def norm(s):return re.sub('[^a-z0-9]','',s.lower())
def rows(p):return list(csv.DictReader(open(p)))
def latest(rs,lang,idfield,group):
 out={}
 for r in rs:
  if r[lang]!='12' or int(r[group]) not in {17,18,19,20,23,25}:continue
  k=int(r[idfield]);n=int(r[group])
  if k not in out or n>=out[k][0]:out[k]=(n,re.sub(r'\s+','',r['flavor_text']))
 return {k:v[1] for k,v in out.items()}
movesZh={int(x['move_id']):x['name'] for x in rows(a.sources/'csv/move_names.csv') if x['local_language_id']=='12'}
itemNames={int(x['item_id']):x['name'] for x in rows(a.sources/'csv/item_names.csv') if x['local_language_id']=='12'}
itemIds={norm(x['identifier'].replace('--held','').replace('--bag','')):int(x['id']) for x in rows(a.pvp/'items-csv.csv')}
moveFlavor=latest(rows(a.pvp/'move-prose.csv'),'language_id','move_id','version_group_id')
itemFlavor=latest(rows(a.pvp/'item-flavor.csv'),'language_id','item_id','version_group_id')
project={n:{norm(x['name']):x for x in json.load(open(a.projection/(n+'.json')))[n]} for n in ['moves','items']}
dex=json.load(open(a.pvp/'dex.json'));catalog={};targets={'normal':'选择一只相邻宝可梦为目标。','self':'作用于使用者自身。','adjacentAlly':'选择一只相邻同伴为目标。','adjacentAllyOrSelf':'可选择自己或相邻同伴为目标。','allAdjacentFoes':'作用于所有相邻对手；多目标伤害招式在双打中会受到分散伤害修正。','allAdjacent':'作用于所有相邻宝可梦，包括同伴；多目标伤害招式会受到分散伤害修正。','all':'作用于整个场地。','allySide':'作用于己方场地。','foeSide':'作用于对方场地。','allyTeam':'作用于己方队伍。','randomNormal':'随机选择一只相邻对手为目标。','any':'可选择场上的其他宝可梦为目标。','scripted':'作用目标由招式本身的机制决定。'}
custom={
'spore':'使目标陷入睡眠。第六世代起，草属性宝可梦、防尘特性和防尘护目镜持有者免疫粉末招式。电气场地、薄雾场地等效果可能阻止符合条件的目标入睡；替身通常会挡住此招式。',
'ragepowder':'本回合将对手可被引导的单体招式引向自己，常用于保护同伴强化或开出戏法空间。无法引导全体招式；第六世代起，草属性、防尘或防尘护目镜的攻击者不受粉末引导影响。',
'pollenpuff':'对敌方使用时造成虫属性特殊伤害；对同伴使用时不造成伤害，而是回复其最大 HP 的一半。可根据回合局势在进攻与治疗之间切换。',
'protect':'本回合保护自己，挡住大多数针对自己的招式。连续成功使用守住类招式时，后续成功率会下降；佯攻等特定招式可以突破保护。',
'clearsmog':'造成毒属性特殊伤害后，将目标的能力变化重置为零。重置能力不等同于清除场地或异常状态；目标的替身会影响这一效果。',
'gigadrain':'造成草属性特殊伤害，并回复实际造成伤害的一半，回复量向上取整。污泥浆会把吸取回复变成损伤；大根茎会影响回复量。',
'fakeout':'仅在使用者登场后的首个行动回合能够成功。命中后使可畏缩的目标畏缩；精神场地、精神力等效果可能阻止先制攻击或畏缩。',
'trickroom':'扭曲空间持续 5 回合，通常让速度较慢者在相同优先度内先行动。它不颠倒招式优先度；效果中再次使用会恢复正常。',
'followme':'本回合将可被引导的单体招式引向使用者。主要用于双打保护同伴；无法引导所有目标都被攻击的全体招式。',
'tailwind':'在 4 回合内提高己方场上宝可梦的速度。效果持续期间替换上场的队友也会受益；具体回合行动顺序取决于对应世代的速度更新规则。',
}
# Store metadata once. Historical recommendations refer to generation-specific entries.
for gen,gd in dex.items():
 for m in gd['moves']:
  if not m.get('exists') or m.get('num',0)<=0:continue
  ident=m['id'];proj=project['moves'].get(ident,{});effect=proj.get('effectZh') if proj.get('effectZh') not in [None,'--'] else moveFlavor.get(m['num'],'')
  flags=m.get('flags',{});detail=[]
  if ident in custom:detail.append(custom[ident])
  elif moveFlavor.get(m['num']):detail.append(moveFlavor[m['num']])
  if targets.get(m.get('target')):detail.append(targets[m['target']])
  if flags.get('contact'):detail.append('属于接触类招式，可能触发对方的接触类特性或道具。')
  if flags.get('sound'):detail.append('属于声音类招式；隔音会阻止其对持有者生效。'+('第六世代起，通常可以穿透替身。' if int(gen)>=6 else ''))
  if flags.get('bullet'):detail.append('属于球与弹类招式，防弹特性可以使其无效。')
  if flags.get('powder') and ident not in ['spore','ragepowder']:detail.append('属于粉末类招式；草属性、防尘和防尘护目镜通常可以免疫。')
  if flags.get('punch'):detail.append('属于拳类招式，可受到铁拳等效果影响。')
  if flags.get('bite'):detail.append('属于啃咬类招式，可受到强壮之颚影响。')
  if flags.get('slicing'):detail.append('属于切割类招式，可受到锋锐影响。')
  if flags.get('wind'):detail.append('属于风类招式，可与乘风等特性互动。')
  if flags.get('protect'):detail.append('通常可以被守住类保护效果挡住。')
  elif m['category']!='Status' and m.get('target') not in ['self','all']:detail.append('不受通常守住类保护的阻挡。')
  if flags.get('reflectable'):detail.append('可被魔法反射等效果反弹。')
  if m.get('priority',0):detail.append(f'招式优先度为 {m["priority"]:+d}，在相同优先度内通常再比较速度。')
  if m.get('accuracy') is True and m.get('target') not in ['self','all','allySide','foeSide','allyTeam']:detail.append('通常不进行命中率判定，但仍可能被免疫或其他失败条件阻止。')
  catalog[f'{gen}:move:{ident}']={'name':m['name'],'nameZh':movesZh.get(m['num'],proj.get('nameZh',m['name'])),'effectZh':effect,'type':m['type'],'category':m['category'],'power':m.get('basePower') or None,'accuracy':None if m.get('accuracy') is True else m.get('accuracy'),'pp':m['pp'],'priority':m['priority'],'critStage':m.get('critRatio',1)-1,'critNote':'必定击中要害（无阻止要害效果时）' if m.get('willCrit') else ('6.25%' if int(gen)<=6 and m.get('critRatio',1)==1 else None),'detailsZh':detail}
 for i in gd['items']:
  if not i.get('exists'):continue
  ident=i['id'];proj=project['items'].get(ident,{});iid=itemIds.get(ident)
  catalog[f'{gen}:item:{ident}']={'name':i['name'],'nameZh':itemNames.get(iid,proj.get('nameZh',i['name'])),'effectZh':proj.get('effectZh') or itemFlavor.get(iid,'')}
 catalog[f'{gen}:item:nothing']={'name':'Nothing','nameZh':'不携带道具','effectZh':'不携带持有物。'}
formats=[('gen9bssregg','single',9,'朱／紫 · 单打 BSS G'),('gen9ou','single',9,'朱／紫 · 单打 OU'),('gen9ubers','single',9,'朱／紫 · 单打 Ubers'),('gen8ou','single',8,'剑／盾 · 单打 OU'),('gen9vgc2025regg','double',9,'朱／紫 · 双打 VGC G'),('gen9doublesou','double',9,'朱／紫 · 双打 OU'),('gen8doublesou','double',8,'剑／盾 · 双打 OU')]
loaded=[(name,mode,gen,label,{norm(k):v for k,v in json.load(open(a.pvp/(name+'.json')))['data'].items()}) for name,mode,gen,label in formats]
natures={}
ability_choices={}
for file in (root/'public/assets/introduction').glob('*.json'):
 if file.name=='index.json':continue
 data=json.load(open(file))
 for ability in data['abilities']:ability_choices.setdefault(norm(ability['name']),ability)
 for mode in data['modes'].values():
  for nature in mode.get('natures') or []:natures[nature['name']]={k:v for k,v in nature.items() if k not in ['percentage','rank']}
natures['Docile']={'name':'Docile','nameZh':'坦率'}
profiles={};audit=[]
entries=json.load(open(root/'public/assets/introduction/index.json'))['pokemon'];out=root/'public/assets/pvp';out.mkdir(exist_ok=True);used=set();counts={};aliases={'indeedeemale':'indeedee','basculegionmale':'basculegion','meowsticmale':'meowstic','pyroarmale':'pyroar','oinkolognemale':'oinkologne','toxtricityamped':'toxtricity'}
for entry in entries:
 result={};key=norm(entry['key']);key=aliases.get(key,key)
 original=json.load(open(root/'public/assets/introduction'/(entry['key']+'.json')))
 for name,mode,gen,label,records in loaded:
  if mode in result:continue
  species=dex[str(gen)]['species'].get(entry['key'],{})
  if not species.get('exists') or species.get('isNonstandard'):continue
  record=records.get(species['id'])
  if not record or record['Raw count']<30:continue
  denominator=sum(record.get('Abilities',{}).values())
  if not denominator:continue
  choice={'label':label,'month':'2025-01','format':name,'sampleCount':record['Raw count']}
  for field,kind in [('Moves','move'),('Items','item')]:
   values=[]
   for ident,count in sorted(record.get(field,{}).items(),key=lambda x:(-x[1],x[0])):
    ref=f'{gen}:{kind}:{ident}'
    if count>0 and ref in catalog:
     values.append({'ref':ref,'percentage':round(100*count/denominator,4)});used.add(ref)
   choice[field.lower()]=values
  choice['abilities']=[{'name':ability_choices.get(ident,{}).get('name',ident),'percentage':round(100*count/denominator,4)} for ident,count in record.get('Abilities',{}).items() if count>0]
  nature_counts={}
  for spread,count in record.get('Spreads',{}).items():
   nature=spread.split(':')[0];nature_counts[nature]=nature_counts.get(nature,0)+count
  choice['natures']=[{**natures[nature],'percentage':round(100*count/denominator,4)} for nature,count in sorted(nature_counts.items(),key=lambda x:(-x[1],x[0])) if count>0 and nature in natures]
  if choice['moves'] and choice['items']:result[mode]=choice;counts[mode]=counts.get(mode,0)+1
 if result:(out/(entry['key']+'.json')).write_text(json.dumps(result,ensure_ascii=False,separators=(',',':'))+'\n')
 elif (out/(entry['key']+'.json')).exists():(out/(entry['key']+'.json')).unlink()
 selected=None
 for generation,label in [('9','朱／紫'),('8','剑／盾')]:
  species=dex[generation]['species'].get(entry['key'],{})
  if species.get('exists') and species.get('num')==entry['dex'] and not species.get('isNonstandard'):
   selected={'source':label,'generation':int(generation),'types':[t.lower() for t in species['types']],'stats':species['baseStats']}
   abilities=[]
   for slot,name in species['abilities'].items():
    if norm(name) in ability_choices:
     ability={**ability_choices[norm(name)],'kind':'隐藏特性 · 梦特' if slot=='H' else '普通特性'}
     if not any(x['name']==name for x in abilities):abilities.append(ability)
   if abilities:selected['abilities']=abilities
   break
 if selected is None and not original['modes']:
  species=dex['7']['species'].get(entry['key'],{})
  if species.get('exists') and not species.get('isNonstandard') and species.get('num')==entry['dex']:
   selected={'source':'正传历史图鉴（日／月）','generation':7,'types':[t.lower() for t in species['types']],'stats':species['baseStats']}
 if selected is None:
  selected={'source':'宝可梦冠军' if original['modes'] else '正传历史图鉴','types':original['types'],'stats':original['stats'],'abilities':original['abilities']}
 profiles[entry['key']]=selected
 report={'dex':entry['dex'],'name':entry['name'],'key':entry['key'],'basicSource':selected['source'],'types':selected['types'],'stats':selected['stats'],'abilityNames':[x['nameZh'] for x in selected.get('abilities',original['abilities'])],'typesChanged':selected['types']!=original['types'],'statsChanged':selected['stats']!=original['stats'],'previousStats':original['stats']}
 for mode in ['single','double']:
  source=result.get(mode);champion={} if original.get('parentStats') else original['modes'].get(mode,{})
  for field in ['moves','items']:
   report[mode+'_'+field]={'source':source['label'] if source and source.get(field) else '宝可梦冠军' if champion.get(field) else '暂无可靠记录','count':len(source.get(field,[])) if source and source.get(field) else len(champion.get(field) or [])}
 audit.append(report)
# Include details for every Champions move, not only fallback moves.
for f in (root/'public/assets/introduction').glob('*.json'):
 if f.name=='index.json':continue
 for mode in json.load(open(f))['modes'].values():
  for m in mode.get('moves') or []:
   ref='9:move:'+norm(m['name'])
   if ref in catalog:used.add(ref)
(root/'public/assets/pvp-catalog.json').write_text(json.dumps({'choices':{k:catalog[k] for k in sorted(used)},'available':[p.stem for p in sorted(out.glob('*.json'))],'profiles':profiles},ensure_ascii=False,separators=(',',':'))+'\n')
manifest={'priority':['朱／紫','剑／盾','宝可梦冠军'],'snapshot':'2025-01','minimumRawCount':30,'formats':[{'id':n,'mode':m,'generation':g,'label':l,'url':f'https://www.smogon.com/stats/2025-01/chaos/{n}-0.json','sha256':hashlib.sha256((a.pvp/(n+'.json')).read_bytes()).hexdigest()} for n,m,g,l in formats],'counts':counts,'catalogEntries':len(used)}
manifest['dexPackage']='@pkmn/dex@0.11.0'
manifest['metadataSources']={'moves':'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/move_flavor_text.csv','items':'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/item_flavor_text.csv'}
(root/'scripts/introduction/pvp-manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');print(manifest['counts'],'catalog',len(used))

# Audit every national number independently from extra forms.
bydex={}
for report in audit:
 current=bydex.get(report['dex'])
 if current is None or (report['key']==report['key'].split('-')[0] and current['key']!=current['key'].split('-')[0]):bydex[report['dex']]=report
assert set(bydex)==set(range(1,1026)), 'National dex coverage must be exactly 1-1025'
report={'priority':['朱／紫','剑／盾','宝可梦冠军'],'nationalCount':len(bydex),'formCount':len(audit),'national':[bydex[n] for n in range(1,1026)],'forms':audit}
(root/'public/assets/pvp-audit.json').write_text(json.dumps(report,ensure_ascii=False,separators=(',',':'))+'\n')
print('National dex audit',len(bydex),'forms',len(audit),'basic stat changes',sum(r['statsChanged'] for r in audit))
