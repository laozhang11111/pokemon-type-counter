#!/usr/bin/env python3
"""Build independently lazy-loaded dex records; preserve original battle data exactly."""
import csv,json,re,html,collections,pathlib,shutil,argparse
ROOT=pathlib.Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser();parser.add_argument('--sources',type=pathlib.Path,required=True);parser.add_argument('--champion',type=pathlib.Path,required=True);parser.add_argument('--projection',type=pathlib.Path,required=True);parser.add_argument('--extra',type=pathlib.Path);parser.add_argument('--output',type=pathlib.Path);args=parser.parse_args()
S=args.sources;OUT=args.output or ROOT/'public/assets/introduction';OUT.mkdir(parents=True,exist_ok=True)
def load(n):return json.load(open(S/(n+'.json')))
def csvrows(n):return list(csv.DictReader(open(S/'csv'/(n+'.csv'))))
def index(n,k):return {str(x[k]):x for x in load(n)}
def norm(s):return re.sub('[^a-z0-9]','',str(s).lower())
def plain(s):
 s=re.sub(r'\{([^;{}]+);[^{}]*\}',r'\1',s or '')
 s=re.sub(r'<br\s*/?>',' · ',s);s=re.sub('<[^>]+>',' ',s)
 return re.sub(r'\s+',' ',html.unescape(s)).strip()
names=index('ndex_names','ndex_id'); forms=load('pokemon_forms');fid={x['id']:x for x in forms};fkey={x['identifier']:x for x in forms};national=index('national_pokedexes','id')
pa={x['identifier']:x for x in csvrows('pokemon')};species={x['id']:x for x in csvrows('pokemon_species')}
original=json.loads((ROOT/'public/assets/pokemon-data.js').read_text().split('=',1)[1].rstrip(';\n'))
if args.extra:original.extend(json.load(open(args.extra)))
# The type-only catalogue omits the female Basculegion because its types are identical.
if not any(x['key']=='basculegion-female' for x in original):
 original.append({'id':int(pa['basculegion-female']['id']),'key':'basculegion-female','display':'幽尾玄鱼（雌性的样子）','types':['water','ghost']})
