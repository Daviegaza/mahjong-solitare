import { turtle } from './turtle';
import { pyramid } from './pyramid';
import { dragon } from './dragon';
import { fortress } from './fortress';
import { butterfly } from './butterfly';
import { heart } from './heart';
import { fish } from './fish';
import { temple } from './temple';
import { pagoda } from './pagoda';
import { bridge } from './bridge';
import { spiral } from './spiral';
import { classicstack } from './classic-stack';
import { miniturtle } from './mini-turtle';
import { beginnerflat } from './beginner-flat';
import { dailylayout } from './daily-layout';
import { eventlayout } from './event-layout';

import type { LayoutDefinition } from '@/types';

export const layouts: Record<string, LayoutDefinition> = {
  'turtle': turtle,
  'pyramid': pyramid,
  'dragon': dragon,
  'fortress': fortress,
  'butterfly': butterfly,
  'heart': heart,
  'fish': fish,
  'temple': temple,
  'pagoda': pagoda,
  'bridge': bridge,
  'spiral': spiral,
  'classic-stack': classicstack,
  'mini-turtle': miniturtle,
  'beginner-flat': beginnerflat,
  'daily-layout': dailylayout,
  'event-layout': eventlayout,
};

export const LAYOUTS = layouts;

export function getLayoutById(id: string): LayoutDefinition | undefined {
  return layouts[id];
}
