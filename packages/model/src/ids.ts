/** Branded string ID so that e.g. a WallId cannot be passed where a RoomId is expected. */
export type Id<Kind extends string> = string & { readonly __kind: Kind };

let counter = 0;

/** Creates a new ID that is unique within this session and very unlikely to collide across files. */
export function newId<Kind extends string>(): Id<Kind> {
  counter += 1;
  const random = Math.random().toString(36).slice(2, 10);
  return `${Date.now().toString(36)}-${counter.toString(36)}-${random}` as Id<Kind>;
}