champ=json.loads((args.champion/'data.js').read_text().split('=',1)[1].rstrip(';\n'))
projection={n:json.load(open(args.projection/(n+'.json')))[n] for n in ['abilities','moves','items','cards']}
abilities=index('abilities','id');ability_zh={x['ability_id']:x['name'] for x in csvrows('ability_names') if x['local_language_id']=='12'}
ability_desc={x['ability_id']:x['effect'] for x in csvrows('ability_prose') if x['local_language_id']=='9'}
ability_champ={norm(x['name']):x for x in projection['abilities']}
move_meta={x['move_id']:x for x in csvrows('move_meta')};move_raw={norm(x['identifier']):x for x in csvrows('moves')}
champ_forms={norm(f['slug']):(p,f) for p in champ['pokemon'] for f in p['forms']}
champ_names={norm(p['name']):p for p in champ['pokemon']}
champ_ids={norm(p['id']):p for p in champ['pokemon']}
BATTLE_ALIASES={'indeedee-male':'indeedee','indeedee-female':'indeedeef','basculegion-male':'basculegion','basculegion-female':'basculegionf','aegislash-shield':'aegislash','aegislash-blade':'aegislash','lycanroc-midday':'lycanroc','toxtricity-amped':'toxtricity','tauros-paldea-aqua-breed':'taurospaldeaaqua','tauros-paldea-blaze-breed':'taurospaldeablaze','tauros-paldea-combat-breed':'taurospaldeacombat'}
ability_detail_zh=json.load(open(ROOT/'scripts/introduction/ability-details-zh.json'))
visa=load('visa');unavailable={k:set(visa[k+'Unavailable']) for k in ['sword','violet']}
# Canonical shape aliases, explicitly defined rather than joining forms by species alone.
alias={'deoxys-normal':'deoxys-default','wormadam-plant':'wormadam-plant-cloak','wormadam-sandy':'wormadam-sandy-cloak','wormadam-trash':'wormadam-trash-cloak','giratina-altered':'giratina-default','shaymin-land':'shaymin-default','basculin-red-striped':'basculin-default','basculin-blue-striped':'basculin-blue-stripe','basculin-white-striped':'basculin-white-stripe','basculegion-male':'basculegion-default','basculegion-female':'basculegion-female','indeedee-male':'indeedee-default','indeedee-female':'indeedee-female','aegislash-shield':'aegislash-default','aegislash-blade':'aegislash-blade','mimikyu-disguised':'mimikyu-default','mimikyu-busted':'mimikyu-busted','toxtricity-amped':'toxtricity-default','toxtricity-low-key':'toxtricity-low-key','dudunsparce-two-segment':'dudunsparce-default','dudunsparce-three-segment':'dudunsparce-three','tatsugiri-curly':'tatsugiri-default','tatsugiri-droopy':'tatsugiri-droopy','tatsugiri-stretchy':'tatsugiri-stretchy','lycanroc-midday':'lycanroc-default','lycanroc-midnight':'lycanroc-midnight','lycanroc-dusk':'lycanroc-dusk','wishiwashi-solo':'wishiwashi-default','wishiwashi-school':'wishiwashi-school','darmanitan-standard':'darmanitan-default','darmanitan-zen':'darmanitan-zen','darmanitan-galar-standard':'darmanitan-galarian','darmanitan-galar-zen':'darmanitan-galarian-zen','keldeo-ordinary':'keldeo-default','keldeo-resolute':'keldeo-resolute','urshifu-single-strike':'urshifu-default','urshifu-rapid-strike':'urshifu-rapid-strike','eiscue-ice':'eiscue-default','eiscue-noice':'eiscue-noice','palafin-zero':'palafin-default','palafin-hero':'palafin-hero','enamorus-incarnate':'enamorus-default','enamorus-therian':'enamorus-therian','landorus-incarnate':'landorus-default','thundurus-incarnate':'thundurus-default','tornadus-incarnate':'tornadus-default'}
alias.update({'zygarde-10-power-construct':'zygarde-10p','zygarde-50-power-construct':'zygarde-50p','magearna-original':'magearna-origin-color','necrozma-dusk':'necrozma-dusk-mane','necrozma-dawn':'necrozma-dawn-wings','eiscue-noice':'eiscue-noice-face','zacian-crowned':'zacian-sword','zamazenta-crowned':'zamazenta-shield','calyrex-ice':'calyrex-ice-rider','calyrex-shadow':'calyrex-shadow-rider',**{'minior-'+c:'minior-'+c+'-core' for c in ['red','orange','yellow','green','blue','indigo','violet']}})
def match(item):
 key=item['key']; pk=pa.get(key); ndex=int(pk['species_id']) if pk else item['id'] if item['id']<=1025 else None
 if not ndex:return None
 if key in fkey:return fkey[key]
 if item['id']<=1025:return next((f for f in forms if f['ndex_id']==ndex and f['is_default_form']),None)
 candidates=[alias.get(key,key),key.replace('-alola','-alolan').replace('-galar','-galarian').replace('-hisui','-hisuian').replace('-paldea','-paldean'),key.replace('-mega','-mega-evolution'),key.replace('-gmax','-gigantamax')]
 for c in candidates:
  if c in fkey:return fkey[c]
 # Only accept normalized exact identifiers after removal of well-known suffix labels.
 canon=lambda s:norm(s.replace('-evolution','').replace('-form','').replace('-cloak','').replace('-breed','').replace('-default','').replace('-alolan','-alola').replace('-galarian','-galar').replace('-hisuian','-hisui').replace('-paldean','-paldea').replace('-gigantamax','-gmax'))
 matches=[f for f in forms if f['ndex_id']==ndex and canon(f['identifier'])==canon(key)]
 return matches[0] if len(matches)==1 else None
mapped={x['key']:match(x) for x in original}; reverse={f['id']:x for x in original if (f:=mapped[x['key']])}
# Evolution grid retains branch stages without inventing parent edges.
trees=collections.defaultdict(list);formtrees=collections.defaultdict(list)
for e in load('evolutions'):
 trees[e['evolution_tree_id']].append(e);formtrees[e['pokemon_form_id']].append(e['evolution_tree_id'])
