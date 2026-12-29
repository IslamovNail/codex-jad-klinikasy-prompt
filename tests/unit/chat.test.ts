import { describe, expect, it } from 'vitest';
import { plain, sentences } from '../../src/talk/chat.ts';
import { packAsk, unpackAsk } from '../../src/lib/host.ts';
describe('еркін сұрақ', () => {
  it('аяқталған сөйлемді бөледі, соңын күтеді', () => { expect(sentences('Бұл бірінші толық сөйлем. Ал мынау әлі')).toEqual([['Бұл бірінші толық сөйлем.'], 'Ал мынау әлі']); expect(sentences('Бұл бірінші толық сөйлем. Ал мынау әлі', true)[0]).toHaveLength(2); expect(sentences('Иә. Себебі эмаль қатты болады. ')[0]).toEqual(['Иә. Себебі эмаль қатты болады.']); });
  it('белгілеуді алып тастайды', () => { expect(plain('**Иә.**\n- бір\n- екі')).toBe('Иә. бір екі'); });
  it('сұрақ сілтемеге сыяды, қайта ашылады', () => { for (const q of ['аспан неге көк?', 'қышқылды 15 секунд неге ұстаймыз, әһ?']) { expect(packAsk(q)).toMatch(/^[\w-]{5,128}$/); expect(unpackAsk(packAsk(q))).toBe(q); } expect(packAsk('өте ұзын сұрақ '.repeat(40)).length).toBeLessThanOrEqual(128); expect(unpackAsk(packAsk('DNA деген не'))).toBe('дна деген не'); expect(unpackAsk('/bilet/3')).toBeNull(); });
});
