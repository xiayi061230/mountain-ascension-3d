# 一念登仙：山海问道 3D
独立、非官方同人向的 Web 3D 修仙冒险。
## 运行
dist/ 为完整静态发布目录，使用 Three.js 0.170.0（MIT，见 dist/vendor/THREE-LICENSE）；WebGL 2 默认，设备不支持时使用自编 Canvas 软件三维渲染器（透视投影、逐像素深度缓冲、纹理采样）。无需外部 CDN，音乐与概念立绘随包保存。电脑 WASD/J/Q/E/Space/F/R、拖动视角；手机摇杆/点击地面和屏幕按钮。所有进度为本机浏览器存档。非官方同人概念立绘及独立创作配乐。
## 内容
152×152 可探索区域，外部 334m 山地建模；八境真实空间场景、试炼、领悟功法、近战/远程神通、妖灵、守界妖王、落雷，探索资源、背包、炼丹、传送、御剑。12 个修士角色，独立双技能，12 种宗门路线，11 种功法。
## 验证
浏览器设备禁止 WebGL，加速模式未能在此云浏览器实测；兼容软件3D模式真实启动，完成开局选择、自由移动、御剑、首关灵珠/战斗/技能/妖王并解锁筑基、验证存档、手机竖屏摇杆与大屏布局。node verify.mjs 使用同一游戏核心逻辑模拟 8 境与 12 双技能，结果 verification.json。不是商业级大型开放世界成品，属于可玩的独立首发版本。

## V2 战斗和凡人维基参考
- Boss HUD 改为顶部居中，独立生命百分比；实际 820×369 横屏结丹试炼中，首领框顶边 7px，宽 328px、高 45px，不遮挡角色和场地。
- 12 名修士头像及 8 种妖兽图鉴链接至凡人维基公开 AI 同人图（均非官方动画素材）；个人测试使用、原图归属见 https://fanrenwiki.com/copyright/ 。角色头像加载失败回退本地同人概念图；各图鉴附原始来源链接。对外发行前需要确认使用许可。
- 八境首领为参考物种的原创三维模型；同人平行幻境并非原作时间线。保留存档、关卡机制、原始音乐。
- 兼容软件3D画质有限，原生 WebGL2 加速设备可呈现完整细节；云端只验证软件渲染。

## V3 三维重制（2026-12-28）
- 以凡人维基人界舆图的相对地理方位建立约840×840游戏米地形，14×14=196网格地形块；天南、极西、草原、大晋、冰海、乱星海、外星海、五龙海、天沙大陆等区域；实际可移动与御剑跨海。
- 自制12名可操控修士（每人约6.3万至8.9万三角面）、8种高级妖兽及区域小怪，服饰／发丝／兵器／城镇亭台均为独立三维几何，人物与妖兽图鉴由实际模型渲染，支持旋转查看。无复制官方动画模型、无网页立绘作为战斗实体。
- 自制金边翠竹飞剑，实例化飞剑批次，普通剑击延迟命中、剑影分光追踪飞行、风雷翅、辟邪神雷、36/72柄大庚剑阵持续伤害与控场、真元与锁定；元婴通过庚精祭炼分阶段解锁。练习场可直接试用72剑、不影响正式存档。
- 战斗改为清剿+聚灵、Boss阶段式术式；各角色原有专属技保留并增强三维表现。灵根/宗门/功法及既有存档进度保留，旧地图坐标迁移至对应问道台。
- 参考：https://fanrenwiki.com/geography/ 、https://fanrenwiki.com/artifacts/qing-zhu-feng-yun-jian/ 、https://fanrenwiki.com/entities/da-geng-jian-zhen/ 、https://fanrenwiki.com/article/han-li-yuan-ying-chu-qi/
- 840×840为原创缩尺游戏地图，不是原著官方精确测绘。后期境界与BOSS为同人幻境；72剑演练为独立体验。视觉资产是风格化原创模型，非官方动画级写实模型。云端浏览器仅支持CPU软件3D，已实测横屏820×369按键、阵法持续扣血、神雷+飞剑击败首领；GPU结构通过Node实例几何校验，但未在实体手机或WebGL硬件渲染上验证。