items_zh={x['item_id']:x['name'] for x in csvrows('item_names') if x['local_language_id']=='12'}
item_en={x['item_id']:x['name'] for x in csvrows('item_names') if x['local_language_id']=='9'}
translation={x['name_english']:x['name_chinese_simplified'] for x in names.values()}
translation.update({item_en[k]:v for k,v in items_zh.items() if k in item_en})
translation.update({'Level up':'升级','level up':'升级','Level Up':'升级','Trade':'连接交换','trade':'连接交换','Friendship':'亲密度','friendship':'亲密度','High friendship':'高亲密度','Daytime':'白天','Nighttime':'夜晚','during the day':'白天','at night':'夜晚','Use':'使用','use':'使用','Female':'雌性','Male':'雄性','female':'雌性','male':'雄性','Dusk':'黄昏','dusk':'黄昏','knowing':'学会','holding':'携带','with':'且','while':'当','or':'或','in':'在'})
TR_PATTERN=re.compile(r'(?<![a-zA-Z])(?:'+'|'.join(re.escape(k) for k in sorted(translation,key=lambda k:-len(k)))+r')(?![a-zA-Z])')
def tr(s):
 s=plain(s)
 s=TR_PATTERN.sub(lambda m:translation[m.group()],s)
 s=s.replace('Lv. Up','升级').replace('high 亲密度','高亲密度').replace('outside of Alola','在阿罗拉地区以外').replace('在 Alola','在阿罗拉地区').replace('must have space left 在 your party','同行队伍有空位').replace('and a 精灵球 在 your bag','且包包中有精灵球')
 s=re.sub(r'Lv\.?\s*(\d+)',r'等级 \1',s)
 return s
locations=index('locations','identifier');areas=index('location_areas','identifier');methods=index('encounter_methods','identifier')
location_zh={'Fields of Honor':'揖礼原野','Soothing Wetlands':'清凉湿原','Forest of Focus':'专注森林','Challenge Beach':'挑战海滩','Loop Lagoon':'圆环海湾','Potbottom Desert':'锅底沙漠','Brawlers’ Cave':'斗志洞窟','Training Lowlands':'锻炼平原','Stepping-Stone Sea':'列岛海域','Honeycalm Sea':'蜂巢海','Honeycalm Island':'蜂巢岛','Insular Sea':'离岛海域','Challenge Road':'挑战之路','Workout Sea':'健身之海','Courageous Cavern':'战斗洞窟','Warm-Up Tunnel':'热身洞穴','Freezington':'冻凝村','Frostpoint Field':'雪中溪谷','Giant’s Bed':'巨人睡榻',"Giant's Bed":'巨人睡榻','Old Cemetery':'远古墓地','Snowslide Slope':'雪崩坡','Tunnel to the Top':'登顶隧道','Path to the Peak':'通顶雪道','Crown Shrine':'王冠神殿','Giant’s Foot':'巨人鞋底',"Giant's Foot":'巨人鞋底','Roaring-Sea Caves':'海鸣洞窟','Frigid Sea':'冻海','Three-Point Pass':'三岔平原','Ballimere Lake':'球湖湖畔','Dyna Tree Hill':'巨树丘陵','paldea':'帕底亚','kitakami':'北上乡','blueberry-academy':'蓝莓学园生态巨蛋','galar':'伽勒尔','isle-of-armor':'铠之孤岛','crown-tundra':'王冠雪原','Glaseado Mountain':'霜抹山','Area Zero':'第零区','Alfornada Cavern':'焙固空洞','Casseroya Lake':'大锅湖','Tagtree Thicket':'印记树林','Dalizapa Passage':'锦穴山道','Savanna Biome':'草原区','Coastal Biome':'海岸区','Canyon Biome':'峡谷区','Polar Biome':'极地区','Lake of Outrage':'逆鳞湖','Axew’s Eye':'牙牙湖之眼',"Axew's Eye":'牙牙湖之眼','Giant’s Mirror':'巨人镜池',"Giant's Mirror":'巨人镜池','Rolling Fields':'煦丽草原','Dappled Grove':'沐光森林','Watchtower Ruins':'瞭望塔旧址','East Lake Axewell':'牙牙湖东岸','West Lake Axewell':'牙牙湖西岸','South Lake Miloch':'美纳斯湖南岸','North Lake Miloch':'美纳斯湖北岸','Giant’s Seat':'巨人凳岩',"Giant's Seat":'巨人凳岩','Motostoke Riverbank':'机擎河岸','Bridge Field':'桥间空地','Stony Wilderness':'沙尘洼地','Dusty Bowl':'巨石原野','Hammerlocke Hills':'拳关丘陵','Giant’s Cap':'巨人帽岩',"Giant's Cap":'巨人帽岩','Slumbering Weald':'微寐森林','Route':'道路','Postwick':'化朗镇','Wedgehurst':'木杆镇','Motostoke':'机擎市','Hammerlocke':'拳关市','Wyndon':'宫门市','North Province':'北部','South Province':'南部','East Province':'东部','West Province':'西部','Area One':'第一区','Area Two':'第二区','Area Three':'第三区','Area Four':'第四区','Area Five':'第五区','Area Six':'第六区'}
encounter_notes_zh=json.load(open(ROOT/'scripts/introduction/encounter-notes-zh.json'))
def encounter_note(raw):
 if raw in encounter_notes_zh:return encounter_notes_zh[raw]
 t=plain(raw)
 biome=re.match(r"Only after increasing the (\w+) Biome's diversity at the League Club",t)
 if biome:return '在蓝莓学园联盟社提升'+{'Savanna':'草原区','Coastal':'海岸区','Canyon':'峡谷区','Polar':'极地区'}.get(biome.group(1),biome.group(1))+'生态多样性后（蓝之圆盘 DLC）。'
 treat=re.match(r'Spawns after receiving a (.+) Treat from Snacksworth',t)
 if treat:return '从点心大叔获得'+tr(treat.group(1))+'点心后出现（蓝之圆盘 DLC）。'+('锁闪。' if 'Never Shiny' in t else '')
 result=tr(raw).replace('Never Shiny','锁闪').replace('After defeating either','击败').replace('After','完成 / 达成后：').replace('If the player grew an','种植').replace('If the player grew a','种植').replace('Part of the','属于').replace('story.','剧情。').replace('and','且')
 return result
