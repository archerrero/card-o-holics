import {
  chooseNickname,
  googlePicture,
  nicknameFromGoogle,
  parseAvatarUpdate,
  parseBio,
  parseEmail,
  parseNickname,
  parsePassword,
} from './account-fields.js';

describe('account fields', () => {
  it('normalizes email and nickname', () => {
    expect(parseEmail('  Ada@Example.com ')).toBe('ada@example.com');
    expect(parseNickname('  Ada   Lovelace ')).toBe('Ada Lovelace');
  });

  it('rejects a short nickname and a huge bio', () => {
    expect(() => parseNickname('A')).toThrow(/2–24/);
    expect(() => parsePassword('short')).toThrow(/8 and 128/);
    expect(() => parseBio('x'.repeat(161))).toThrow(/160/);
    expect(parseBio('   ')).toBeNull();
  });

  it('keeps a stored picture and rejects a new remote url', () => {
    const current = 'https://lh3.googleusercontent.com/a/player';

    expect(parseAvatarUpdate(current, current)).toBe(current);
    expect(parseAvatarUpdate(null, current)).toBeNull();
    expect(() =>
      parseAvatarUpdate('https://evil.example/a.png', current),
    ).toThrow(/JPEG/);
    expect(parseAvatarUpdate('data:image/jpeg;base64,aGk=', null)).toBe(
      'data:image/jpeg;base64,aGk=',
    );
  });

  it('accepts a Google-hosted picture and builds a unique nickname', async () => {
    expect(googlePicture('https://lh3.googleusercontent.com/a/player')).toBe(
      'https://lh3.googleusercontent.com/a/player',
    );
    expect(googlePicture('https://evil.example/a.png')).toBeNull();
    expect(nicknameFromGoogle('Ada Lovelace', 'ada@example.com')).toBe(
      'Ada Lovelace',
    );
    expect(nicknameFromGoogle(undefined, 'ada@example.com')).toBe('ada');

    const taken = new Set(['ada']);
    await expect(
      chooseNickname('ada', async (nickname) => taken.has(nickname)),
    ).resolves.toBe('ada 2');
  });
});
