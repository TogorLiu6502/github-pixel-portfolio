export type CardId = 'CARD_01' | 'CARD_02' | 'CARD_03';

export type ContentLinkKind = 'github' | 'email' | 'resume' | 'linkedin';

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

/** Replace the example destinations with the portfolio owner's real links. */
export const CARD_CONTENT: Readonly<Record<CardId, Content>> = {
  CARD_01: {
    id: 'CARD_01',
    eyebrow: 'PLACEHOLDER / PROJECT',
    title: '项目卡片一',
    description: '这里放置一个代表性项目的简短介绍。',
    body: ['项目背景与目标待补充。', '技术亮点与成果待补充。'],
    links: [
      {
        kind: 'github',
        label: 'GitHub',
        href: 'https://github.com/TogorLiu6502/TGwaterer',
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
