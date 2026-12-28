"""Pose and recolor the five supplied FC character sprites, on their native grid."""
from PIL import Image, ImageDraw
from sprites import pixels, outline, emit, at, WHITE, EDGE

CAP = ['#fa3527', '#25c64a']
DENIM = ['#2457bc', '#234191']
SKIN, HAIR, BOOT = '#ffb666', '#50262a', '#8f4026'
GOLD = '#ffdc3a'


def adapt(n, i, fire=False):
    source = pixels(n)
    # The artwork uses a three-color palette. Split colors at the original
    # cap, moustache, gloves and shoe rows to keep silhouettes clear at 1x.
    large, leap = source.height == 32, n == 1
    cap = WHITE if fire else CAP[i]
    pants = CAP[i] if fire else DENIM[i]
    for y in range(source.height):
        for x in range(source.width):
            r, g, b, a = source.getpixel((x, y))
            if not a:
                continue
            skin = (r, g, b) == (234, 158, 34)
            dark = (r, g, b) in [(107, 109, 0), (56, 135, 0)] or (fire and (r, g, b) == (181, 49, 32))
            if large:
                if y < 4:
                    col = (CAP[i] if fire else WHITE) if skin else cap
                elif y < 12:
                    col = HAIR if dark else SKIN
                elif y >= 28:
                    col = BOOT
                elif skin:
                    col = GOLD if y == 19 else WHITE
                else:
                    col = cap if dark else pants
            elif leap:
                if y <= 2 and x >= 13 and skin:
                    col = WHITE
                elif y <= 2:
                    col = cap
                elif y < 8:
                    col = SKIN if skin else cap if x >= 13 and y < 5 else HAIR
                elif dark:
                    col = BOOT if y > 11 or x == 15 else cap
                elif skin:
                    col = WHITE if x < 3 else GOLD
                else:
                    col = pants
            elif y < 2:
                col = cap
            elif y < 7:
                col = HAIR if dark else SKIN
            elif y >= 14:
                col = BOOT
            elif skin:
                col = GOLD if y == 10 and 3 < x < 9 else WHITE
            else:
                col = cap if dark else pants
            source.putpixel((x, y), tuple(bytes.fromhex(col[1:])) + (255,))
    return source


def small_poses(i):
    # The supplied small Mario is mid-jump, small Luigi is standing.
    # Exchange their poses and apply each player's own colors.
    idle, jump = adapt(4, i), adapt(1, i)
    for pose in ['idle', 'walk', 'jump', 'attack', 'hurt', 'climb', 'kick']:
        cell = Image.new('RGBA', (20, 18))
        cell.alpha_composite(jump if pose == 'jump' else idle, (2 if pose == 'jump' else 4, 2))
        d = ImageDraw.Draw(cell)
        if pose in ['walk', 'climb']:
            foot = cell.crop((4, 15, 9, 18))
            d.rectangle((4, 15, 8, 17), fill=(0, 0, 0, 0))
            cell.alpha_composite(foot, (2, 13 if pose == 'climb' else 14))
        if pose == 'climb':
            d.rectangle((3, 4, 5, 12), fill=CAP[i])
            d.rectangle((2, 2, 5, 5), fill=WHITE)
        if pose == 'attack':
            d.rectangle((13, 10, 17, 12), fill=CAP[i])
            d.rectangle((16, 9, 19, 12), fill=WHITE)
        if pose == 'kick':
            d.rectangle((11, 15, 16, 17), fill=(0, 0, 0, 0))
            d.rectangle((12, 13, 17, 15), fill=DENIM[i])
            d.rectangle((17, 11, 19, 15), fill=BOOT)
        if pose == 'hurt':
            cell = cell.rotate(18, resample=Image.Resampling.NEAREST)
        emit(pose + str(i), outline(cell))
    return idle, jump


def tall_poses(i):
    normal = adapt(2 + i * 3, i)
    head = normal.crop((0, 0, 16, 12))
    emit('head' + str(i), outline(head))
    for name, source in [('super', normal), ('fire', adapt(3, i, True))]:
        emit(name + str(i), outline(source))
        for pose in ['Stride', 'Leap', 'Reach']:
            body = source.copy()
            draw = ImageDraw.Draw(body)
            if pose == 'Reach':
                draw.rectangle((12, 17, 15, 20), fill=WHITE)
            else:
                boot = body.crop((0, 25, 7, 32))
                draw.rectangle((0, 25, 6, 31), fill=(0, 0, 0, 0))
                body.alpha_composite(boot, (-1, 22 if pose == 'Stride' else 20))
                if pose == 'Leap':
                    draw.rectangle((0, 5, 2, 17), fill=CAP[i])
                    draw.rectangle((0, 2, 3, 5), fill=WHITE)
            emit(name + pose + str(i), outline(body))
    low = Image.new('RGBA', (26, 13))
    low.alpha_composite(normal.crop((8, 17, 16, 32)).transpose(Image.Transpose.ROTATE_270), (0, 5))
    low.alpha_composite(head, (10, 0))
    ImageDraw.Draw(low).rectangle((17, 10, 21, 12), fill=WHITE)
    emit('prone' + str(i), outline(low))


def build_brothers():
    heroes = Image.new('RGBA', (216, 182))
    for i in [1, 0]:
        idle, jump = small_poses(i)
        tall_poses(i)
        emit('icon' + str(i), outline(idle))
        emit('pilot' + str(i), outline(jump.resize((22, 22), Image.Resampling.NEAREST)))
        size = 112 if i else 128
        emblem = outline(outline(outline(jump.resize((size, size), Image.Resampling.NEAREST), 3), 3, WHITE), 2, EDGE)
        at(heroes, emblem, 151 if i else 74, 65 if i else 108)
    emit('hero', heroes)


if __name__ == '__main__':
    build_brothers()