def locationtext(s):
 for k,v in sorted(location_zh.items(),key=lambda kv:-len(kv[0])):s=s.replace(k,v)
 return s
method_zh={'symbol-encounter':'明雷 · 可见宝可梦','walking-tall-grass':'暗雷 · 草丛随机遭遇','walking-around':'暗雷 · 随机遭遇','walking-dirt':'暗雷 · 地面随机遭遇','walking-sand':'暗雷 · 沙地随机遭遇','walking-beach':'暗雷 · 海滩随机遭遇','wanderer':'明雷 · 定点游荡','flying':'明雷 · 飞行','surfing':'水上遭遇','fishing':'钓鱼','max-raid-battle':'极巨团体战','tera-raid-battle':'太晶团体战','fixed-tera-encounter':'固定太晶宝可梦','npc-gift':'NPC 赠送','npc-trade':'NPC 交换','revive':'化石复活','special-encounter':'特殊 / 任务遭遇','static-encounter':'固定遭遇','fixed-encounter':'固定遭遇','berry-tree':'摇树遭遇','curry':'咖喱遭遇','mass-outbreak':'大量出现'}
weather={'clear':'晴天','cloudy':'阴天','rain':'雨天','thunderstorm':'雷雨','snow':'下雪','blizzard':'暴风雪','harshsunlight':'日照强烈','sandstorm':'沙尘暴','fog':'雾天'}
encounters=collections.defaultdict(lambda:{'sword':[],'violet':[]})
for e in load('encounters'):
 for version in ['sword','violet']:
  if version not in e['version_identifiers']:continue
  # Story/rental-only appearances are not obtainable encounter routes.
  if re.search(r'can\s*not be caught',plain(e.get('note_markup')),re.I):continue
  area=areas.get(e['location_area_identifier'],{});location=locations.get(area.get('location_identifier'),{});region=location.get('region_area_identifier','')
  rates=[]
  for w,zh in weather.items():
   v=e.get('weather_'+w+'_rate')
   if v is not None:rates.append(zh+'：'+('定点 1 只' if v=='one' else str(v)))
  for k,zh in [('rate_overall','出现率'),('rate_morning','早晨'),('rate_day','白天'),('rate_night','夜晚')]:
   if e.get(k) is not None:rates.append(zh+'：'+str(e[k]))
  for i in range(1,6):
   if e.get('max_raid_rate_'+str(i)+'_star') is not None:rates.append(str(i)+' 星：'+str(e['max_raid_rate_'+str(i)+'_star']))
  weights=[]
  for k,zh in [('probability_overall','生成权重'),('probability_morning','早晨权重'),('probability_day','白天权重'),('probability_evening','傍晚权重'),('probability_night','夜晚权重')]:
   if e.get(k) is not None:weights.append(zh+' '+str(e[k]))
  if e.get('group_rate'):weights.append('成群率 '+e['group_rate'])
  times=[zh for k,zh in [('during_morning','早晨'),('during_day','白天'),('during_evening','傍晚'),('during_night','夜晚')] if e.get(k)]
  row={'place':locationtext(area.get('name',e['location_area_identifier'])),'region':location_zh.get(region,region),'method':method_zh.get(e['encounter_method_identifier'],methods.get(e['encounter_method_identifier'],{}).get('name',e['encounter_method_identifier'])),'levels':e.get('levels'),'rates':rates,'weights':weights,'condition':encounter_note(e.get('note_markup')),'times':times,'afterStoryLevel':e.get('lvl_after_way_home'),'stars':e.get('tera_raid_star_level'),'source':'https://pokedb.org/pokedex/'+e['pokemon_form_identifier']}
  if e.get('trade_for'):row['condition']+=' · 交换对象：'+tr(e['trade_for'])
  encounters[e['pokemon_form_identifier']][version].append(row)
