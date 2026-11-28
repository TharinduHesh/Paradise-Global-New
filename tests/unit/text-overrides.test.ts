import { describe, expect, it } from 'vitest';
import { unflatten } from '../../src/lib/textOverrides';

describe('published text overrides', () => {
  it('preserves normal objects and indexed translation groups', () => {
    expect(unflatten({ 'about.teamList.0.name': 'Editor', 'contact.title': 'Contact' })).toEqual({
      about: { teamList: [{ name: 'Editor' }] }, contact: { title: 'Contact' },
    });
  });

  it('ignores invalid reserved and conflicting paths while keeping valid values', () => {
    expect(unflatten({ 'constructor.label': 'reserved', 'bad..path': 'empty', 'contact.title': 'Contact', 'contact.title.label': 'conflict' })).toEqual({
      contact: { title: 'Contact' },
    });
  });
});
