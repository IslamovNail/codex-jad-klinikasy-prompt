import { describe, expect, it } from 'vitest';
import { plain, sentences } from '../../src/talk/chat.ts';
describe('еркін сұрақ', () => {
  it('аяқталған сөйлемді бөледі, соңын күтеді', () => { expect(sentences('Бұл бірінші толық сөйлем. Ал мынау әлі')).toEqual([['Бұл бірінші толық сөйлем.'], 'Ал мынау әлі']); expect(sentences('Бұл бірінші толық сөйлем. Ал мынау әлі', true)[0]).toHaveLength(2); expect(sentences('Иә. Себебі эмаль қатты болады. ')[0]).toEqual(['Иә. Себебі эмаль қатты болады.']); });
  it('белгілеуді алып тастайды', () => { expect(plain('**Иә.**\n- бір\n- екі')).toBe('Иә. бір екі'); });
});
