# 关卡配乐与循环清单

从本机 `music/` 的 16 个游戏文件夹中选取曲目，保留原件。下表文件名对应本目录的剪辑。所有时间均按秒计，精确的循环起止位置见 [loops.json](loops.json)。仅开场播放的短曲已剪入同一个文件，循环时会跳过。

| 关卡 | 关卡配乐 | 开场提示或首领曲 |
| --- | --- | --- |
| 01 风车群岛 | 兵蜂 · 02 | 首领用 03 |
| 02 海岸飞车 | Rad Racer · BGM 1 | |
| 03 星城弹球 | 打砖块 · Ending | 开场用 Round Start |
| 04 砖块平原 | 超级马力欧兄弟 · Ground Theme | |
| 05 街头铁拳 | 双截龙 · Mission 1 | |
| 06 夜港双侠 | 忍者神龟 2 · Scene 2-1 | 首领用 Boss |
| 07 海港突袭 | 魂斗罗 · Jungle Battle | 首领用 Maze Fortress 2 |
| 08 坦克防线 | 魂斗罗 · Flame Fortress | 开场用坦克大战 · Stage Start |
| 09 巅峰对决 | 街头霸王 2 · Ryu Stage | |
| 10 木桶工厂 | 大金刚 · 25M (Round 1) BGM | |
| 11 气球救援 | 气球大战 · Balloon Trip | |
| 12 红钥匙走廊 | 魂斗罗 · Maze Fortress 1 | 曲库中缺少德军总部 3D |
| 13 爆破迷阵 | 炸弹人 · Main BGM | |
| 14 生物峡谷 | 沙罗曼蛇 · Power of Anger | 首领用 Poison of Snake |
| 15 湖畔飞靶 | 气球大战 · Balloon Trip | 开场用打鸭子 · Game A - B Start |
| 16 决胜点球 | 热血足球 · Go Go Nekketsu Striker | |
| 17 混合决战 | 洛克人 2 · Dr. Wily Stage 1~2 | 最后两战用 Boss Battle |
| 奖励房 | 超级马力欧兄弟 · Underground Theme | 隐藏奖励房结束后接回原关卡进度 |

经典三关分别使用 01、07、17 及其首领曲。独立首领连战沿用 17 的安排。上述文件由 [tools/music.py](../../tools/music.py) 本地处理，使用 FFmpeg 去直流偏移、按响度和峰值调整增益，循环前做 45 毫秒交叉淡化，导出 32 kHz 单声道 48 kbps MP3。选曲和接点依据文件名、时长及重复波形确定，未人工试听。

标准版只需 [tools/build.py](../../tools/build.py) 即可将现有剪辑打包。轻量版由 [tools/build_lite.py](../../tools/build_lite.py) 打包。需要修改剪辑时，在原始曲库所在的工程里调整 `CUTS`，前两位是素材文件夹编号，后两位是曲号。


本目录由 `tools/music_lite.py` 从原始 `music/` 曲库生成，用于轻量 PWA 发布包。标准版仍使用 `assets/music/`。
