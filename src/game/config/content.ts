export type CardId = 'CARD_01' | 'CARD_02' | 'CARD_03';

export type ContentLinkKind =
  | 'github'
  | 'email'
  | 'resume'
  | 'linkedin'
  | 'readme';

export type ContentLink = Readonly<{
  kind: ContentLinkKind;
  label: string;
  href: string;
}>;

export type Content = Readonly<{
  id: CardId;
  title: string;
  eyebrow: string;
  description: string;
  body: readonly string[];
  links: readonly ContentLink[];
}>;

/** Public-safe portfolio copy and destinations. */
export const CARD_CONTENT: Readonly<Record<CardId, Content>> = {
  CARD_01: {
    id: 'CARD_01',
    eyebrow: 'PRIVATE PROJECT / TELEGRAM AI',
    title: 'TGwaterer',
    description:
      '基于 Telethon + Ollama 的本地 Telegram 群聊助手，只监听明确配置的群聊，由本地模型生成简短中文回复。',
    body: [
      '按群隔离最近 10 条上下文，并通过防抖、任务去重和独立限流降低刷屏与重复发送。',
      '支持 --dry-run、本地风格库、结果过期静默与回归测试。项目不内置 API 凭据、session、目标群信息或聊天语料。',
      '这是私有仓库；公开页面只展示项目摘要，源代码需授权后访问。',
    ],
    links: [
      {
        kind: 'github',
        label: 'Private GitHub',
        href: 'https://github.com/TogorLiu6502/TGwaterer',
      },
      {
        kind: 'readme',
        label: 'README',
        href: 'https://github.com/TogorLiu6502/TGwaterer#readme',
      },
    ],
  },
  CARD_02: {
    id: 'CARD_02',
    eyebrow: 'PLACEHOLDER / ABOUT',
    title: '关于我',
    description: '这里放置个人简介、工作方向或联系方式说明。',
    body: ['个人简介待补充。', '当前关注领域待补充。'],
    links: [],
  },
  CARD_03: {
    id: 'CARD_03',
    eyebrow: 'PLACEHOLDER / LINKEDIN',
    title: 'LinkedIn',
    description: '这里放置 LinkedIn 个人资料入口及经历摘要。',
    body: ['职业经历与教育背景待补充。', '详细资料请访问 LinkedIn。'],
    links: [
      {
        kind: 'linkedin',
        label: 'LinkedIn',
        href: 'https://www.linkedin.com/in/zitao-liao-436a29417',
      },
    ],
  },
};
