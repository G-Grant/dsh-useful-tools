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
  'theme.snow': '雪林',
  'theme.snow.description': '雾雪松林、留白与清透的冷灰蓝。',
  'theme.lake': '湖山',
  'theme.lake.description': '暮色雪山、翡翠湖面与松林倒影。',
  'theme.inuyasha': '犬夜叉',
  'theme.inuyasha.description': '蓝天白云、樱花草地，明亮通透的青蓝色调。',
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
  'theme.snow': 'Snow Pines',
  'theme.snow.description': 'Snow-dusted pines, open whitespace and airy blue-grays.',
  'theme.lake': 'Alpine Lake',
  'theme.lake.description': 'Twilight peaks, an emerald lake and reflected pine forest.',
  'theme.inuyasha': 'Inuyasha',
  'theme.inuyasha.description': 'Blue sky, blossoms and meadow in bright, airy teal-blue tones.',
}

export { zh }
