#!/usr/bin/env python3
"""Download public structured sources into an ignored cache, never execute them."""
import pathlib,urllib.request,concurrent.futures,argparse,shutil
parser=argparse.ArgumentParser();parser.add_argument('directory',type=pathlib.Path);args=parser.parse_args();root=args.directory;root.mkdir(parents=True,exist_ok=True);(root/'csv').mkdir(exist_ok=True)
tables='encounters encounter_methods pokemon_forms locations location_areas evolutions evolution_types ndex_names national_pokedexes versions pokemon_forms_pokedex pokedexes pokedex_group_versions pokedex_to_pokedex_group abilities ability_long_effects moves move_metas move_long_effects'.split()
csvs='pokemon pokemon_species ability_names ability_prose pokemon_evolution item_names move_names move_meta moves pokemon_stats pokemon_abilities'.split()
jobs=[('https://cdn.pokedb.org/data_export_'+n+'_json',root/(n+'.json')) for n in tables]+[('https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/'+n+'.csv',root/'csv'/(n+'.csv')) for n in csvs]
def download(job):
 url,target=job
 if not target.exists():target.write_bytes(urllib.request.urlopen(url,timeout=90).read())
 print(target.name,flush=True)
with concurrent.futures.ThreadPoolExecutor(max_workers=5) as executor:list(executor.map(download,jobs))
shutil.copyfile(pathlib.Path(__file__).with_name('visa.json'),root/'visa.json')
