const zh = {
  'settings.title': '插件配置',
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
  'theme.bloom': '花野',
  'theme.bloom.description': '奶油色天空下的虞美人草坡，柔和暖色。',
  'theme.lake': '湖山',
  'theme.lake.description': '暮色雪山、翡翠湖面与松林倒影。',
  'theme.bluefish': '蓝色大肥鱼',
  'theme.bluefish.description': '晴空、海面与明亮的蓝色调。',
} as const

export type SettingsKey = keyof typeof zh

export const en: Record<SettingsKey, string> = {
  'settings.title': 'Plugin settings',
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
  'theme.bloom': 'Poppy Field',
  'theme.bloom.description': 'Poppies on a meadow under a cream sky, soft warm tones.',
  'theme.lake': 'Alpine Lake',
  'theme.lake.description': 'Twilight peaks, an emerald lake and reflected pine forest.',
  'theme.bluefish': 'Bluefish',
  'theme.bluefish.description': 'Clear skies, sea and bright blue tones.',
}

export { zh }
