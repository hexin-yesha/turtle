export const soups = {
  清汤: [
    {
      id: "qing-1",
      name: "海龟汤",
      surface: "一个人走进餐厅点了一碗海龟汤，喝了一口后掏枪自杀了。为什么？",
      bottom:
        "他曾和同伴遇难漂流，同伴骗他说锅里是海龟汤。获救后他第一次点海龟汤，发现味道完全不同，明白当年吃的是同伴的肉，崩溃自杀。",
    },
    {
      id: "qing-2",
      name: "半层电梯",
      surface: "男人每晚都把电梯停在一半楼层，再走楼梯回家。为什么？",
      bottom: "他个子矮，只能按到中间楼层的按钮，回家只能再走楼梯。下雨有伞时才能按到顶楼。",
    },
    {
      id: "qing-3",
      name: "报平安",
      surface: "一个女孩打电话给妈妈说自己到家了，挂断后却哭了。为什么？",
      bottom: "她其实是保姆，孩子的妈妈出差，她每天假装孩子报平安。这天孩子出事了，她还是习惯性打了那通电话。",
    },
  ],
  红汤: [
    {
      id: "hong-1",
      name: "婚礼惊逃",
      surface: "新娘在婚礼上突然尖叫逃走。为什么？",
      bottom: "她在镜子里看到伴郎袖口露出的纹身，正是杀害她家人的凶手的标志。",
    },
    {
      id: "hong-2",
      name: "床头花",
      surface: "护士看到病人床头的一朵花后立刻换了病房。为什么？",
      bottom: "那是太平间用来纪念死者的花，说明病人已经去世，她走错了地方。",
    },
    {
      id: "hong-3",
      name: "海滩照片",
      surface: "男人收到一张照片后立刻报了警。照片上只有一片海滩。为什么？",
      bottom: "照片是他失踪女儿用约定暗号拍的：潮汐方向表示被困方位，远处的灯塔是她被关的地点。",
    },
  ],
  黑汤: [
    {
      id: "hei-1",
      name: "一滩水",
      surface: "房间里只有一具尸体和一滩水，没有凶器。发生了什么？",
      bottom: "死者是魔术师，表演被冰块悬挂的逃脱术失败，冰块融化后只剩下一滩水。",
    },
    {
      id: "hei-2",
      name: "柜中信封",
      surface: "女人打开柜子后疯了。柜子里只有一个信封。为什么？",
      bottom: "信封里是她多年前流产时医院留下的婴儿脚印，她一直以为孩子还活着被收养。",
    },
    {
      id: "hei-3",
      name: "午夜来电",
      surface: "午夜电台接到一个孩子的电话，主持人却立刻辞职了。为什么？",
      bottom: "来电显示是已停用的内部测试线，而那个孩子正是主持人多年前车祸中死去的儿子。",
    },
  ],
  王八汤: [
    {
      id: "wang-1",
      name: "食堂海龟汤",
      surface: "食堂阿姨说今天的汤是海龟汤，同学们却没人敢喝。为什么？",
      bottom: "昨天生物课刚解剖完乌龟，大家怀疑汤的原料来路。",
    },
    {
      id: "wang-2",
      name: "全员喝汤",
      surface: "老板宣布全员喝汤庆祝，只有实习生笑不出来。为什么？",
      bottom: "实习生姓汤，大家起哄要「喝汤」，其实是整蛊他。",
    },
    {
      id: "wang-3",
      name: "您已到达",
      surface: "导航一直提示「您已到达」，司机却越开越慌。为什么？",
      bottom: "他在玩剧本杀，导航被主持人改成循环语音，真正的终点是停车场里的一辆伪装车。",
    },
  ],
};

export function listSoups(type) {
  return soups[type] ?? [];
}

export function listAllSoups() {
  return Object.entries(soups).flatMap(([type, list]) =>
    list.map((item) => ({ ...item, type })),
  );
}

export function pickRandomSoup(type) {
  const list = type
    ? listSoups(type).map((item) => ({ ...item, type }))
    : listAllSoups();
  if (!list.length) return null;
  return list[Math.floor(Math.random() * list.length)];
}

const CUSTOM_KEY = "custom-soups";
const HIDDEN_KEY = "hidden-soups";
const TYPES = ["清汤", "红汤", "黑汤", "王八汤"];

function readCustom() {
  try {
    return JSON.parse(localStorage.getItem(CUSTOM_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeCustom(list) {
  localStorage.setItem(CUSTOM_KEY, JSON.stringify(list));
}

function readHidden() {
  try {
    return JSON.parse(localStorage.getItem(HIDDEN_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeHidden(ids) {
  localStorage.setItem(HIDDEN_KEY, JSON.stringify(ids));
}

export function isCustomSoup(id) {
  return String(id).startsWith("custom-");
}

// 内置 + 自定义（排除已删除/隐藏）
export function getBankList(type) {
  const hidden = new Set(readHidden());
  const builtin = listAllSoups().filter((item) => !hidden.has(item.id));
  const custom = readCustom();
  const all = [...builtin, ...custom];
  if (!type || type === "全部") return all;
  return all.filter((item) => item.type === type);
}

export function addSoup({ type, name, surface, bottom }) {
  const item = {
    id: `custom-${Date.now()}`,
    type,
    name: name.trim(),
    surface: surface.trim(),
    bottom: bottom.trim(),
  };
  const list = readCustom();
  list.push(item);
  writeCustom(list);
  return item;
}

export function removeSoup(id) {
  if (isCustomSoup(id)) {
    writeCustom(readCustom().filter((item) => item.id !== id));
    return;
  }
  const hidden = readHidden();
  if (!hidden.includes(id)) {
    hidden.push(id);
    writeHidden(hidden);
  }
}

export { TYPES };