## V4 — mobile combat interface and physically based materials
- HUD: dedicated top-center boss bar, compact top-left profile and task, top-right circular minimap/settings; left thumb joystick, right thumb radial attack/skill cluster, actual keyboard shortcuts and live cooldowns. The controls have independent geometry/icons and touch targets.
- Encyclopedia and character selection display Fanren Wiki's explicitly labeled AI fan-art portraits by source URL, with local game-model fallback if the remote source cannot be reached. Click any character/beast to inspect the actual original 3D geometry. Fan work, not an official authorized game; original public source links are present in the encyclopedia.
- All twelve character meshes refined with anatomical head profiles, hairline and strand meshes, embroidery, layered sleeves and armor, leather/metal, skin and hair PBR maps; reference-inspired wardrobe palettes. PBR materials include different roughness/normal maps and metallic, sheen or clearcoat response as appropriate, plus procedural environment light on WebGL. No image planes masquerade as playable characters. This remains independently made stylized geometry, not official anime production assets or a promise of identical resemblance.
- Fenglei wings: silver-white layered curved solid feathers and gold shafts/ribs, animated articulation and lightning lines; 6 merged mesh batches with 84,672 triangles plus 10 animated arcs. In combat, unfold behind Han during Q skill. Inspect them separately in the encyclopedia.
- Original Web Audio SFX: separate sword, volley, dash, feather gust, thunder, array and character ability effects. Independent sound effect and score toggles. Existing original score retained.
- Tested browser at 820x369 in compatibility software3D mode (WebGL disabled by cloud browser): actual Wiki character artwork loaded for 12/12; real character and wing viewer; active wing geometry, radial controls, 72-blade formation, victory. Hardware WebGL and physical audio output on owner's device not verified. Game save remains the existing revision 3 storage key.

### V13 人物与法宝三维重制
- 12 位修士采用 CC0 MakeHuman 人体面部拓扑和独立变形参数：真实面部、独立眼球/曲面虹膜、眉睫、贴合发片和手部网格；在原有可动服装、腿和武器关节上整合。皮肤 UV, 法线和粗糙度贴图以及丝绸、皮革、金属的物理材质。原动画官方模型没有可核实的公开授权，不称为官方原模。
- 自制 Blender 灵草、灵矿、回元丹、庚精、五种妖丹、掌天瓶等实物网格已接入背包和图鉴，可 360° 旋转，采集点使用对应的真实轻量网格。韩立腰间挂掌天瓶。青竹蜂云剑保持 72 柄实例化，精修剑脊、刃缘、护手、缠柄；风雷翅新增翼骨关节和金丝羽脉，剑阵增加铭文与金丝。
- 旧存档与键位保持不变。测试：verify-models.mjs、verify-controls.mjs、verify-progression.mjs、verify-wing.mjs、verify-world-skills.mjs、verify-sea.mjs。云浏览器兼容软件 3D 实测人物特写、掌天瓶、宝剑、背包转动查看和技能/飞行；未在实体手机性能测试，也未达到动画原版美术。
- 来源及授权说明：dist/art/characters/SOURCES.txt、dist/art/items/SOURCES.txt。

### V14 动画风雷翅、加载入口、任务侧栏、宋玉
- 参考动画截图及官方元婴风雷翅周边展示：青蓝与深蓝长翎、铜金相间的叠层覆羽、雕刻鹏首、金色/蓝色雷光。高精模型 166,016 三角面，流畅模式 115,544，保留全部羽片只减少细分；飞行和风雷遁数值不改。此为独立重做，不是动漫原始模型。参考 URL 见 dist/art/wing-references.txt。
- 原创山海国风背景，真实分阶段引擎初始化、地形、角色、采集/键位加载进度；主入口全屏重设计，响应式适配。
- HUD 任务可折叠至左侧，点击展开，保存偏好且不影响追踪和试炼。修正树冠遮挡时的摄像机避让。
- 宋玉成为第13位可选修士，面部独立 CC0 真人基础形变、浅青裙裳、纱袖、流苏、白花、玉扇。人物参考 https://fanrenwiki.com/characters/song-yu/（AI 同人立绘）；清岚护体、流云飞刃为独立游戏神通非原著法术名称。可通过道途更换修士并保留原修为。

