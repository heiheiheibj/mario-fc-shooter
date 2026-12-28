"""Hand-pixelled portraits for the supply medals, at game resolution."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ART = Path(__file__).resolve().parents[1] / 'art'
INK = '#10173e'
WHITE = '#fffdeb'

# Each portrait occupies a 24 x 26 grid. Use the same ink for the features
# and the silhouette so the face remains legible against its coloured rim.
# H/A/B = hair, l/p/s/d = skin, C/V = clothing, R = accent.
TRUMP = """
........AAAAAAAA........
.....AAAHHHHHHHHAAA.....
...AAHHHHHHAAAAAHHHAA...
..AHHHHAAAAAAAABAAAHAA..
.HHAAAAAABBBBBBAAHAAAA..
HAAAAAABBssssssBBAAAAAA.
.AAAABBppplllpppppBBAAA.
..ABBpplllpppppppppBBAA.
..AApplpppssssspppppBA..
..ABpBBBBpppppppBBBpBA..
..ABppddBBBpppBBBddpBB..
..BsplWWKKWplpWKKWWlps..
.psppppssspppppssspppsp.
.dsppsspppplppspppsppsd.
..dsppspppsssddpppsssd..
...spppppspppppspppps...
...sppppspRRRRRRsppss...
...sppppppRdKKdRpppps...
...ssppppppRRRRppppss...
...ssppppplllpppppsss...
....dsspppppppppsssd....
....CKdssssssssssdKC....
...CVWWKKddddddKKWWVC...
..CCCVWWWKRRRRKWWWVCCC..
..CCCVVWWWKRRKWWWVVCCC..
...CCCVVWWKRRKWWVVCCC...
"""

MUSK = """
..............AAA.......
..........AAAAHHAAA.....
.......AAAHHHHAAAAAA....
.....AAHHHAAAAAABBAAA...
....AHHAAAAABBBAAABBA...
...AAHAAABBBpppssBBBAA..
...AAAABspppllllpssBBA..
..AAABspppllllllpppsBA..
..AABpppllllllpppppsBA..
..ABppppppppppBBBpppBB..
..BBppBBBBpppBpppBBpsB..
..BspppsssBppppssspppB..
.spsppWWKKWplpWKKWWpsps.
.spppppssspppppssspppps.
.spspppppplppspppsppsds.
..dsppppppsssdppppdpsd..
...sppppppppppppddpps...
...sspppdppppdddpppss...
....sppppddddpppppps....
....ssppppplllpppss.....
.....dsspppppppssd......
....CVCKddddddddKCVC....
...CVCCCKKssssKKCCCVC...
..CCVCCCCWWCCWWCCCCVCC..
..CCVCCCCCCWWCCCCCCVCC..
...CCCCCCWWCCWWCCCCCC...
"""

HUANG = """
........HHHHHHHH........
......HHHHAAHHHHHH......
....HHHHHHAAAHHHAHHH....
...HHAHHAAAAAAAHHAAAA...
..HHAAHAAABBBBAAAAAHAH..
..HAHAAABBssssBBBAAAAH..
.HHAAAABppplllppsBBAAHH.
.HAAABpppllllllpppsBAAH.
.HAABppppppppppppppsBAH.
.AABppBBBBppppBBBBppsAA.
.ABpppppppppppppppppsBA.
.BKKKKKKKKKppKKKKKKKKKB.
.pKKWWppppKKKKppppWWKKp.
.spKWpppppKppKpppppWKps.
.spKppKKppKplKppKKppKps.
.spKppppppKpsKppppppKps.
..spKKKKKKpssdKKKKKKps..
..spppssppppppppssppps..
...spppdWWWWWWWWdppps...
...sppppdWWWWWWdpppps...
....sspppddddddpppss....
....KdssppplllppssdK....
...CVKKdssssssssdKKVC...
..CCCVCKKppppppKKCVCCC..
..CCKCVCCKRRRRKCCVCKCC..
...CKCCVCKRRRRKCVCCKC...
"""

ZUCK = """
.......AAA..AAAA........
.....AAHHAAAHHHAAHA.....
....AHHAAHHAAAAAHHHA....
...AHAAABAAAHHABAABAA...
..AAABHAAABAAABAHHABHA..
..AHBAAABppBBppAABBAAA..
..ABppBBppppppppBBppBA..
..ABpppppllllllpppppBA..
..BppppllllllllllpppsB..
..BpppppppppppppppppsB..
..BpppBBBBppppBBBBppsB..
..BpppppppppppppppppsB..
.sspppWWKKWppWKKWWpppss.
.sppppWRKRWplWRKRWpppps.
.dpspppssspllpssspppspd.
.dpspppppplppsppppppspd.
.spsppppppsssdppppppspd.
..dsppppppppppppppppsd..
....pppdppppppppdpps....
....spppddddddddppps....
.....sppppplllpppps.....
.....sspppppppppss......
......CssppppppssC......
....CVCCKssssssKCCVC....
...CVVCCCKKKKKKCCCVVC...
...VVVCCCCCCCCCCCCVVV...
"""

LEIJUN = """
........AAAAAAA.........
......AAHHHHAAABAA......
....AAHHHHAAAABAAAAA....
...AHHHAAAAABBBAAHAAA...
..AHHAAAAAABBssBAAHAAA..
..AAAAAAABBssppsBAAHAA..
..AAAABBssppplppsBBAAA..
..AABBpppllllllpppsBAA..
..ABpppllllllllppppsBA..
..ABpppppppppppppppsBA..
..BBppBBBBppppBBBBpsBB..
..BsBBppppppppppppBBsB..
.spppppsssplppsssppppps.
.spsppKKKKplppKKKKppsps.
.spspKppppplpsppppKpsps.
.dsspppsspplpsppssppssd.
..dsppspppsssdspppspsd..
...spppspppppppppspps...
....sppdWWWWWWWWdpps....
....ssppdWWWWWWdppss....
.....ssppddddddppss.....
.....KdssppplppssdK.....
....CVWKdssssssdKWVC....
..CCCVWWKKppppKKWWVCCC..
..CCCVVWWWKppKWWWVVCCC..
...CCCCVWWWRRWWWVCCCC...
"""

# Rim, bevel, and face palette in the same order as the character key.
MEDALS = {
    'trump': (TRUMP, '#ffe12b', '#ef880a',
              'fff5aa ffd246 ca721e ffdda0 ffa360 e16b40 913635 25449a 4685e5 ed2839'),
    'musk': (MUSK, '#49f3ff', '#1671d6',
             'a2725b 573a43 2e2139 ffe8bc ffc691 e88968 8c3d40 151837 46476c fffdeb'),
    'huang': (HUANG, '#ff6575', '#c91d51',
              'fffdeb c2d7ed 7784a8 ffe6a8 ffc17b e68b55 923e39 151837 697999 93e42b'),
    'zuck': (ZUCK, '#72ff6a', '#0baf65',
             'f3a558 ae5632 6d3333 fff0d0 ffd0a4 ec8b75 99404a 3458b6 6d9bf6 2185c9'),
    'leijun': (LEIJUN, '#ff9c25', '#db490d',
               '53618b 26294b 14132e ffe8b2 ffc187 e7895d 963c31 1953a6 5896df ff741b'),
}


def medal(grid, rim, bevel, colors):
    palette = dict(zip('HABlpsdCVR', ['#' + color for color in colors.split()]))
    palette.update(K=INK, W=WHITE)
    face = Image.new('RGBA', (32, 32))
    rows = grid.strip().splitlines()
    assert len(rows) == 26
    pen = ImageDraw.Draw(face)
    for y, row in enumerate(rows):
        assert len(row) == 24, (y, row)
        for x, key in enumerate(row):
            if key != '.':
                pen.point((x + 4, y + 3), palette[key])

    coin = Image.new('RGBA', face.size)
    pen = ImageDraw.Draw(coin)
    pen.rounded_rectangle((0, 0, 31, 31), 10, INK)
    pen.rounded_rectangle((1, 1, 30, 30), 9, bevel)
    pen.rounded_rectangle((1, 1, 29, 28), 9, rim)
    pen.line([(3, 8), (3, 6), (6, 3), (8, 3)], WHITE)
    pen.line((10, 2, 16, 2), WHITE)
    mask = face.getchannel('A').filter(ImageFilter.MaxFilter(3))
    coin.paste(INK, (0, 0, 32, 32), mask)
    coin.alpha_composite(face)
    return coin


def build_portraits():
    ART.mkdir(exist_ok=True)
    for name, spec in MEDALS.items():
        medal(*spec).save(ART / (name + '.png'), optimize=True)


if __name__ == '__main__':
    build_portraits()
