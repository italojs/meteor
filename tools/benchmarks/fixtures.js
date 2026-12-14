// Deterministic test data, so that every run measures the same work.

export function createRng(seed = 42) {
  let state = seed >>> 0;
  return () => {
    // Mulberry32
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STATUSES = ["draft", "published", "archived", "review"];
const TAGS = ["meteor", "mongo", "ddp", "react", "blaze", "vue", "node", "rspack"];
const CITIES = ["Paris", "Berlin", "Lisbon", "Austin", "Tokyo", "Lagos", "Lima"];

// A document shaped like a typical app record: nested objects, arrays,
// arrays of subdocuments, dates and numbers.
export function makeDoc(rng, i) {
  const tagCount = 1 + Math.floor(rng() * 4);
  const tags = [];
  for (let t = 0; t < tagCount; t++) {
    tags.push(TAGS[Math.floor(rng() * TAGS.length)]);
  }
  const comments = [];
  const commentCount = Math.floor(rng() * 4);
  for (let c = 0; c < commentCount; c++) {
    comments.push({
      authorId: `user${Math.floor(rng() * 50)}`,
      votes: Math.floor(rng() * 100),
      text: `comment ${i}-${c}`,
    });
  }
  return {
    _id: `doc${String(i).padStart(6, "0")}`,
    title: `Post number ${i}`,
    status: STATUSES[Math.floor(rng() * STATUSES.length)],
    score: Math.floor(rng() * 1000),
    rating: Math.round(rng() * 50) / 10,
    tags,
    author: {
      name: `Author ${Math.floor(rng() * 100)}`,
      address: { city: CITIES[Math.floor(rng() * CITIES.length)], zip: 10000 + i },
    },
    comments,
    createdAt: new Date(Date.UTC(2024, 0, 1) + i * 3_600_000),
    archived: rng() < 0.1,
  };
}

export function makeDocs(count, seed = 42) {
  const rng = createRng(seed);
  const docs = [];
  for (let i = 0; i < count; i++) {
    docs.push(makeDoc(rng, i));
  }
  return docs;
}
