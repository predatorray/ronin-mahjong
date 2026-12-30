import type { Lang } from '../../src/i18n';
import { en } from './en';
import { ja } from './ja';
import type { SiteText } from './types';
import { zh } from './zh';
import { zhHant } from './zh-Hant';

export const TEXT: Record<Lang, SiteText> = { en, ja, zh, 'zh-Hant': zhHant };