def evolution(f):
 if not f:return []
 tids=formtrees.get(f['id'],[]);tid=tids[0] if tids else None
 if tid is None:return []
 rows=[]
 for e in sorted(trees[tid],key=lambda x:(int(str(x['grid_column']).split()[0]),int(str(x['grid_row']).split()[0]))):
  ef=fid[e['pokemon_form_id']];item=reverse.get(ef['id']);n=names[str(ef['ndex_id'])]
  rows.append({'key':item['key'] if item else None,'name':item['display'] if item else n['name_chinese_simplified']+('（'+ef['form_name']+'）' if not ef['is_default_form'] else ''),'stage':int(str(e['grid_column']).split()[0]),'branch':int(str(e['grid_row']).split()[0]),'condition':tr(e['text_markup']) or '基础阶段','form':ef['identifier'],'id':ef['ndex_id']})
 return rows
def availability(f,version):
 if not f:return None
 ndex=f['ndex_id']
 if ndex in unavailable[version] or (version=='sword' and ndex>898):return False
 if f['is_mega_evolution'] or (version=='violet' and f['is_gmax_form']):return False
 if version=='sword' and f['origin_region_identifier'] in ['hisui','paldea']:return False
 if f['is_default_form']:return True
 if f['identifier'].startswith('rotom-'):return True
 if f['origin_region_identifier']=='hisui' and version=='violet':return True
 if encounters[f['identifier']][version]:return True
 # Unsupported or event/costume shapes require explicit confirmation.
 if f['origin_region_identifier'] in ['alola','galar'] and not any(w in f['identifier'] for w in ['partner','cap','starter','totem']):return True
 return None
