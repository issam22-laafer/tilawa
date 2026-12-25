import type { EngineEvent, Tilawa, TilawaSession } from "@tilawa/core";
import { finder, type Place, type Range } from "./logic";

const RATE = 16000;
/** What was said last is kept in memory for a minute, to be checked once its place is known. Never saved, never sent. */
const TAPE = 60 * RATE;
/** Words to follow in another place than the open one before going there: few at the start, many for a reader who was being followed (similar ayahs are easily mixed up, and that is a mistake to show). */
const ELSEWHERE = { start: 3, later: 12 };

interface Handlers {
  event: (e: EngineEvent) => void;
  /** The place is known, or is elsewhere than what was open: opens it there and gives back what to check it against. */
  found: (place: Place) => Promise<Range>;
}

/**
 * One recitation, whatever the surah. Against known ayahs the engine finds many more mistakes than when it only
 * listens, so: with a `range`, it checks against it. Without one it finds the place first; then, as when what is said
 * turns out to be elsewhere, it goes over what was already said and on from there.
 *
 * `sounds`: how words are pronounced is checked too.
 *
 * It stands in for the session `Tilawa.listen()` sends the microphone to.
 */
export function startRecitation(tilawa: Tilawa, range: Range | null, sounds: boolean, on: Handlers) {
  const tape = new Float32Array(TAPE);
  let taped = 0;
  /** Samples that have left the tape. */
  let dropped = 0;
  let over = false;
  /** The session that listens now, and where on the tape it began. */
  let session: TilawaSession | undefined;
  let start = 0;
  let place: Place | null = null;
  let runs = 0;

  function use(next: TilawaSession, from: number, hear: (e: EngineEvent) => void) {
    session?.dispose();
    session = next;
    start = from + dropped;
    place = null;
    next.subscribe(hear);
  }
  function find() {
    const look = finder();
    use(tilawa.startFreeRecitation(), taped, (e) => void (place ??= look(e)));
  }
  function check(against: Range, from: number) {
    const run = ++runs;
    const inside = (w: { surah: number; ayah: number }) => w.surah === against.surah && w.ayah >= against.from && w.ayah <= against.to;
    let look = finder(ELSEWHERE.start);
    use(tilawa.startMemorization({ surah: against.surah, fromAyah: against.from, toAyah: against.to }, { confirm: { after: "next-word" }, pronunciation: sounds }), from, (e) => {
      if (e.type === "position") {
        if (e.state === "locked" && e.observed[0] && inside(e.observed[0].word)) look = finder(ELSEWHERE.later);
        else place ??= look(e);
      }
      // Each session numbers its own mistakes.
      on.event(e.type === "checker" ? { ...e, id: `${run}/${e.id}` } : e);
    });
  }

  async function push(pcm: Float32Array): Promise<EngineEvent[]> {
    if (over) return [];
    if (!session) {
      if (range) check(range, 0);
      else find();
    }
    if (taped + pcm.length > TAPE) {
      const out = Math.max(TAPE / 3, pcm.length);
      tape.copyWithin(0, out, taped);
      taped -= out;
      dropped += out;
    }
    tape.set(pcm, taped);
    taped += pcm.length;
    await session!.pushAudio(pcm, RATE);

    if (place && !over) {
      const found: Place = place;
      // A place is known a moment after its first words.
      const from = Math.max(0, start + Math.round((found.since / 1000 - 5) * RATE) - dropped);
      const against = await on.found(found);
      if (over) return [];
      check(against, from);
      for (let i = from; i < taped && !over; i += 4800) await session!.pushAudio(tape.slice(i, Math.min(i + 4800, taped)), RATE);
    }
    return [];
  }

  // One at a time, in order, as the engine wants it.
  let queue: Promise<unknown> = Promise.resolve();
  const next = <T>(run: () => Promise<T>) => {
    const result = queue.then(run);
    queue = result.catch(() => {});
    return result;
  };
  const facade = {
    get state() {
      return over ? "ended" : "active";
    },
    pushAudio: (pcm: Float32Array) => next(() => push(pcm)),
    /** The last words are judged too. */
    end: () =>
      next(async () => {
        const last = over ? [] : ((await session?.end()) ?? []);
        over = true;
        return last;
      }),
  };
  return {
    session: facade as unknown as TilawaSession,
    dispose() {
      over = true;
      session?.dispose();
    },
  };
}