### V15 燃血 · 风雷遁 / 风雷盾
- 韩立元婴期解锁，键盘 G（自定义可改）或手机新增燃血遁按钮（可随布局拖动，横竖屏独立保存）。
- 同人游戏演绎参考动画第195集血影遁：https://rmji.wiki/zh/recaps/195/ 。启动扣除生命上限4%，持续每秒3%，正式存档下降至12%保护阈值自动停；试剑保留原训练45HP保护。再次点击手动关闭，普通风雷翅飞行继续。暂停不消耗；切换御剑、降落、换图、试炼结束和退出清除燃血状态。
- 基础飞遁速度105m/s（原普通风雷翅52m/s）；试炼中不升空，移动速度1.7倍，风雷盾独立减伤45%，血色翅羽、雷光和护体环。原瞬遁、御剑、飞剑、阵法保持。
- 验收：verify-blood-escape.mjs、verify-controls.mjs、verify-wing.mjs、verify-progression.mjs、verify-world-skills.mjs、verify-sea.mjs；实际 cloud software 3D 浏览器模拟横竖屏与PC。V15首屏本地预览测量见 verification-v15-browser.json（不等同实体手机网络表现）。

## V16 — Han Li Blender GLB
- High-detail standalone Blender sculpt refined with real fitted anatomy, independent curved iris and sclera, swept volumetric hair, woven PBR cloth and metal ornaments.
- Real 26-bone skeletal skinning, named idle/run/cast/flight clips; optimized GLB is loaded once and cloned with independent animation mixers. The other 12 heroes retain their existing fitted meshes.
- Hardware WebGL uses native skinned rendering; CPU fallback now transforms skinned positions, maintaining actual pose. Existing saves, battle, wing and input behavior unchanged. The Blender asset is independent fan modeling, not an official animation model.

## V17 — animation-reference correction
Real animation stills used as front/three-quarter visual guides instead of the prior fan image. Re-sculpted facial proportions, hair groom, shoulder armor/collar, and belt ornamentation in Blender. Preserved 26-bone skeleton and all four keyframed animations. The result is a closer independent fan interpretation, not the original production geometry or an exact one-to-one scan.

## V18 — articulated character movement
Han Li now has eight Blender animations, with rest-basis shoulder rotation, independent elbow and wrist motion, torso/hips counter-rotation, bent knees, robe and hair follow-through. The original V17 mobile mesh and material buffers are preserved; new animation tracks are merged from the Blender rig-only export. All other roster actors gain actual elbow and knee joints and blended sleeve deformation, with independent cast, guard, attack, flight and dash poses. The gameplay state machine triggers each action on successful skill use, permits rapid repeated attacks, and smoothly returns to locomotion. Character inspection has live idle/run/cast/flight controls. See `verification-v18-motion.json`; the test drives the actual GLTFLoader / AnimationMixer skeleton and verifies both hand trajectories, elbow angular range and all remaining actors' elbow movement.

## V19 — screenshot-guided Han Li rebuild and flight/grip correction
Rebuilt the fitted character from the owner's single provided frontal reference. Hair groom, eyebrows, facial proportions and skin UV calibration, continuous V-neck crossed lapels, gold relief shoulder plates, belt clasp and red tassels are genuine mesh components. The original source armature and eight motions are retained, with close parallel legs during wing flight plus lower-body animation preservation during mid-air casts. Right-palm grip socket is oriented toward the thumb and places the actual sword handle centre in the palm, not the blade or pommel. Han Li uses the flying sword remotely outside direct attack/run; other held props are aligned to the right palm. Corrected the software renderer's glTF UV flip convention. Not an official or exact animation character reproduction.

## V20 — refined world and free mobile camera
Eight distinct thematic area detail layers and six maritime groups, higher landscape tile density, stone paving, regional vegetation, ruins, crystals, harbor props, coastal foam and water/ground material improvements. Decorations retain the original authoritative terrain height, world coordinates, portals, resources, and save compatibility. On phones, drag empty right-half screen to rotate 360° horizontally and change pitch, or pinch with two right-side fingers to zoom. Left joystick and ability buttons remain independent. Desktop retains mouse dragging/click-to-move/scrollwheel. Camera follows smoothly, collision-checks terrain/buildings, and temporarily hides only vision-blocking tree instances. Sensitivity and reset in Settings. Unit and actual browser QA in `verification-v20-*.json`.

## V21 — metre-scale expanded world and physical teleport arrays
Macro geographic distances are 100× previous release: 84,000m × 84,000m atlas; ±41,000m playable bounds. Character/skill scale, settlement buildings, arenas and local paths remain meter-sized. Streaming terrain retains no more than 97 active tiles and bounded cache, with nearby detail preserved. Existing revision-4 saves migrate old coordinate positions without resetting realms, inventory, skills or cultivation. Twelve physical array nodes (8 realms + 4 outer-sea sectors) share exact walkable geometry, map markers and travel logic. Long-distance quick travel is allowed only standing within 4.8m of an unlocked array on the ground; selecting a distant destination outside the array sets a navigation marker to the nearest array and remembers the desired destination. Actual interactions, quest routing and trial entrance enforce physical approach, not arbitrary map teleport. Death recovery and sandbox training are explicit internal exceptions; manual flight remains available at normal movement speed. Real map distance scale in kilometres and locally sampled minimap. Deterministic sea population cells stream as players explore. Original fiction has no authoritative complete numeric map, so this is a game-scale interpretation, not an official 1:1 replica.

