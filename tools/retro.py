"""Hand-drawn tiles for the adventure."""
from PIL import Image
from sprites import outline, emit

INK = '#10173e'
PALETTE = dict(n=INK,b='#274399',a='#5279d5',i='#9cccff',c='#59f5ff',w='#fffdec',
               y='#ffdf29',o='#ff9325',r='#ff4045',m='#9d2246',g='#28cd77',t='#096c63',
               l='#98fa54',s='#f5ad69',d='#904431',p='#ff81bc',v='#a54fe5')

def tile(name,rows,edge=True,**swap):
    rows=rows.strip().split()
    img=Image.new('RGBA',(max(map(len,rows)),len(rows)))
    for y,row in enumerate(rows):
        for x,ch in enumerate(row):
            if ch!='.':
                img.putpixel((x,y),tuple(bytes.fromhex(swap.get(ch,PALETTE[ch])[1:]))+(255,))
    emit(name,outline(img) if edge else img)

def build():
    tile('coin','''
    ..oooo..
    .oyyyyo.
    oywwyyyo
    oywyooyo
    oywyosyo
    oywyosyo
    oyyyosyo
    oyyyosyo
    oyyyosyo
    oyyssyyo
    .oyyyyo.
    ..oooo..'''.replace('s','d'))
    tile('grow','''
    ....gggg....
    ..ggllllgg..
    .ggllwwlllg.
    gwwllwwlllwg
    gwwllllwwlwg
    gllggggwwllg
    .tttttttttt.
    ..nwwwwwwn..
    ..nwnwwnwn..
    ..nwnwwnwn..
    ...ssssss...''')
    tile('flower','''
    ....y.y....
    ..yyoyoyy..
    .yorrrrroy.
    .orwwwwwro.
    .yrwnwnwry.
    .orwwwwwro.
    ..yoooooy..
    ....tgt....
    .gg.tgt.gg.
    tllgtgtgllt
    .ttgggggtt.
    ...ttttt...''')
    tile('sailor','''
    ....wwwwwww.....
    ..wwwwwwwwwww...
    ..bbbbbbybbbb...
    ...bwwwwwwwb....
    .ddssooooossdd..
    .dsooonoonoosd..
    ..doownwwnwood..
    ..dsswwnnwwssd..
    ...ddwwwwwwdd...
    ....bbbbbbbb....
    ...biicwwciib...
    ..abbbbyybbbba..
    .awbbbyyyybbbwa.
    .waabbbyybbbaaw.
    ....aaa..aaa....''')
    tile('spinach','''
    ..gg..tt...
    .gllgtggt..
    tllgttgllt.
    .tglgtglgt.
    ...gtgtt...
    .wwwwwwwww.
    .iaaaaaaab.
    .bgglllggb.
    .bgggygggb.
    .bggyyyggb.
    .bgggggggb.
    .iiiiiiiib.''')
    tile('barrel','''
    ...doooooood...
    ..doyyoyyoyod..
    .doddoddddodod.
    .iiwwiiiiiiiia.
    .aaaaabbbbbbba.
    .ooydoodoodood.
    .ooydoodoodood.
    .ooydoodoodood.
    .ooydoodoodood.
    .iiiiiiiiiiiia.
    .aaaabbbbbbbba.
    .ddoododdododd.
    ..ddododdoodd..
    ...ddddddddd...''')
    tile('bear','''
    ..dddd........dddd..
    .dooyoddddddddoyyod.
    .doddoyyyyyyyyodood.
    .ddooyooooooooooodd.
    ..dooonnoooonnoood..
    ..doowwnnoonnwwood..
    ...dowwnnoonnwwod...
    ...doossssssssood...
    ....dsssnrnnsssd....
    ...dddssnnnnssddd...
    .ddooodssnnssdooodd.
    dooyoooddddddoooyood
    doooooooyyyyoooooood
    doooodbbbccbbbdooood
    doooodbbccccbbdooood
    diiiidbbbbbbbbdiiiid
    daaaadnnyyyynndaaaad
    .ddddbbbyyybbbbdddd.
    ....daabb..bbaad....
    ...doooob..booood...
    ...dddddd..dddddd...''')
    tile('pup','''
    .dd..........dd.
    .dod........dod.
    .dooddddddddood.
    .doyyyyyyyyyyod.
    .doyyoyyyyoyyod.
    .doynnoyyonn yod.
    .donyynoon yynod.
    .doywwwwwwwwyod.
    ..dowwwnnwwwod..
    ...dwnnnnnnwd...
    ...dwnrpp rnwd...
    ....dwwwwwwd....
    ..dooodddd oood..
    ..dddd....dddd..'''.replace(' ',''))
    tile('fuse','''
    ....oyy....
    .....r.....
    ....nn.....
    ..aaaaaaa..
    .aicciccca.
    .acnncnnca.
    .aiccc ccia.
    ..bbbbbbb..
    .ayoooooya.
    aiayyyyyaia
    bbabbbbbb bb
    ..aa...aa..'''.replace(' ',''))
    tile('vacuum','''
    ..v.......v..
    .vpv.....vpv.
    .vpvvvvvvvpv.
    .vpppppppppv.
    vpwwnpppnwwpv
    vpwwnpppnwwpv
    .vppnnnnnppv.
    .vpnnnnnnnpv.
    .vppnnnnnppv.
    ..vvvvvvvvv..
    .vvv.....vvv.''')
    tile('orb','''
    ...aaaaaa...
    ..aiiiiiia..
    .aiwwccciia.
    aiccb bbbccia
    aicbnnnnbcia
    aicbnrrnbcia
    aicbnrrnbcia
    aicbnnnnbcia
    aicbbbbbbcia
    .aiccccccia.
    ..aaaaaaab..
    ...bbbbbb...'''.replace(' ',''))
    tile('bomb','''
    .......y.o..
    ........ooy.
    ......dd.y..
    ......d.....
    ....aaaa....
    ..aaaabbba..
    .aiwwabbbba.
    aiwwabbbbnnb
    awabbbbbbnnb
    aabbbbbnnnnb
    abbbbbnnnnnb
    .bbnnnnnnnb.
    ..bnnnnnnb..
    ....bbbb....''')
    tile('drone','''
    ......r......r..
    .....rro....or..
    .vvvrrroonnorrv.
    vvpppvvvrrroorvv
    vpnwwwwwnvvrrrvv
    vnnrrrynnnvvnvvv
    .vmnnnnnvvvmmmv.
    ...vmvvvmmmmm...
    ....vvrroovv....
    .....rrr...vv...
    ....rr......v...''')
    tile('sentry','''
    ....aaaaaaaa....
    ...aiwwwwwwia...
    ..aiccccccccia..
    ..abbbbbbbbbba..
    ..bnnnnnnnnnnb..
    ..bnrryyyyrrnb..
    ..abbbbbbbbbba..
    ...aiiiiiiiaa...
    .aaabbbrrbbbaaa.
    aiiaacbbbbcaaiia
    abaabacc ccabaaab
    .bbabbbbbbbbab b.
    ..abbb....bbba..
    ..iiiia..aiiii..
    ..bbbb....bbbb..'''.replace(' ',''))
    wing='''
    ...bb.....................
    ...biaab..................
    ....biiaab................
    .....biwwiab..............
    ......brwwwib.............
    .r.....brwwwibb...........
    .rrr...brwwwwiccbb........
    .rwwrrrbbbiwbcwwccbb......
    aaabbiiiiiiwbbccccccbb....
    iwwwwwwwwwwwiibbbbbbiwwwo.
    aiiirrrrrrrrwwwwwwwwwooorr
    bbbbooooyyyyrrrrrrrroooorr
    .rrabbbbbbbbbbbaaaaaabbb..
    .rb..biwwwwbbbbbbbbb......
    ....biwwwibb..............
    ...biwwaab................
    ..biiaab..................
    ..bbb.....................'''
    tile('ship0',wing)
    tile('ship1',wing,r='#27ce66',o='#64f082',y='#afff73')
if __name__=='__main__':
    build()
