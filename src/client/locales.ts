const zh = {
  'settings.title': '工具集合',
  'settings.themes': '主题皮肤',
  'settings.themesHint': '点击预览图切换皮肤，立即生效。',
  'settings.selected': '使用中',
  'settings.attachment': '长文本转附件',
  'settings.attachmentHint': '粘贴超过 1000 字或 15 行的文本时，自动转为 TXT 附件。',
  'settings.loading': '正在读取配置…',
  'settings.readOnly': '当前配置不可修改。',
  'settings.saveFailed': '保存失败，请重试。',
  'theme.inuyasha': '犬夜叉',
  'theme.none': '无',
  'theme.none.description': '保持 DSH 原有外观，不套用任何皮肤。',
  'theme.inuyasha.description': '蓝天白云、樱花草地，明亮通透的青蓝色调。',
  'theme.great-wall': '云海长城',
  'theme.great-wall.description': '燕山云霭中的长城，青松苍岭与阴云天光，辽阔沉静。',
  'theme.frost-archer': '寒冰射手',
  'theme.frost-archer.description': '霜蓝冰原与寒冰长弓，冷冽通透的冰蓝色调。',
} as const

export type SettingsKey = keyof typeof zh

export const en: Record<SettingsKey, string> = {
  'settings.title': 'Toolbox',
  'settings.themes': 'Theme skins',
  'settings.themesHint': 'Click a preview to switch skins. Changes apply immediately.',
  'settings.selected': 'In use',
  'settings.attachment': 'Long text as attachment',
  'settings.attachmentHint': 'Pasted text over 1,000 characters or 15 lines becomes a TXT attachment.',
  'settings.loading': 'Loading settings…',
  'settings.readOnly': 'These settings are read-only.',
  'settings.saveFailed': 'Could not save. Please try again.',
  'theme.inuyasha': 'Inuyasha',
  'theme.none': 'None',
  'theme.none.description': 'Keep the stock DSH look, with no skin applied.',
  'theme.inuyasha.description': 'Blue sky, blossoms and meadow in bright, airy teal-blue tones.',
  'theme.great-wall': 'Great Wall in Clouds',
  'theme.great-wall.description': 'The Great Wall winding through misty Yanshan ridges, in deep pine greens under a clouded sky.',
  'theme.frost-archer': 'Frost Archer',
  'theme.frost-archer.description': 'Icy tundra and a frozen bow in cold, luminous blue tones.',
}

export { zh }
