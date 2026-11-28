import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { isSeeded, loadGlobal, loadSession, saveGlobal, saveSession } from "./db.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const memory = new Map();
const localStorage = {
  getItem(key) {
    return memory.has(key) ? memory.get(key) : null;
  },
  setItem(key, value) {
    memory.set(key, String(value));
  },
  removeItem(key) {
    memory.delete(key);
  },
};

const context = vm.createContext({
  window: {},
  localStorage,
  console,
  Intl,
  Date,
  Math,
  Set,
  Object,
  JSON,
  Number,
  String,
  Array,
  Map,
  parseInt,
  isNaN,
});

vm.runInContext(fs.readFileSync(path.join(root, "marketplace/js/data.js"), "utf8"), context, { filename: "data.js" });
vm.runInContext(fs.readFileSync(path.join(root, "marketplace/js/store.js"), "utf8"), context, { filename: "store.js" });

const store = context.window.PuplyStore;
const data = context.window.PuplyData;

if (!isSeeded()) saveGlobal(store.snapshot());

let chain = Promise.resolve();

function apply(sessionId) {
  const global = loadGlobal();
  const session = loadSession(sessionId);
  store.hydrate({ ...global, ...session });
}

function commit(sessionId) {
  const next = store.snapshot();
  saveGlobal(next);
  saveSession(sessionId, next);
}

export function withSession(sessionId, fn) {
  const run = chain.then(() => {
    apply(sessionId);
    const result = fn(store, data);
    commit(sessionId);
    return result;
  });
  chain = run.then(() => {}, () => {});
  return run;
}

export function publicState() {
  const state = store.snapshot();
  return {
    products: state.products,
    shops: state.shops,
    reviews: state.reviews,
    orders: state.orders,
    tickets: state.tickets,
    payouts: state.payouts,
    cart: state.cart,
    wishlist: state.wishlist,
    city: state.city,
    lastOrderId: state.lastOrderId,
    user: state.users.find((item) => item.id === state.sessionUserId) ? (({ password, ...user }) => user)(state.users.find((item) => item.id === state.sessionUserId)) : null,
    categories: data.CATEGORIES,
    cities: data.CITIES,
    covers: data.COVERS,
    pvz: data.pvz,
    status: store.STATUS,
  };
}

export { store, data };
