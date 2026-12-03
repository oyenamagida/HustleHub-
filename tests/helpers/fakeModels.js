/**
 * A tiny in-memory stand-in for the three Mongoose models, so the API can be
 * tested with NO database running (handy for CI in Part 3).
 *
 * installFakeModels() must be called BEFORE the routes/controllers are
 * required, because it swaps the models in Node's module cache.
 */
const path = require("path");
const { Types } = require("mongoose");

const ID_FIELDS = ["gigId", "bookingId"];

function makeModel(defaults = {}) {
  const store = [];

  const matches = (doc, filter) =>
    Object.entries(filter).every(([k, v]) => String(doc[k]) === String(v));

  // Minimal chainable, awaitable query (mirrors the Mongoose calls we use)
  class Query {
    constructor(items, single) {
      this.items = items;
      this.single = single;
    }
    sort() { this.items = [...this.items].reverse(); return this; } // newest first
    skip(n) { this.items = this.items.slice(n); return this; }
    limit(n) { this.items = this.items.slice(0, n); return this; }
    select() { return this; }
    lean() { return this; }
    then(resolve, reject) {
      const out = this.single ? this.items[0] || null : this.items;
      return Promise.resolve(out).then(resolve, reject);
    }
  }

  const wrap = (doc) =>
    Object.defineProperties(doc, {
      set: { value(obj) { Object.assign(this, obj); } },
      save: { value: async function () { return this; } },
      deleteOne: { value: async function () { store.splice(store.indexOf(this), 1); } },
    });

  return {
    store,
    async create(data) {
      const doc = wrap({ _id: new Types.ObjectId(), createdAt: new Date(), ...defaults, ...data });
      ID_FIELDS.forEach((k) => { if (doc[k]) doc[k] = new Types.ObjectId(String(doc[k])); });
      store.push(doc);
      return doc;
    },
    findById(id) { return new Query(store.filter((d) => String(d._id) === String(id)), true); },
    find(filter = {}) { return new Query(store.filter((d) => matches(d, filter)), false); },
    countDocuments(filter = {}) { return Promise.resolve(store.filter((d) => matches(d, filter)).length); },
    async deleteOne(filter) {
      const i = store.findIndex((d) => matches(d, filter));
      if (i > -1) store.splice(i, 1);
    },
  };
}

function installFakeModels() {
  const fakes = {
    Gig: makeModel({ isActive: true, category: "other" }),
    Booking: makeModel({ status: "confirmed", notes: "" }),
    Transaction: makeModel({ currency: "ZAR", status: "completed" }),
  };
  for (const [name, model] of Object.entries(fakes)) {
    const file = require.resolve(path.join(__dirname, "..", "..", "models", name));
    require.cache[file] = { id: file, filename: file, loaded: true, exports: model };
  }
  return fakes;
}

module.exports = { installFakeModels };
