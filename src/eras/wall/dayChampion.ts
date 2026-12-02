import Phaser from 'phaser';
import { TUNING } from '../../tuning';
import { WIDTH } from '../../core/screen';
import { champStats, tendCost, xpNeed, skillInfo, type SkillId } from './championStats';
import { CHAMP_COLOR } from './champion';
import { champHorizon } from './narrative';
import type { Run } from './run';

type Btn = (x: number, y: number, w: number, h: number, title: string, body: string, cost: number, color: number, fn: () => void) => void;
type Txt = (x: number, y: number, t: string, size: number, color?: string, bold?: boolean) => void;

/**
 * The Champion row on the Day screen (restored hire panel, plus name pick and Tend wounds).
 * Before hiring: three names, each a hire button. After: a status card + Tend (if wounded).
 */
export function drawChampRow(
  scene: Phaser.Scene,
  ui: Phaser.GameObjects.Container,
  run: Run,
  names: string[],
  y: number,
  text: Txt,
  button: Btn,
  hire: (i: number) => void,
  tend: () => void,
): void {
  const C = TUNING.champion;
  const c = run.champ;
  text(WIDTH / 2, y, 'CHAMPION — fights beyond the wall', 14, '#d6b3ff', true);
  if (!c) {
    if (!run.canHireChamp) {
      text(WIDTH / 2, y + 40, champHorizon(C.hireMinNight), 13, '#9aa0aa');
      return;
    }
    names.forEach((n, i) => button(18 + i * 142, y + 14, 130, 80, n, 'walks out to\nmeet the foe', C.hireCost, CHAMP_COLOR, () => hire(i)));
    return;
  }
  const st = champStats(c);
  const boxW = c.wounded ? 200 : 414;
  ui.add(scene.add.rectangle(18, y + 14, boxW, 80, 0x2f2347).setOrigin(0).setStrokeStyle(2, CHAMP_COLOR));
  const cx = 18 + boxW / 2;
  const xp = c.level >= C.maxLevel ? 'max level' : `xp ${Math.floor(c.xp)}/${xpNeed(c.level)}`;
  text(cx, y + 30, `${c.name} · Lv ${c.level} · ${xp}`, 14, '#ffffff', true);
  const status = c.wounded ? 'WOUNDED — sits out tonight unless tended' : 'ready — rides out at dusk';
  text(cx, y + 52, `${c.kills} slain · hp ${st.maxHp} · dmg ${st.damage.toFixed(1)}`, 12, '#c8ccd4');
  text(cx, y + 74, c.wounded ? 'WOUNDED' : `${skillLine(c.skills)} · ${status}`, 11, c.wounded ? '#ff8a8a' : '#9ab89a', c.wounded);
  if (c.wounded) button(232, y + 14, 200, 80, 'Tend wounds', `${c.name} rides out\ntonight`, tendCost(c), 0xd9534f, tend);
}

function skillLine(skills: Partial<Record<SkillId, number>>): string {
  const parts = (Object.keys(skills) as SkillId[]).filter((k) => skills[k]).map((k) => `${skillInfo(k, 0).name} ${skills[k]}`);
  return parts.length ? parts.join(', ') : 'no picks yet';
}
