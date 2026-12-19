const labels={
  'Stars':'星空','Small clusters leave the palace ridge clear':'稀疏星群绕开宫殿屋脊','Star density':'星星密度','Cloud veil':'云丝强度',
  'Low mist':'贴地薄雾','Pond and garden mist':'池畔与花园薄雾','Thin ribbons stay low and leave the porch clear':'薄雾贴近水面与地面，不遮门廊','Low mist density':'薄雾浓度',
  'Auto':'自动','Atmosphere · J':'氛围 · J','atmosphere':'氛围',
  'Restore the house spell':'恢复默认氛围',
  'The living garden':'花园生灵',
  'Visitors after midnight':'午夜来客','Wandering ghosts':'漂游幽灵','Little wisps, following forgotten paths':'淡淡的小身影，沿遗忘的小径游走','Ghost count':'幽灵数量',
  'Porch & wall lanterns':'门廊与墙面壁灯','Warm light along the painted wood':'暖光轻扫彩绘木墙','Wall lantern brightness':'壁灯亮度','Eight small wonders. Wake them one by one.':'八种小小奇迹，等待依次苏醒。','Scarlet lantern tree':'赤叶灯树','Crimson leaves unfold by the bridge':'桥头红叶舒展，点点暖光苏醒',
  'Lighting':'光源','Water':'水景','Camera':'镜头','The night sky':'夜幕与月光','A cool wash across the rooftops':'清冷月色，掠过歪斜的屋顶','Little pools of light':'夜里的小小灯火','Drifting spores':'缓缓漂游的孢子','Each plant follows a different breeze':'各自游走、扩散、回旋或飘落','Spore brightness':'孢子亮度','Spore density':'孢子数量','Two small fountains, one wishing pool.':'两座小喷泉，一池夜色。','Water rises, falls and ripples. Press Space to hold the moment.':'水流升起、落下，泛起涟漪。按空格留住这一刻。','How the story moves':'让故事流动',
  'Seven small wonders. Wake them one by one.':'七种小小奇迹，等待依次苏醒。','Silver fiddleheads':'银光卷蕨','Fine veins uncurl into green light':'细密叶脉舒展，泛起银绿光芒','Spiral lantern vines':'螺旋灯藤','Little pods along a winding stem':'曲折藤蔓间，一串小光苞','Light in the dark':'夜色中的光源','Moonlight':'月光','Moonlight strength':'月光强度','Warm windows':'温暖窗光','Pumpkin candles':'南瓜烛光','Floating spores':'漂浮孢子','Night haze':'夜间雾气','Haze softens the distance. Light comes from the moon and the garden.':'雾气柔化远景，照明来自月光与花园。',
  'Five small wonders. Wake them one by one.':'五种小小奇迹，等待依次苏醒。','Heartbeat flowers':'心跳花','Quiet pink hearts on crooked branches':'曲枝垂下静静的粉心',
  'Beyond the':'穿过那扇','little door':'小小的门','Atmosphere':'氛围','Somewhere after midnight':'午夜之后，某处','The other':'另一个','garden':'花园','Everything is a little too lovely.':'这里的一切，美好得有些奇异。','Step inside':'走进花园','A few curious adjustments':'调一调，这里的魔法','Set the spell':'编织夜色','Garden':'花园','Wandering camera':'自动环绕','Detail':'画面精度','Soft':'轻盈','Balanced':'均衡','Fine':'精细','Drag to wander. Scroll to get closer.':'拖动环绕，滚轮靠近。','pause':'暂停','hide':'隐藏','views':'视角','Four small wonders. Wake them one by one.':'四种小小奇迹，等待依次苏醒。','Moon trumpets':'月光喇叭花','Velvet mushrooms':'丝绒蘑菇','Ember bells':'余烬花铃','Water-mirror flowers':'水镜花','Five lobes slowly open to the night':'五瓣花冠，缓缓迎向夜色','Caps stretch, then release their spores':'菌盖轻舒，孢子随之升起','Hanging bells nod and fill with amber':'花铃轻点，琥珀色由内亮起','Pearl folds part over a silver seam':'珍珠折瓣间，一线银光','Wake the garden':'唤醒花园','Let it sleep':'让花园入睡','A breath through the leaves':'风从叶间轻轻经过','Plant sway':'植物摇曳','Sway strength':'摇曳强度','Only awake plants follow the breeze.':'只有苏醒的植物会随风摇曳。','Path lanterns':'小径路灯','The pumpkin fountains':'南瓜灯喷泉','West pumpkin':'西侧南瓜','East pumpkin':'东侧南瓜','Fountain height':'喷水高度','Visit the wishing pool':'前往许愿池','Lights fade gently. Each awakening plays once.':'灯光缓缓变化，每次点亮播放一次苏醒动画。','Fountains and ripples pause with the scene.':'暂停场景时，喷泉与水面也会静止。','Palace':'宫殿','Pool':'水池','Doorstep':'门前','Drag to wander':'拖动环绕','Scroll to look closer':'滚轮靠近','Just beyond the seam.':'就在缝隙的另一边。','Opening the other garden':'正在打开另一个花园','The door is stuck.':'这扇门暂时打不开。','Try again':'再试一次',
  'Interactive midnight garden. Drag to orbit, scroll to zoom, or use the arrow keys.':'互动午夜花园。拖动环绕、滚轮缩放，也可使用方向键。','The other garden, home':'另一个花园，首页','Atmosphere settings':'氛围与花园设置','About the garden':'关于花园','Close settings':'关闭设置','Close':'关闭','Settings category':'设置分类','Choose a viewpoint':'选择视角','Scene controls':'场景控制','Reset view':'重置视角','Return':'返回','Hide interface':'隐藏界面','Hide · H':'隐藏 · H','Show interface':'显示界面','Show · H':'显示 · H'
};
const messages={
  pageTitle:['The other garden · Beyond the little door','另一个花园 · 穿过小小的门'],viewPalace:['The Pink Palace','粉红宫殿'],viewPool:['The wishing pool','许愿池'],viewDoor:['Someone left the light on','有人为你留了一盏灯'],viewGarden:['A glance from the bank','池畔回望'],fullAria:['Enter fullscreen','进入全屏'],exitFullAria:['Exit fullscreen','退出全屏'],full:['Fullscreen','全屏'],exitFull:['Exit fullscreen','退出全屏'],webglError:['This garden needs WebGL 2. Enable hardware acceleration or open it in a recent version of Chrome or Edge.','花园需要 WebGL 2。请开启硬件加速，或使用较新版本的 Chrome / Edge。'],contextError:['The graphics connection was interrupted. Close other graphics intensive tabs, then try again.','图形连接中断，请关闭其他占用显卡的页面后重试。'],wanderNotice:['Wandering camera enabled.','已开启自动环绕。'],fullscreenError:['Fullscreen is unavailable here. Open the HTML in your browser.','此处无法全屏，请在浏览器中打开 HTML 文件。'],
};
let language='en';
export const t=key=>messages[key]?.[language==='zh-CN'?1:0]??key;
export function setupLanguage(){
  const textRecords=[],attributeRecords=[],walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
  while(walker.nextNode()){const node=walker.currentNode,key=node.textContent.trim();if(labels[key])textRecords.push({node,en:node.textContent,zh:node.textContent.replace(key,labels[key])});}
  for(const el of document.querySelectorAll('[aria-label],[data-tip]'))for(const attr of ['aria-label','data-tip']){const value=el.getAttribute(attr);if(labels[value])attributeRecords.push({el,attr,en:value,zh:labels[value]});}
  const button=document.getElementById('language-toggle');
  button.onclick=()=>{
    language=language==='en'?'zh-CN':'en';document.documentElement.lang=language;
    for(const {node,en,zh} of textRecords)node.textContent=language==='en'?en:zh;
    for(const {el,attr,en,zh} of attributeRecords)el.setAttribute(attr,language==='en'?en:zh);
    button.textContent=language==='en'?'中文':'English';button.setAttribute('aria-label',language==='en'?'Switch to Chinese':'Switch to English');document.dispatchEvent(new Event('languagechange'));
  };
}
