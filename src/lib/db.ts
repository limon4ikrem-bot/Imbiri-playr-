import type {PlaylistRecord, TrackRecord} from '../types';

const DB_NAME = 'imbiri-library-v1';
const DB_VERSION = 1;
const TRACKS_STORE = 'tracks';
const PLAYLISTS_STORE = 'playlists';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(TRACKS_STORE)) {
        const tracks = db.createObjectStore(TRACKS_STORE, {keyPath: 'id'});
        tracks.createIndex('addedAt', 'addedAt', {unique: false});
      }
      if (!db.objectStoreNames.contains(PLAYLISTS_STORE)) {
        const playlists = db.createObjectStore(PLAYLISTS_STORE, {keyPath: 'id'});
        playlists.createIndex('createdAt', 'createdAt', {unique: false});
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => {
      dbPromise = null;
      reject(request.error);
    };
  });

  return dbPromise;
}

function wrapRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getAllTracks(): Promise<TrackRecord[]> {
  const db = await openDb();
  const tx = db.transaction(TRACKS_STORE, 'readonly');
  const rows = await wrapRequest(tx.objectStore(TRACKS_STORE).getAll());
  return (rows as TrackRecord[]).sort((a, b) => b.addedAt - a.addedAt);
}

export async function getTrackById(id: string): Promise<TrackRecord | undefined> {
  const db = await openDb();
  const tx = db.transaction(TRACKS_STORE, 'readonly');
  return wrapRequest(tx.objectStore(TRACKS_STORE).get(id)) as Promise<TrackRecord | undefined>;
}

export async function saveTrack(track: TrackRecord): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(TRACKS_STORE, 'readwrite');
  await wrapRequest(tx.objectStore(TRACKS_STORE).put(track));
}

export async function patchTrack(
  id: string,
  updates: Partial<Omit<TrackRecord, 'id' | 'audioBlob'>>,
): Promise<TrackRecord | null> {
  const db = await openDb();
  const tx = db.transaction(TRACKS_STORE, 'readwrite');
  const store = tx.objectStore(TRACKS_STORE);
  const existing = (await wrapRequest(store.get(id))) as TrackRecord | undefined;
  if (!existing) return null;
  const next: TrackRecord = {...existing, ...updates, id};
  await wrapRequest(store.put(next));
  return next;
}

export async function deleteTrackRecord(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([TRACKS_STORE, PLAYLISTS_STORE], 'readwrite');
  tx.objectStore(TRACKS_STORE).delete(id);
  const plStore = tx.objectStore(PLAYLISTS_STORE);
  const allPlaylists = (await wrapRequest(plStore.getAll())) as PlaylistRecord[];
  for (const pl of allPlaylists) {
    if (pl.trackIds.includes(id)) {
      plStore.put({
        ...pl,
        trackIds: pl.trackIds.filter((tid) => tid !== id),
        updatedAt: Date.now(),
      });
    }
  }
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllPlaylists(): Promise<PlaylistRecord[]> {
  const db = await openDb();
  const tx = db.transaction(PLAYLISTS_STORE, 'readonly');
  const rows = await wrapRequest(tx.objectStore(PLAYLISTS_STORE).getAll());
  return (rows as PlaylistRecord[]).sort((a, b) => a.createdAt - b.createdAt);
}

export async function savePlaylist(playlist: PlaylistRecord): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(PLAYLISTS_STORE, 'readwrite');
  await wrapRequest(tx.objectStore(PLAYLISTS_STORE).put(playlist));
}

export async function patchPlaylist(
  id: string,
  updates: Partial<Omit<PlaylistRecord, 'id'>>,
): Promise<PlaylistRecord | null> {
  const db = await openDb();
  const tx = db.transaction(PLAYLISTS_STORE, 'readwrite');
  const store = tx.objectStore(PLAYLISTS_STORE);
  const existing = (await wrapRequest(store.get(id))) as PlaylistRecord | undefined;
  if (!existing) return null;
  const next: PlaylistRecord = {...existing, ...updates, id, updatedAt: Date.now()};
  await wrapRequest(store.put(next));
  return next;
}

export async function deletePlaylistRecord(id: string): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(PLAYLISTS_STORE, 'readwrite');
  await wrapRequest(tx.objectStore(PLAYLISTS_STORE).delete(id));
}

export async function clearAllLibrary(): Promise<void> {
  const db = await openDb();
  const tx = db.transaction([TRACKS_STORE, PLAYLISTS_STORE], 'readwrite');
  tx.objectStore(TRACKS_STORE).clear();
  tx.objectStore(PLAYLISTS_STORE).clear();
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
