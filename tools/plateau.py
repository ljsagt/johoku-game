"""Rebuild the small, offline Itabashi extract used by the walk. Python 3, stdlib only."""
import concurrent.futures
import gzip
import json
from pathlib import Path
import re
from urllib.request import Request, urlopen
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
BASE = ('https://assets.cms.plateau.reearth.io/assets/26/859c29-8352-4339-b764-8e6eb42e9eeb/'
        '13119_itabashi-ku_pref_2025_citygml_1_op/udx/')
MESHES = [53395514, 53395504]
NAMES = {'上板橋駅': 'station', '私立城北中学校': 'school'}
# Stable object IDs locate the lots for period scenery. These are creative
# reconstructions, not official building or business names in the source.
LOTS = {
    'bldg_bf8848b2-d49e-40ed-85b3-baf8376db76c': 'forecourt',
    'bldg_0568fdd7-d72a-4505-b4da-ebcc97bbbd7f': 'south',
    'bldg_2c683c39-a7ae-42aa-9b8d-fc553a9d8939': 'east',
    'bldg_9ee1e250-e7f4-4bdf-a93b-0f7f53c693dd': 'west',
    'bldg_9484e12f-f3bf-40ba-b0ff-874c0835048d': 'shops',
    'bldg_10e5addf-c31b-4a50-8dd1-e77bb49345ec': 'shops',
    'bldg_e754d3db-dfe5-47df-a9b4-b0780213c4ad': 'shops',
}
GML = '{http://www.opengis.net/gml}'
route = json.loads(re.search(r'const points = (\[.*?\]);', (ROOT / 'route.js').read_text(), re.S)[1])
segments = list(zip(route, route[1:]))


def points(ring):
    # EPSG:6697 lat/lon/altitude. Match the local metre axes in route.js.
    xyz = [float(x) for x in ring.text.split()]
    return [(round((lon - 139.675) * 90434, 2), round((35.764 - lat) * 110956, 2), z)
            for lat, lon, z in zip(xyz[0::3], xyz[1::3], xyz[2::3])][:-1]


def outlines(element):
    return [[(x, y) for x, y, z in points(pos)] for pos in element.iter(GML + 'posList')]


def near_route(coords):
    # Keep a margin beyond the player's view, including the full polygons of
    # long street blocks intersecting the strip. The school has its own record.
    xs, ys = zip(*coords)
    l, r, t, b = min(xs) - 38, max(xs) + 38, min(ys) - 38, max(ys) + 38
    return any(min(ax, bx) < r and max(ax, bx) > l and min(ay, by) < b and max(ay, by) > t
               for (ax, ay), (bx, by) in segments)


def building(element):
    name = element.findtext(GML + 'name')
    rings = outlines(element.find('{*}lod0RoofEdge'))
    if name not in NAMES and not near_route(rings[0]):
        return
    heights = [z for pos in element.find('{*}lod1Solid').iter(GML + 'posList') for x, y, z in points(pos)]
    h = round(max(heights) - min(heights), 2)
    data = {'outline': rings[0], 'h': h}
    if element.get(GML + 'id') in LOTS:
        data['lot'] = LOTS[element.get(GML + 'id')]
    if len(rings) > 1 or name in NAMES:
        data['holes'] = rings[1:]
    if name in NAMES:
        data.update(name=name, id=element.get(GML + 'id'),
                    measured=float(element.findtext('{*}measuredHeight')),
                    survey=int(element.findtext('.//{*}surveyYear')))
    if name == '区立上板橋第四小学校':
        data['elementary'] = True
    if element.find('{*}lod2Solid') is not None:
        base = min(z for x, y, z in points(element.find('.//{*}GroundSurface//{*}posList')))
        for key, tag in [('roofs', 'RoofSurface'), ('walls', 'WallSurface')]:
            data[key] = [[(x, y, round(z - base, 2)) for x, y, z in points(pos)]
                         for pos in element.findall(f'.//{{*}}{tag}//{{*}}posList')]
    return data


def read_mesh(source):
    layer, mesh = source
    url = BASE + f'{layer}/{mesh}_{layer}_6697_op.gml'
    result = []
    with urlopen(Request(url, headers={'Accept-Encoding': 'gzip'}), timeout=60) as response:
        file = gzip.GzipFile(fileobj=response) if response.getheader('Content-Encoding') == 'gzip' else response
        for _, node in ET.iterparse(file):
            if node.tag.endswith('}Building'):
                record = building(node)
                if record:
                    result.append(record)
            elif node.tag.endswith('}Road'):
                for ring in outlines(node.find('{*}lod1MultiSurface')):
                    if near_route(ring):
                        result.append(ring)
            else:
                continue
            node.clear()
    return result


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    city = {'year': 2025, 'meshes': MESHES}
    blocks, roads = [], []
    sources = [(layer, mesh) for layer in ('bldg', 'tran') for mesh in MESHES]
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        for (layer, mesh), data in zip(sources, pool.map(read_mesh, sources)):
            if layer == 'tran':
                roads.extend(data)
                continue
            for block in data:
                if block.get('name') in NAMES:
                    city[NAMES[block['name']]] = block
                else:
                    blocks.append(block)
    if not all(name in city for name in NAMES.values()) or not roads:
        raise ValueError('Missing landmarks or streets in the Itabashi extract')
    city['school']['name'] = '私立J北中学校'
    text = ('// Generated by tools/plateau.py. 国土交通省「3D都市モデル（Project PLATEAU）東京都板橋区（2025年度）」を加工して作成。\n'
            '// https://www.mlit.go.jp/plateau/  https://www.mlit.go.jp/plateau/site-policy/\n'
            'globalThis.JohokuPlateau=' + encode(city)[:-1] + ',\n'
            '"buildings":[\n' + ',\n'.join(map(encode, blocks)) + '\n],\n'
            '"roads":[\n' + ',\n'.join(map(encode, roads)) + '\n]};\n')
    (ROOT / 'plateau-data.js').write_text(text)
    print(len(blocks), 'buildings plus station and campus,', len(roads), 'road polygons')
