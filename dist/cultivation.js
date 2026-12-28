// Fan-made interpretation: names/lore are reference, mechanics/numbers are game balance.
const ELEMENTS=['金','木','水','火','土'];
const ROOTS=[
{id:'five',name:'五属性伪灵根',n:5,weight:22,speed:.65,detail:'五行混杂，灵气转化缓慢，极难筑基。'},
{id:'four',name:'四属性伪灵根',n:4,weight:38,speed:.79,detail:'如韩立早期资质，需靠机缘与丹药弥补。'},
{id:'three',name:'三属性真灵根',n:3,weight:22,speed:1.02,detail:'具三系灵根，资质胜于伪灵根。'},
{id:'two',name:'双属性真灵根',n:2,weight:12,speed:1.27,detail:'双系真灵根，聚灵更迅速。'},
{id:'heaven',name:'天灵根',n:1,weight:4,speed:1.75,detail:'单一五行，修行极快；结丹前无寻常瓶颈。'},
{id:'variant',name:'变异灵根',n:1,weight:2,speed:1.75,detail:'冰、雷、风异变属性，修行速度不逊天灵根，但仍有瓶颈。'}
];
const HEROES=[
{id:'han',name:'韩立',role:'剑修 · 掌天瓶',desc:'青竹蜂云剑、谨慎求道',color:'#78bfa0',robe:'#285f51',hair:'top',sex:'m',orn:'竹',skill1:'风雷翅',s1:'结丹解锁风雷翅；瞬移、羽翼显形并短暂无敌',guard:'dash',skill2:'青竹蜂云剑',s2:'真实3D飞剑追击目标，触敌后造成伤害；逐境升级，元婴解锁剑阵',attack:'swords',hp:110},
{id:'nan',name:'南宫婉',role:'火修 · 朱雀环',desc:'素女轮回功、朱雀法宝',color:'#f7b58b',robe:'#a34749',hair:'crown',sex:'f',orn:'火',skill1:'轮回护体',s1:'恢复生命并抵挡雷劫',guard:'heal',skill2:'朱雀环',s2:'火环灼烧并击退敌群',attack:'fire',hp:112},
{id:'li',name:'李化元',role:'结丹长老 · 黄枫谷',desc:'绿波洞师长；游戏中演绎刀法',color:'#f3cb83',robe:'#514945',hair:'elder',sex:'m',orn:'刀',skill1:'真元护身',s1:'厚重护罩，短暂无敌',guard:'shield',skill2:'碧光刀',s2:'前方扇形刀光，伤害高',attack:'cone',hp:126},
{id:'hong',name:'红拂',role:'结丹女修 · 赤霞',desc:'黄枫谷长老；游戏中演绎剑势',color:'#f79791',robe:'#983d4a',hair:'crown',sex:'f',orn:'霞',skill1:'赤霞遁',s1:'快速瞬移，沿途留下剑光',guard:'blink',skill2:'赤霞剑雨',s2:'多个落点剑雨斩妖',attack:'rain',hp:105},
{id:'zi',name:'紫灵',role:'妙音 · 幻术',desc:'妙音门汪凝、轻纱',color:'#d6a7ef',robe:'#6c487c',hair:'veil',sex:'f',orn:'音',skill1:'轻纱隐匿',s1:'令周围妖灵短暂失去目标',guard:'stealth',skill2:'妙音震魂',s2:'全场妖灵减速并受伤',attack:'sound',hp:105},
{id:'yuan',name:'元瑶',role:'鬼修 · 阴气',desc:'鬼雾护身、阴阳轮回',color:'#98a8f0',robe:'#37446e',hair:'long',sex:'f',orn:'魂',skill1:'还魂',s1:'大幅回血，短暂免伤',guard:'restore',skill2:'阴雾噬魂',s2:'持续毒雾，吸取敌方生命',attack:'drain',hp:101},
{id:'yin',name:'银月',role:'银月狼族 · 器灵',desc:'曾寄身四瞳灵狐，擅幻术、隐匿与神识',color:'#e7e6f3',robe:'#c3c5ce',hair:'fox',sex:'f',orn:'月',skill1:'狐影遁',s1:'闪至前方并迷惑妖灵',guard:'fox',skill2:'银月幻境',s2:'冻结近敌，持续伤害',attack:'freeze',hp:103},
{id:'xin',name:'辛如音',role:'阵修 · 五行阵',desc:'擅长布阵，颠倒五行阵',color:'#96d9e4',robe:'#527d8c',hair:'long',sex:'f',orn:'阵',skill1:'阵眼守护',s1:'布置保护阵，减少伤害',guard:'ward',skill2:'颠倒五行阵',s2:'持续阵法伤害，减速妖灵',attack:'array',hp:102},
{id:'hanY',name:'菡云芝',role:'灵兽修士',desc:'灵兽山女修，驭兽作战',color:'#b3e99d',robe:'#547e49',hair:'braid',sex:'f',orn:'兽',skill1:'灵兽护主',s1:'召唤灵兽挡敌并回血',guard:'petguard',skill2:'灵兽突袭',s2:'灵兽追击最多五只妖灵',attack:'pets',hp:118},
{id:'lei',name:'雷万鹤',role:'雷修 · 雷法',desc:'黄枫谷长老，雷电法术',color:'#c2c3ff',robe:'#53566f',hair:'white',sex:'m',orn:'雷',skill1:'雷遁',s1:'电光疾驰，短暂无敌',guard:'thunder',skill2:'连环雷霆',s2:'连锁雷击多个目标',attack:'chain',hp:119},
{id:'man',name:'蛮胡子',role:'体修 · 托天魔功',desc:'强横体魄，金鳞防御',color:'#f1cf76',robe:'#80613c',hair:'beard',sex:'m',orn:'力',skill1:'托天金身',s1:'强防御和高生命恢复',guard:'body',skill2:'撼地拳',s2:'近身震荡，重击并击退',attack:'quake',hp:146},
{id:'wang',name:'王蝉',role:'魔修 · 鬼灵门',desc:'血灵大法，血色法术',color:'#e7879c',robe:'#622e45',hair:'mask',sex:'m',orn:'血',skill1:'血影遁',s1:'消耗少量生命换取高速遁行',guard:'blood',skill2:'血灵吞噬',s2:'消耗生命进行强力群攻并吸血',attack:'blood',hp:107},
{id:'song',name:'宋玉',role:'落云宗 · 清岚灵修',desc:'落云宗女修，曾与柳玉、慕沛灵寻找幻灵草；本作原创神通',color:'#ade5e9',robe:'#9cbac7',hair:'flower',sex:'f',orn:'岚',skill1:'清岚护体',s1:'同人神通：恢复部分气血、短时护盾，并震退近身妖兽',guard:'songward',skill2:'流云飞刃',s2:'同人神通：唤出蓝白灵刃冲击前方目标，形成减速灵域',attack:'songblade',hp:108}
];
const SECTS=[
{id:'huang',name:'黄枫谷',element:['木','金'],effect:'聚灵 +12% · 飞剑更快',speed:1.12,rate:.9,tech:'qing'},
{id:'yue',name:'掩月宗',element:['火','水'],effect:'伤害抗性 +14%',resist:.86,tech:'su'},
{id:'shou',name:'灵兽山',element:['木','土'],effect:'生命 +14 · 灵珠吸引范围 +14%',hp:14,magnet:1.14,tech:'chang'},
{id:'qingxu',name:'清虚门',element:['水','风'],effect:'移动 +10% · 聚灵 +5%',speed:1.05,move:1.1,tech:'dayan'},
{id:'dao',name:'化刀坞',element:['金','火'],effect:'神通伤害 +25%',damage:1.25,tech:'tuo'},
{id:'tian',name:'天阙堡',element:['土','金'],effect:'生命 +20 · 伤害抗性 +8%',hp:20,resist:.92,tech:'tuo'},
{id:'jian',name:'巨剑门',element:['金'],effect:'飞剑攻击范围 +26%',range:1.26,tech:'qing'},
{id:'luo',name:'落云宗',element:['木','水'],effect:'吸灵 +10% · 突破恢复更多生命',speed:1.10,heal:16,tech:'chang'},
{id:'gui',name:'鬼灵门',element:['水','火'],effect:'击杀妖灵时恢复生命',leech:2,tech:'xue'},
{id:'miao',name:'妙音门',element:['水','风'],effect:'神通冷却 -15%',cool:.85,tech:'dayan'},
{id:'xing',name:'星宫',element:['冰','雷','风'],effect:'抗性增强 · 移动 +6%',resist:.88,move:1.06,tech:'yin'},
{id:'san',name:'散修',element:[],effect:'无门派束缚，聚灵 +6%',speed:1.06,tech:'chang'}
];
const METHODS=[
{id:'chang',name:'长春功',kind:'木系基础 · 炼气起',req:0,attrs:['木'],speed:1.12,magnet:1.16,healOrb:.8,desc:'早期固本培元，木灵根相合。'},
{id:'qing',name:'青元剑诀',kind:'木系剑修 · 筑基起',req:1,attrs:['木'],rate:.73,range:1.22,desc:'剑芒、护体剑盾与剑阵方向。'},
{id:'dayan',name:'大衍诀',kind:'神识秘法 · 筑基起',req:1,attrs:[],rate:.85,magnet:1.42,desc:'强化神识与控御，扩大灵珠感知。'},
{id:'su',name:'素女轮回功',kind:'轮回法门 · 炼气起',req:0,attrs:[],hp:12,healOrb:1.5,desc:'轮回与恢复方向；游戏适配不限角色。'},
{id:'tuo',name:'托天魔功',kind:'体修法门 · 结丹起',req:2,attrs:[],hp:38,resist:.83,desc:'金鳞护体，强化体魄与防御。'},
{id:'yin',name:'玄阴经',kind:'阴属性法门 · 筑基起',req:1,attrs:[],cool:.88,damage:1.20,desc:'阴属性法术、冷却与神通伤害提升。'},
{id:'xue',name:'血灵大法',kind:'魔道法门 · 炼气起',req:0,attrs:[],damage:1.24,leech:2,desc:'血灵攻伐，击败妖灵恢复生命。'},
{id:'yinYang',name:'阴阳轮回诀',kind:'鬼道法门 · 元婴起',req:3,attrs:[],resist:.82,healOrb:1.8,desc:'阴阳轮回，恢复与护体方向。'},
{id:'san',name:'三转重元功',kind:'青元辅助功法 · 筑基起',req:1,attrs:['木'],speed:.86,damage:1.40,resist:.86,desc:'修炼重元，积累偏慢，通关攻防加强。'},
{id:'liu',name:'六极真魔功',kind:'高阶魔功 · 元婴起',req:3,attrs:[],damage:1.35,cool:.82,desc:'高阶魔道功法，增强神通。'},
{id:'wuxing',name:'五行基础功法',kind:'基础灵法 · 炼气起',req:0,attrs:[],speed:1.05,desc:'各系灵根皆能修行的基础法门。'}
];
const getBy=(arr,id)=>arr.find(x=>x.id===id)||arr[0];
function rollRoot(random=Math.random){let x=random()*100,row=ROOTS[0];for(const r of ROOTS){x-=r.weight;if(x<0){row=r;break}}let attrs=[];if(row.id==='variant')attrs=[['冰','雷','风'][Math.min(2,Math.floor(random()*3))]];else{let tmp=[...ELEMENTS];for(let i=0;i<row.n;i++){attrs.push(tmp.splice(Math.min(tmp.length-1,Math.floor(random()*tmp.length)),1)[0])}}return {id:row.id,attrs};}
const attrColors={金:'#eccc87',木:'#8fe4b3',水:'#94d9ff',火:'#fc9a84',土:'#dab581',冰:'#b3f0ff',雷:'#c9b6ff',风:'#c4e5dc'};
function rootText(root){return root?getBy(ROOTS,root.id).name+' · '+root.attrs.join(' '):'未测灵根'}
function profileValid(p){return !!(p?.root&&ROOTS.some(r=>r.id===p.root.id)&&Array.isArray(p.root.attrs)&&p.root.attrs.length>0&&HEROES.some(h=>h.id===p.hero)&&SECTS.some(s=>s.id===p.sect)&&METHODS.some(m=>m.id===p.method))}
function calcBuild(p,realm=0){let h=getBy(HEROES,p.hero),s=getBy(SECTS,p.sect),m=getBy(METHODS,p.method),r=getBy(ROOTS,p.root.id),match=m.attrs.some(a=>p.root.attrs.includes(a)),aligned=s.element.some(a=>p.root.attrs.includes(a));return {hero:h,sect:s,method:m,root:r,match,aligned,hp:h.hp+(s.hp||0)+(m.hp||0),speed:(s.move||1)*(h.guard==='dash'?1.04:1),rate:(s.rate||1)*(m.rate||1),range:(s.range||1)*(m.range||1),magnet:(s.magnet||1)*(m.magnet||1),cult:r.speed*(s.speed||1)*(m.speed||1)*(match?1.14:1)*(aligned?1.04:1),resist:(s.resist||1)*(m.resist||1),cool:(s.cool||1)*(m.cool||1),damage:(s.damage||1)*(m.damage||1)*(p.root.id==='variant'&&aligned?1.18:1),healOrb:(m.healOrb||0),leech:(s.leech||0)+(m.leech||0),heal:s.heal||0};}
export {ROOTS,HEROES,SECTS,METHODS,ELEMENTS,attrColors,getBy,rollRoot,rootText,profileValid,calcBuild};