## V22 天沙大陆（2026-12-28）
- 保留 84×84 公里原创比例大地图及正常米级角色与建筑。天沙大陆新增流沙古城、月泉绿洲、赤砂遗迹、风蚀峡谷四处原创探索据点。
- 16 座实际可走入的传送阵（天沙大陆新增 4 座），结丹后开放天沙；只有落地进入阵址才可远距离传送。阵外选择目的地只导航，不瞬移。
- 新增风蚀砂岩、沙丘、绿洲、城门、市集、矿藏和沙妖，区域按玩家位置动态刷新；背包、修为和角色保持不变。
- 测试：node verify-desert.mjs、node verify-travel-network.mjs、node verify-world-stream.mjs；820×369 模拟横屏实际操作古城到绿洲/峡谷。尚未在实体 Android GPU 上测性能。
- 本项目为非官方同人个人学习/测试作品，世界坐标和天沙据点是独立创作，不是官方测绘或官方动画资产。外部画像、角色及商标权利归各权利人，未经许可勿公开或商业发行。
- 本地启动：在项目根目录执行 `python -m http.server 8000 --directory dist`，浏览器打开 http://localhost:8000 。无需安装 npm 依赖。

## V26 — Hunyuan Han Li gameplay model
- Replaced the old Han Li mesh with the owner's Hunyuan 3D generated high-poly model's optimized derivative (not an official anime production asset). Source preserved on the owner's Windows machine. The in-game model uses 85,000 triangles, 26 bones, a 2048×2048 color map and 1024×1024 roughness/metalness and normal maps, approximately 8.76 MB GLB. Original high-poly mesh and 4K textures remain intact outside the game.
- Compatible named Idle, Run, Attack, Cast, Array, Guard, Dash and Flight actions. Refined boot skin weights, independently moving elbows, a conservative run stride, parallel flight legs and the right-palm grip position fitted to the new mesh. Existing spells, flight, physical teleport network, save schema and the other twelve heroes are unchanged. This is automated game skinning and still needs human cloth/finger polish for cinematic-grade animation.
- Structural and real Three.js animation-mixer checks: verification-v26-glb.json, verification-v26-motion.json, verification-v26-flight-grip.json. Local browser compatibility mode opened the new Han Li inspection, continued the test save in Tiansha mainland, activated Wind-Thunder Wings, and cast the bamboo flying swords midair. Hardware WebGL/mobile device testing not available in the cloud browser.

## V27 — 野外猎妖修炼、自然动作
- 八大区域附近与大陆野外接入流式野怪，外星海及天沙大陆保留原物种和传送机制。野怪类型按地区分级，避开试炼台与传送阵，距离外卸载，击杀后延迟刷新。
- 真实野外击杀获得修为、妖丹与灵矿，灵根/功法修炼倍率有效，低等级妖兽收益递减；全部 48 个大小阶段都可由野外猎妖推进，不强制完成试炼。突破不改变地图位置、不重置背包、不冒充已完成试炼，原试炼路线保留。陆地野外战败回到已解锁的最近陆上传送阵；修为/掉落保留。
- 韩立仍使用 V26 的原始 8.76MB 混元衍生模型。重建由腿部 IK、落脚/抬脚、髋部重心、肩肘反摆、胸腰与头/袍/发随动共同驱动的步态，技能和飞行切换增加姿态连续过渡。握剑中心及飞行并腿校准保留。
- `node verify-wild-progression.mjs` 验证全部48阶段、八个区域真实刷怪、飞剑击杀、大小境界突破、背包、存档、传送及战败保留。 `node verify-hanli-natural.mjs` 验证真实骨骼动作连续性，关键姿态经 Blender 实际渲染。
- 本地兼容3D浏览器从天沙大陆经实体传送阵进入黄枫谷，实战击杀野狼，修为从23%上升至27%，提示修为+3及妖丹×1。未实测实体手机GPU，模型的衣物和手指仍为游戏级自动权重。