manifest=[];missing=[]
for item in original:
 f=mapped[item['key']];ndex=f['ndex_id'] if f else int(pa[item['key']]['species_id']) if item['key'] in pa else item['id'];n=names.get(str(ndex),{}); gender=national.get(str(ndex),{}).get('percentage_male')
 sp=species.get(str(ndex),{});rate=sp.get('gender_rate')
 male=100-int(rate)*12.5 if rate and rate!='-1' else None
 if gender not in [None,'???']:male=float(gender)
 if ndex in [29,30,31]:male=0
 if ndex in [32,33,34]:male=100
 sexnote='当前所选形态为雌性；比例展示整个物种的野生性别分布。' if 'female' in item['key'] else '当前所选形态为雄性；比例展示整个物种的野生性别分布。' if 'male' in item['key'] else None
 entry={'key':item['key'],'id':item['id'],'dex':ndex,'name':item['display'],'types':item['types']};manifest.append(entry)
 cf=champ_forms.get(norm(item['key']));cp=champ_ids.get(norm(BATTLE_ALIASES.get(item['key'],item['key'])));shape=cf[1] if cf else None
 if not cp and f and f['is_default_form']:cp=champ_ids.get(norm(n.get('identifier','')))
 # Exact statistical joins only: a variant never silently inherits the base species distribution.
 is_mega=bool(f and f['is_mega_evolution']);parent=False
 if is_mega and not cp:cp=champ_ids.get(norm(n.get('identifier','')));parent=bool(cp)
 elif is_mega and cp:parent=True
 if item['key']=='aegislash-blade' and cp:parent=True
 stats=shape['stats'] if shape else {k:f[v] for k,v in [('hp','stat_hp'),('atk','stat_attack'),('def','stat_defense'),('spa','stat_spatk'),('spd','stat_spdef'),('spe','stat_speed')]} if f else None
 abilitylist=[]
 if f:
  for field,kind in [('ability_primary_id','普通特性'),('ability_secondary_id','普通特性'),('ability_hidden_id','隐藏特性 · 梦特')]:
   aid=f.get(field)
   if not aid:continue
   a=abilities[str(aid)];ca=ability_champ.get(norm(a['name']),{})
   abilitylist.append({'name':a['name'],'nameZh':ca.get('nameZh') or ability_zh.get(str(aid),a['name']),'kind':kind,'effectZh':ca.get('effectZh') or '暂无中文说明','detail':ca.get('effect') or plain(ability_desc.get(str(aid),'')), 'detailZh':ability_detail_zh.get(a['name'])})
 elif shape:
  abilitylist=[{**a,'kind':'该形态特性','detail':a.get('effect','')} for a in shape['abilities']]
 ev=evolution(f);enc=encounters[f['identifier']] if f else {'sword':[],'violet':[]}
 relatives={v:[] for v in ['sword','violet']}
 for v in relatives:
  for rel in ev:
   current=next((x for x in ev if x['form']==(f or {}).get('identifier')),None)
   if not current or rel['stage'] >= current['stage']:continue
   # Regional species in distinct rows cannot inherit another branch's encounters.
   if rel['branch']!=current['branch'] and any(x['stage']==rel['stage'] and x['branch']==current['branch'] for x in ev):continue
   rows=encounters[rel['form']][v]
   if rows:relatives[v].append({'name':rel['name'],'key':rel['key'],'encounters':rows})
 modes={}
 if cp:
  for mode,m in cp['modes'].items():
   mm={k:m.get(k) for k in ['rank','abilities','items','moves','natures']}
   for move in mm.get('moves') or []:
    raw=move_raw.get(norm(move['name']),{});meta=move_meta.get(raw.get('id'),{})
    move['critStage']=int(meta['crit_rate']) if meta.get('crit_rate') else None
    move['critNote']='必定击中要害（无阻止要害效果时）' if re.search('必定.*要害',move.get('effectZh','')) else '一击必杀，不计算通常要害率' if '陷入昏厥' in move.get('effectZh','') else None
    move['hits']=[meta.get('min_hits'),meta.get('max_hits')]
   modes[mode]=mm
 record={**entry,'form':f['identifier'] if f else None,'stats':stats,'male':male,'sexNote':sexnote,'genderless':rate=='-1','abilities':abilitylist,'evolution':ev,'visa':{v:availability(f,v) for v in ['sword','violet']},'encounters':enc,'relatives':relatives,'modes':modes,'parentStats':parent,'battleName':cp['nameZh'] if cp else None,'battle':champ['battleData'],'sourceDate':'2026-10-13','source':'https://pokedb.org/pokemon/'+n['identifier'] if f else 'https://pokeapi.co/','formWarning':None if f else '基础图鉴暂未匹配该形态，未套用本体数值。'}
 if f and f['is_mega_evolution']:record['evolutionNote']='超级进化是战斗中暂时的形态变化；剑盾、朱紫不支持该形态。'
 if not f:missing.append(item['key'])
 (OUT/(item['key']+'.json')).write_text(json.dumps(record,ensure_ascii=False,separators=(',',':')))
(OUT/'index.json').write_text(json.dumps({'pokemon':manifest,'battle':champ['battleData'],'sourceDate':'2026-10-13','sources':['https://pokedb.org/data-export/','https://github.com/PokeAPI/pokeapi','https://github.com/laozhang11111/pokemon-champions-h5']},ensure_ascii=False,separators=(',',':')))
print('Records:',len(manifest),'unmatched forms:',missing)
