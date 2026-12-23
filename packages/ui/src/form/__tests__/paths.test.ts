import { getPath, isEqual, joinPath, omitPath, pathsRelate, remapListKeys, setPath, splitPath } from '../paths';

describe('form paths', () => {
  const source = {
    user: { name: 'Ada', address: { city: 'London', zip: 'N1' } },
    users: [{ name: 'a' }, { name: 'b' }],
    tags: ['x', 'y'],
  };

  it('splits and joins dotted paths', () => {
    expect(splitPath('')).toEqual([]);
    expect(splitPath('users.1.name')).toEqual(['users', '1', 'name']);
    expect(joinPath('users', 1, 'name')).toBe('users.1.name');
    expect(joinPath('', 'name')).toBe('name');
  });

  it('reads nested object and list paths', () => {
    expect(getPath(source, 'user.address.city')).toBe('London');
    expect(getPath(source, 'users.1.name')).toBe('b');
    expect(getPath(source, 'tags.0')).toBe('x');
    expect(getPath(source, '')).toBe(source);
    expect(getPath(source, 'user.missing.deep')).toBeUndefined();
    expect(getPath(null, 'a.b')).toBeUndefined();
  });

  it('writes with structural sharing: only containers along the path are copied', () => {
    const next = setPath(source, 'user.address.city', 'Paris');
    expect(next.user.address.city).toBe('Paris');
    expect(source.user.address.city).toBe('London');
    expect(next).not.toBe(source);
    expect(next.user).not.toBe(source.user);
    expect(next.user.address).not.toBe(source.user.address);
    // Untouched branches keep their identity.
    expect(next.users).toBe(source.users);
    expect(next.tags).toBe(source.tags);
  });

  it('copies only the written list item', () => {
    const next = setPath(source, 'users.1.name', 'z');
    expect(next.users).not.toBe(source.users);
    expect(Array.isArray(next.users)).toBe(true);
    expect(next.users[0]).toBe(source.users[0]);
    expect(next.users[1]).toEqual({ name: 'z' });
    expect(next.user).toBe(source.user);
  });

  it('returns the same object when the value is unchanged', () => {
    expect(setPath(source, 'user.address.city', 'London')).toBe(source);
  });

  it('creates missing containers: arrays for index segments, objects otherwise', () => {
    expect(setPath({}, 'a.b.c', 1)).toEqual({ a: { b: { c: 1 } } });
    const next = setPath<Record<string, unknown>>({}, 'list.1.name', 'x');
    expect(Array.isArray(next.list)).toBe(true);
    expect((next.list as unknown[])[1]).toEqual({ name: 'x' });
  });

  it('writes an explicit undefined over a missing key', () => {
    const next = setPath<Record<string, unknown>>({}, 'a', undefined);
    expect('a' in next).toBe(true);
  });

  it('relates a path to its ancestors and descendants only', () => {
    expect(pathsRelate('user', 'user.name')).toBe(true);
    expect(pathsRelate('user.name', 'user')).toBe(true);
    expect(pathsRelate('', 'anything')).toBe(true);
    expect(pathsRelate('user', 'users')).toBe(false);
    expect(pathsRelate('user.name', 'user.age')).toBe(false);
  });

  it('compares values deeply', () => {
    expect(isEqual({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toBe(true);
    expect(isEqual({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(isEqual(new Date(5), new Date(5))).toBe(true);
    expect(isEqual([1, 2], [2, 1])).toBe(false);
    expect(isEqual(NaN, NaN)).toBe(true);
  });

  it('remaps list keys and leaves unrelated keys alone', () => {
    const record = { 'users.0.name': 'e0', 'users.1.name': 'e1', 'users.2': 'e2', 'users.length': 'keep', other: 'o' };
    const next = remapListKeys(record, 'users', (index) => (index === 0 ? null : index - 1));
    expect(next).toEqual({ 'users.0.name': 'e1', 'users.1': 'e2', 'users.length': 'keep', other: 'o' });
    expect(remapListKeys(record, 'users', (index) => index)).toBe(record);
  });

  it('swaps keys without one overwriting the other', () => {
    const record = { 'l.0': 'a', 'l.1': 'b' };
    expect(remapListKeys(record, 'l', (index) => 1 - index)).toEqual({ 'l.0': 'b', 'l.1': 'a' });
  });

  it('omits a path and everything under it', () => {
    const record = { 'a.0': 1, 'a.0.b': 2, 'a.1': 3, ab: 4 };
    expect(omitPath(record, 'a.0')).toEqual({ 'a.1': 3, ab: 4 });
    expect(omitPath(record, 'zzz')).toBe(record);
  });
});
