import { describe, expect, it } from 'vitest';
import { checkKey, checkTerm, normalize, scoreOf, stem } from '../../src/lib/check.ts';

const key = { kw: [['айна'], ['зонд', 'сүңгі'], ['пинцет']] };
describe('жауап тексеру', () => {
  it('жалғауы өзгерген сөзді таниды', () => {
    expect(checkKey(key, 'Тексеруді айнамен, зондпен және пинцеттің көмегімен жүргіземін')).toBe('said');
    expect(checkKey({ kw: [['қасық']] }, 'үшкір қасығы бар')).toBe('said');
    expect(checkKey({ kw: [['жұлын-ми сұйықтығы']] }, 'жұлын ми сұйықтығын береді')).toBe('said');
  });
  it('синонимді және латын атауын қабылдайды', () => {
    expect(checkKey({ kw: [['сүңгі', 'зонд']] }, 'зонд')).toBe('said');
    expect(checkKey({ kw: [['төменгі альвеолалық жүйке', 'n. alveolaris inferior']] }, 'Бұл n. alveolaris inferior')).toBe('said');
  });
  it('бөлек және бірге жазылғанын теңейді', () => expect(checkKey({ kw: [['тісжегі']] }, 'тіс жегінің орны')).toBe('said'));
  it('толық емес жауап', () => expect(checkKey(key, 'айна ғана')).toBe('partial'));
  it('бос жауап', () => { expect(checkKey(key, '')).toBe('missing'); expect(checkKey(key, '  … !')).toBe('missing'); });
  it('қатысы жоқ ұзын мәтін ұпай алмайды', () => {
    const long = 'Бүгін ауа райы өте жақсы болды, біз достарымызбен саябаққа барып, балмұздақ жеп, кино көрдік. '.repeat(20);
    expect(checkKey(key, long)).toBe('missing');
    expect(checkKey({ kw: [['эмаль'], ['дентин']] }, long)).toBe('missing');
  });
  it('санды дәл салыстырады', () => {
    expect(checkKey({ kw: [['37']] }, 'қышқыл 37% болады')).toBe('said');
    expect(checkKey({ kw: [['37']] }, 'қышқыл 10%')).toBe('missing');
    expect(checkKey({ kw: [['0,5']] }, 'тереңдігі 0.5 мм')).toBe('said');
    expect(checkKey({ kw: [['5']] }, 'тереңдігі 0,5 мм')).toBe('missing');
  });
  it('көп сөзді тіркес шашырап жатса есептелмейді', () => {
    expect(checkKey({ kw: [['бет артериясы']] }, 'бет ' + 'сөз '.repeat(20) + 'артерия')).toBe('missing');
  });
  it('қосалқы функциялар', () => { expect(normalize('Т-жасуша, 0,5 мм!')).toBe('т жасуша 0.5 мм'); expect(stem('қуыстардың')).toBe('қуыс'); expect(scoreOf(['said', 'partial', 'missing'])).toBe(0.5); expect(scoreOf([])).toBe(0); });
});
describe('термин диктанты', () => {
  it('дәл', () => expect(checkTerm('Экскаватор', ['экскаватор'])).toMatchObject({ ok: true, typo: false }));
  it('бір-екі қате', () => expect(checkTerm('экскоатор', ['экскаватор'])).toMatchObject({ ok: true, typo: true }));
  it('қысқа терминде қатаң', () => expect(checkTerm('бар', ['бор'])).toMatchObject({ ok: false }));
  it('бөтен сөз, бос жауап', () => { expect(checkTerm('пинцет', ['экскаватор']).ok).toBe(false); expect(checkTerm('', ['бор']).ok).toBe(false); });
});
