var Vr = Object.defineProperty;
var Br = (e, t, s) => t in e ? Vr(e, t, { enumerable: !0, configurable: !0, writable: !0, value: s }) : e[t] = s;
var oe = (e, t, s) => Br(e, typeof t != "symbol" ? t + "" : t, s);
/**
* @vue/shared v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
// @__NO_SIDE_EFFECTS__
function Ds(e) {
  const t = /* @__PURE__ */ Object.create(null);
  for (const s of e.split(",")) t[s] = 1;
  return (s) => s in t;
}
const V = {}, nt = [], Ee = () => {
}, $n = () => !1, Qt = (e) => e.charCodeAt(0) === 111 && e.charCodeAt(1) === 110 && // uppercase letter
(e.charCodeAt(2) > 122 || e.charCodeAt(2) < 97), kt = (e) => e.startsWith("onUpdate:"), X = Object.assign, js = (e, t) => {
  const s = e.indexOf(t);
  s > -1 && e.splice(s, 1);
}, qr = Object.prototype.hasOwnProperty, j = (e, t) => qr.call(e, t), M = Array.isArray, Xe = (e) => ot(e) === "[object Map]", Ss = (e) => ot(e) === "[object Set]", cn = (e) => ot(e) === "[object Date]", P = (e) => typeof e == "function", Y = (e) => typeof e == "string", Ve = (e) => typeof e == "symbol", B = (e) => e !== null && typeof e == "object", Kn = (e) => (B(e) || P(e)) && P(e.then) && P(e.catch), Gr = Object.prototype.toString, ot = (e) => Gr.call(e), Jr = (e) => ot(e).slice(8, -1), Yr = (e) => ot(e) === "[object Object]", Hs = (e) => Y(e) && e !== "NaN" && e[0] !== "-" && "" + parseInt(e, 10) === e, mt = /* @__PURE__ */ Ds(
  // the leading comma is intentional so empty string "" is also included
  ",key,ref,ref_for,ref_key,onVnodeBeforeMount,onVnodeMounted,onVnodeBeforeUpdate,onVnodeUpdated,onVnodeBeforeUnmount,onVnodeUnmounted"
), zr = 1e4, es = (e) => {
  let t = /* @__PURE__ */ Object.create(null), s = 0;
  return ((n) => {
    const r = t[n];
    return r !== void 0 ? r : (++s > zr && (t = /* @__PURE__ */ Object.create(null), s = 1), t[n] = e(n));
  });
}, Xr = /-\w/g, de = /* @__PURE__ */ es((e) => e.replace(Xr, (t) => t.slice(1).toUpperCase())), Zr = /\B([A-Z])/g, et = /* @__PURE__ */ es(
  (e) => e.replace(Zr, "-$1").toLowerCase()
), Un = /* @__PURE__ */ es((e) => e.charAt(0).toUpperCase() + e.slice(1)), cs = /* @__PURE__ */ es((e) => e ? `on${Un(e)}` : ""), Ce = (e, t) => !Object.is(e, t), fs = (e, ...t) => {
  for (let s = 0; s < e.length; s++)
    e[s](...t);
}, Wn = (e, t, s, n = !1) => {
  Object.defineProperty(e, t, {
    configurable: !0,
    enumerable: !1,
    writable: n,
    value: s
  });
}, Qr = (e) => {
  const t = parseFloat(e);
  return isNaN(t) ? e : t;
};
let fn;
const ts = () => fn || (fn = typeof globalThis < "u" ? globalThis : typeof self < "u" ? self : typeof window < "u" ? window : typeof global < "u" ? global : {});
function Ls(e) {
  if (M(e)) {
    const t = {};
    for (let s = 0; s < e.length; s++) {
      const n = e[s], r = Y(n) ? si(n) : Ls(n);
      if (r)
        for (const i in r)
          t[i] = r[i];
    }
    return t;
  } else if (Y(e) || B(e))
    return e;
}
const kr = /;(?![^(]*\))/g, ei = /:([^]+)/, ti = /"(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*'|\\[^]|\/\*[^]*?\*\//g;
function si(e) {
  const t = {};
  return e.replace(ti, (s) => s.startsWith("/*") ? "" : s).split(kr).forEach((s) => {
    if (s) {
      const n = s.split(ei);
      n.length > 1 && (t[n[0].trim()] = n[1].trim());
    }
  }), t;
}
function Ns(e) {
  let t = "";
  if (Y(e))
    t = e;
  else if (M(e))
    for (let s = 0; s < e.length; s++) {
      const n = Ns(e[s]);
      n && (t += n + " ");
    }
  else if (B(e))
    for (const s in e)
      e[s] && (t += s + " ");
  return t.trim();
}
const ni = "itemscope,allowfullscreen,disablepictureinpicture,disableremoteplayback,formnovalidate,ismap,nomodule,novalidate,playsinline,readonly", ri = /* @__PURE__ */ Ds(ni);
function Vn(e) {
  return !!e || e === "";
}
function ii(e, t, s) {
  if (e.length !== t.length) return !1;
  let n = !0;
  for (let r = 0; n && r < e.length; r++)
    n = ss(e[r], t[r], s);
  return n;
}
function un(e, t, s) {
  if (e.size !== t.size) return !1;
  const n = Array.from(t), r = new Uint8Array(n.length);
  for (const i of e) {
    let l = -1;
    for (let o = 0; o < n.length; o++)
      if (!r[o] && ss(i, n[o], s)) {
        l = o;
        break;
      }
    if (l < 0) return !1;
    r[l] = 1;
  }
  return !0;
}
function li(e, t, s) {
  let n = Xe(e), r = Xe(t);
  if (n || r || (n = Ss(e), r = Ss(t), n || r))
    return n && r ? un(e, t, s) : !1;
  const i = Object.keys(e).length, l = Object.keys(t).length;
  if (i !== l)
    return !1;
  for (const o in e) {
    const f = j(e, o), h = j(t, o);
    if (f && !h || !f && h || !ss(e[o], t[o], s))
      return !1;
  }
  return hn(e) === hn(t);
}
function an(e, t, s, n) {
  s || (s = [/* @__PURE__ */ new Map(), /* @__PURE__ */ new Map()]);
  const [r, i] = s;
  if (r.has(e) || i.has(t))
    return r.get(e) === t && i.get(t) === e;
  r.set(e, t), i.set(t, e);
  const l = n(e, t, s);
  return r.delete(e), i.delete(t), l;
}
function ss(e, t, s) {
  if (e === t) return !0;
  let n = cn(e), r = cn(t);
  return n || r ? n && r ? e.getTime() === t.getTime() : !1 : (n = Ve(e), r = Ve(t), n || r ? e === t : (n = M(e), r = M(t), n || r ? n && r ? an(e, t, s, ii) : !1 : (n = B(e), r = B(t), n || r ? !n || !r ? !1 : an(e, t, s, li) : String(e) === String(t))));
}
function hn(e) {
  return Object.getPrototypeOf(e) === null && e[Symbol.toPrimitive] == null && typeof e.toString != "function" && typeof e.valueOf != "function" ? ot(e) : String(e);
}
/**
* @vue/reactivity v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let Q;
class oi {
  // TODO isolatedDeclarations "__v_skip"
  constructor(t = !1) {
    this.detached = t, this._active = !0, this._on = 0, this.effects = [], this.cleanups = [], this._isPaused = !1, this._warnOnRun = !0, this.__v_skip = !0, !t && Q && (Q.active ? (this.parent = Q, this.index = (Q.scopes || (Q.scopes = [])).push(
      this
    ) - 1) : (this._active = !1, this._warnOnRun = !1));
  }
  get active() {
    return this._active;
  }
  pause() {
    if (this._active) {
      this._isPaused = !0;
      let t, s;
      if (this.scopes) {
        const n = this.scopes.slice();
        for (t = 0, s = n.length; t < s; t++)
          n[t].pause();
      }
      for (t = 0, s = this.effects.length; t < s; t++)
        this.effects[t].pause();
    }
  }
  /**
   * Resumes the effect scope, including all child scopes and effects.
   */
  resume() {
    if (this._active && this._isPaused) {
      this._isPaused = !1;
      let t, s;
      if (this.scopes) {
        const r = this.scopes.slice();
        for (t = 0, s = r.length; t < s; t++)
          r[t].resume();
      }
      const n = this.effects.slice();
      for (t = 0, s = n.length; t < s; t++)
        n[t].resume();
    }
  }
  run(t) {
    if (this._active) {
      const s = Q;
      try {
        return Q = this, t();
      } finally {
        Q = s;
      }
    }
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  on() {
    ++this._on === 1 && (this.prevScope = Q, Q = this);
  }
  /**
   * This should only be called on non-detached scopes
   * @internal
   */
  off() {
    if (this._on > 0 && --this._on === 0) {
      if (Q === this)
        Q = this.prevScope;
      else {
        let t = Q;
        for (; t; ) {
          if (t.prevScope === this) {
            t.prevScope = this.prevScope;
            break;
          }
          t = t.prevScope;
        }
      }
      this.prevScope = void 0;
    }
  }
  stop(t) {
    if (this._active) {
      this._active = !1;
      let s, n;
      for (s = 0, n = this.effects.length; s < n; s++)
        this.effects[s].stop();
      for (this.effects.length = 0, s = 0, n = this.cleanups.length; s < n; s++)
        this.cleanups[s]();
      if (this.cleanups.length = 0, this.scopes) {
        const r = this.scopes.slice();
        for (s = 0, n = r.length; s < n; s++)
          r[s].stop(!0);
        this.scopes.length = 0;
      }
      if (!this.detached && this.parent && !t) {
        const r = this.parent.scopes.pop();
        r && r !== this && (this.parent.scopes[this.index] = r, r.index = this.index);
      }
      this.parent = void 0;
    }
  }
}
function ci() {
  return Q;
}
let W;
const us = /* @__PURE__ */ new WeakSet();
class Bn {
  constructor(t) {
    this.fn = t, this.deps = void 0, this.depsTail = void 0, this.flags = 5, this.next = void 0, this.cleanup = void 0, this.scheduler = void 0, Q && (Q.active ? Q.effects.push(this) : this.flags &= -2);
  }
  pause() {
    this.flags |= 64;
  }
  resume() {
    this.flags & 64 && (this.flags &= -65, us.has(this) && (us.delete(this), this.trigger()));
  }
  /**
   * @internal
   */
  notify() {
    this.flags & 2 && !(this.flags & 32) || this.flags & 8 || Gn(this);
  }
  run() {
    if (!(this.flags & 1))
      return this.fn();
    this.flags |= 2, dn(this), Jn(this);
    const t = W, s = pe;
    W = this, pe = !0;
    try {
      return this.fn();
    } finally {
      Yn(this), W = t, pe = s, this.flags &= -3;
    }
  }
  stop() {
    if (this.flags & 1) {
      for (let t = this.deps; t; t = t.nextDep)
        Us(t);
      this.deps = this.depsTail = void 0, dn(this), this.onStop && this.onStop(), this.flags &= -2;
    }
  }
  trigger() {
    this.flags & 64 ? us.add(this) : this.scheduler ? this.scheduler() : this.runIfDirty();
  }
  /**
   * @internal
   */
  runIfDirty() {
    Ts(this) && this.run();
  }
  get dirty() {
    return Ts(this);
  }
}
let qn = 0, _t, bt;
function Gn(e, t = !1) {
  if (e.flags |= 8, t) {
    e.next = bt, bt = e;
    return;
  }
  e.next = _t, _t = e;
}
function $s() {
  qn++;
}
function Ks() {
  if (--qn > 0)
    return;
  if (bt) {
    let t = bt;
    for (bt = void 0; t; ) {
      const s = t.next;
      t.next = void 0, t.flags &= -9, t = s;
    }
  }
  let e;
  for (; _t; ) {
    let t = _t;
    for (_t = void 0; t; ) {
      const s = t.next;
      if (t.next = void 0, t.flags &= -9, t.flags & 1)
        try {
          t.trigger();
        } catch (n) {
          e || (e = n);
        }
      t = s;
    }
  }
  if (e) throw e;
}
function Jn(e) {
  for (let t = e.deps; t; t = t.nextDep)
    t.version = -1, t.prevActiveLink = t.dep.activeLink, t.dep.activeLink = t;
}
function Yn(e) {
  let t, s = e.depsTail, n = s;
  for (; n; ) {
    const r = n.prevDep;
    n.version === -1 ? (n === s && (s = r), Us(n), fi(n)) : t = n, n.dep.activeLink = n.prevActiveLink, n.prevActiveLink = void 0, n = r;
  }
  e.deps = t, e.depsTail = s;
}
function Ts(e) {
  for (let t = e.deps; t; t = t.nextDep)
    if (t.dep.version !== t.version || t.dep.computed && (zn(t.dep.computed) || t.dep.version !== t.version))
      return !0;
  return !!e._dirty;
}
function zn(e) {
  if (e.flags & 4 && !(e.flags & 16) || (e.flags &= -17, e.globalVersion === Ct) || (e.globalVersion = Ct, !e.isSSR && e.flags & 128 && (!e.deps && !e._dirty || !Ts(e))))
    return;
  e.flags |= 2;
  const t = e.dep, s = W, n = pe;
  W = e, pe = !0;
  try {
    Jn(e);
    const r = e.fn(e._value);
    (t.version === 0 || Ce(r, e._value)) && (e.flags |= 128, e._value = r, t.version++);
  } catch (r) {
    throw t.version++, r;
  } finally {
    W = s, pe = n, Yn(e), e.flags &= -3;
  }
}
function Us(e, t = !1) {
  const { dep: s, prevSub: n, nextSub: r } = e;
  if (n && (n.nextSub = r, e.prevSub = void 0), r && (r.prevSub = n, e.nextSub = void 0), s.subs === e && (s.subs = n, !n && s.computed)) {
    s.computed.flags &= -5;
    for (let i = s.computed.deps; i; i = i.nextDep)
      Us(i, !0);
  }
  !t && !--s.sc && s.map && s.map.delete(s.key);
}
function fi(e) {
  const { prevDep: t, nextDep: s } = e;
  t && (t.nextDep = s, e.prevDep = void 0), s && (s.prevDep = t, e.nextDep = void 0);
}
let pe = !0;
const Xn = [];
function Ae() {
  Xn.push(pe), pe = !1;
}
function Oe() {
  const e = Xn.pop();
  pe = e === void 0 ? !0 : e;
}
function dn(e) {
  const { cleanup: t } = e;
  if (e.cleanup = void 0, t) {
    const s = W;
    W = void 0;
    try {
      t();
    } finally {
      W = s;
    }
  }
}
let Ct = 0;
class ui {
  constructor(t, s) {
    this.sub = t, this.dep = s, this.version = s.version, this.nextDep = this.prevDep = this.nextSub = this.prevSub = this.prevActiveLink = void 0;
  }
}
class Ws {
  // TODO isolatedDeclarations "__v_skip"
  constructor(t) {
    this.computed = t, this.version = 0, this.activeLink = void 0, this.subs = void 0, this.map = void 0, this.key = void 0, this.sc = 0, this.__v_skip = !0;
  }
  track(t) {
    if (!W || !pe || W === this.computed)
      return;
    let s = this.activeLink;
    if (s === void 0 || s.sub !== W)
      s = this.activeLink = new ui(W, this), W.deps ? (s.prevDep = W.depsTail, W.depsTail.nextDep = s, W.depsTail = s) : W.deps = W.depsTail = s, Zn(s);
    else if (s.version === -1 && (s.version = this.version, s.nextDep)) {
      const n = s.nextDep;
      n.prevDep = s.prevDep, s.prevDep && (s.prevDep.nextDep = n), s.prevDep = W.depsTail, s.nextDep = void 0, W.depsTail.nextDep = s, W.depsTail = s, W.deps === s && (W.deps = n);
    }
    return s;
  }
  trigger(t) {
    this.version++, Ct++, this.notify(t);
  }
  notify(t) {
    $s();
    try {
      for (let s = this.subs; s; s = s.prevSub)
        s.sub.notify() && s.sub.dep.notify();
    } finally {
      Ks();
    }
  }
}
function Zn(e) {
  if (e.dep.sc++, e.sub.flags & 4) {
    const t = e.dep.computed;
    if (t && !e.dep.subs) {
      t.flags |= 20;
      for (let n = t.deps; n; n = n.nextDep)
        Zn(n);
    }
    const s = e.dep.subs;
    s !== e && (e.prevSub = s, s && (s.nextSub = e)), e.dep.subs = e;
  }
}
const Cs = /* @__PURE__ */ new WeakMap(), Ze = /* @__PURE__ */ Symbol(
  ""
), ws = /* @__PURE__ */ Symbol(
  ""
), wt = /* @__PURE__ */ Symbol(
  ""
);
function k(e, t, s) {
  if (pe && W) {
    let n = Cs.get(e);
    n || Cs.set(e, n = /* @__PURE__ */ new Map());
    let r = n.get(s);
    r || (n.set(s, r = new Ws()), r.map = n, r.key = s), r.track();
  }
}
function De(e, t, s, n, r, i) {
  const l = Cs.get(e);
  if (!l) {
    Ct++;
    return;
  }
  const o = (f) => {
    f && f.trigger();
  };
  if ($s(), t === "clear")
    l.forEach(o);
  else {
    const f = M(e), h = f && Hs(s);
    if (f && s === "length") {
      const a = Number(n);
      l.forEach((p, T) => {
        (T === "length" || T === wt || !Ve(T) && T >= a) && o(p);
      });
    } else
      switch ((s !== void 0 || l.has(void 0)) && o(l.get(s)), h && o(l.get(wt)), t) {
        case "add":
          f ? h && o(l.get("length")) : (o(l.get(Ze)), Xe(e) && o(l.get(ws)));
          break;
        case "delete":
          f || (o(l.get(Ze)), Xe(e) && o(l.get(ws)));
          break;
        case "set":
          Xe(e) && o(l.get(Ze));
          break;
      }
  }
  Ks();
}
function tt(e) {
  const t = /* @__PURE__ */ L(e);
  return t === e || (k(t, "iterate", wt), /* @__PURE__ */ ge(e)) ? t : /* @__PURE__ */ He(e) ? /* @__PURE__ */ Qe(e) ? t.map((s) => ke(Ie(s))) : t.map(ke) : t.map(Ie);
}
function Vs(e) {
  return k(e = /* @__PURE__ */ L(e), "iterate", wt), e;
}
function xe(e, t) {
  return /* @__PURE__ */ He(e) ? ke(/* @__PURE__ */ Qe(e) ? Ie(t) : t) : Ie(t);
}
const ai = {
  __proto__: null,
  [Symbol.iterator]() {
    return as(this, Symbol.iterator, (e) => xe(this, e));
  },
  concat(...e) {
    return tt(this).concat(
      ...e.map((t) => M(t) ? tt(t) : t)
    );
  },
  entries() {
    return as(this, "entries", (e) => (e[1] = xe(this, e[1]), e));
  },
  every(e, t) {
    return Pe(this, "every", e, t, void 0, arguments);
  },
  filter(e, t) {
    return Pe(
      this,
      "filter",
      e,
      t,
      (s) => s.map((n) => xe(this, n)),
      arguments
    );
  },
  find(e, t) {
    return Pe(
      this,
      "find",
      e,
      t,
      (s) => xe(this, s),
      arguments
    );
  },
  findIndex(e, t) {
    return Pe(this, "findIndex", e, t, void 0, arguments);
  },
  findLast(e, t) {
    return Pe(
      this,
      "findLast",
      e,
      t,
      (s) => xe(this, s),
      arguments
    );
  },
  findLastIndex(e, t) {
    return Pe(this, "findLastIndex", e, t, void 0, arguments);
  },
  // flat, flatMap could benefit from ARRAY_ITERATE but are not straight-forward to implement
  forEach(e, t) {
    return Pe(this, "forEach", e, t, void 0, arguments);
  },
  includes(...e) {
    return hs(this, "includes", e);
  },
  indexOf(...e) {
    return hs(this, "indexOf", e);
  },
  join(e) {
    return tt(this).join(e);
  },
  // keys() iterator only reads `length`, no optimization required
  lastIndexOf(...e) {
    return hs(this, "lastIndexOf", e);
  },
  map(e, t) {
    return Pe(this, "map", e, t, void 0, arguments);
  },
  pop() {
    return at(this, "pop");
  },
  push(...e) {
    return at(this, "push", e);
  },
  reduce(e, ...t) {
    return gn(this, "reduce", e, t);
  },
  reduceRight(e, ...t) {
    return gn(this, "reduceRight", e, t);
  },
  shift() {
    return at(this, "shift");
  },
  // slice could use ARRAY_ITERATE but also seems to beg for range tracking
  some(e, t) {
    return Pe(this, "some", e, t, void 0, arguments);
  },
  splice(...e) {
    return at(this, "splice", e);
  },
  toReversed() {
    return tt(this).toReversed();
  },
  toSorted(e) {
    return tt(this).toSorted(e);
  },
  toSpliced(...e) {
    return tt(this).toSpliced(...e);
  },
  unshift(...e) {
    return at(this, "unshift", e);
  },
  values() {
    return as(this, "values", (e) => xe(this, e));
  }
};
function as(e, t, s) {
  const n = Vs(e), r = n[t], i = r.call(n);
  if (n !== e && !/* @__PURE__ */ ge(e)) {
    if (i[Symbol.toStringTag] === "Array Iterator") {
      const l = Object.create(Object.getPrototypeOf(i));
      return l.next = () => pn(i.next(), s), r !== Qn[t] && Object.defineProperties(l, {
        return: {
          get() {
            const o = i.return;
            return typeof o == "function" ? o.bind(i) : o;
          }
        },
        throw: {
          get() {
            const o = i.throw;
            return typeof o == "function" ? o.bind(i) : o;
          }
        }
      }), l;
    }
    i._next = i.next, i.next = () => pn(i._next(), s);
  }
  return i;
}
function pn(e, t) {
  return e.done || (e.value = t(e.value)), e;
}
const Qn = Array.prototype;
function Pe(e, t, s, n, r, i) {
  const l = Vs(e), o = l !== e && !/* @__PURE__ */ ge(e), f = l[t];
  if (f !== Qn[t]) {
    const p = f.apply(e, i);
    return o ? Ie(p) : p;
  }
  let h = s;
  l !== e && (o ? h = function(p, T) {
    return s.call(this, xe(e, p), T, e);
  } : s.length > 2 && (h = function(p, T) {
    return s.call(this, p, T, e);
  }));
  const a = f.call(l, h, n);
  return o && r ? r(a) : a;
}
function gn(e, t, s, n) {
  const r = Vs(e), i = r !== e && !/* @__PURE__ */ ge(e);
  let l = s, o = !1;
  r !== e && (i ? (o = n.length === 0, l = function(h, a, p) {
    return o && (o = !1, h = xe(e, h)), s.call(this, h, xe(e, a), p, e);
  }) : s.length > 3 && (l = function(h, a, p) {
    return s.call(this, h, a, p, e);
  }));
  const f = r[t](l, ...n);
  return o ? xe(e, f) : f;
}
function hs(e, t, s) {
  const n = /* @__PURE__ */ L(e);
  k(n, "iterate", wt);
  const r = n[t](...s);
  return (r === -1 || r === !1) && /* @__PURE__ */ Js(s[0]) ? (s[0] = /* @__PURE__ */ L(s[0]), n[t](...s)) : r;
}
function at(e, t, s = []) {
  Ae(), $s();
  const n = (/* @__PURE__ */ L(e))[t].apply(e, s);
  return Ks(), Oe(), n;
}
const hi = /* @__PURE__ */ Ds("__proto__,__v_isRef,__isVue"), kn = /* @__PURE__ */ new Set(
  /* @__PURE__ */ Object.getOwnPropertyNames(Symbol).filter((e) => e !== "arguments" && e !== "caller").map((e) => Symbol[e]).filter(Ve)
);
function di(e) {
  Ve(e) || (e = String(e));
  const t = /* @__PURE__ */ L(this);
  return k(t, "has", e), t.hasOwnProperty(e);
}
class er {
  constructor(t = !1, s = !1) {
    this._isReadonly = t, this._isShallow = s;
  }
  get(t, s, n) {
    if (s === "__v_skip") return t.__v_skip;
    const r = this._isReadonly, i = this._isShallow;
    if (s === "__v_isReactive")
      return !r;
    if (s === "__v_isReadonly")
      return r;
    if (s === "__v_isShallow")
      return i;
    if (s === "__v_raw")
      return n === (r ? i ? Ti : rr : i ? nr : sr).get(t) || // receiver is not the reactive proxy, but has the same prototype
      // this means the receiver is a user proxy of the reactive proxy
      Object.getPrototypeOf(t) === Object.getPrototypeOf(n) ? t : void 0;
    const l = M(t);
    if (!r) {
      let f;
      if (l && (f = ai[s]))
        return f;
      if (s === "hasOwnProperty")
        return di;
    }
    const o = Reflect.get(
      t,
      s,
      // if this is a proxy wrapping a ref, return methods using the raw ref
      // as receiver so that we don't have to call `toRaw` on the ref in all
      // its class methods
      /* @__PURE__ */ ee(t) ? t : n
    );
    if ((Ve(s) ? kn.has(s) : hi(s)) || (r || k(t, "get", s), i))
      return o;
    if (/* @__PURE__ */ ee(o)) {
      const f = l && Hs(s) ? o : o.value;
      return r && B(f) ? /* @__PURE__ */ As(f) : f;
    }
    return B(o) ? r ? /* @__PURE__ */ As(o) : /* @__PURE__ */ qs(o) : o;
  }
}
class tr extends er {
  constructor(t = !1) {
    super(!1, t);
  }
  set(t, s, n, r) {
    let i = t[s];
    const l = M(t) && Hs(s);
    if (!this._isShallow) {
      const h = /* @__PURE__ */ He(i);
      if (!/* @__PURE__ */ ge(n) && !/* @__PURE__ */ He(n) && (i = /* @__PURE__ */ L(i), n = /* @__PURE__ */ L(n)), !l && /* @__PURE__ */ ee(i) && !/* @__PURE__ */ ee(n))
        return h || (i.value = n), !0;
    }
    const o = l ? Number(s) < t.length : j(t, s), f = Reflect.set(
      t,
      s,
      n,
      /* @__PURE__ */ ee(t) ? t : r
    );
    return t === /* @__PURE__ */ L(r) && f && (o ? Ce(n, i) && De(t, "set", s, n) : De(t, "add", s, n)), f;
  }
  deleteProperty(t, s) {
    const n = j(t, s);
    t[s];
    const r = Reflect.deleteProperty(t, s);
    return r && n && De(t, "delete", s, void 0), r;
  }
  has(t, s) {
    const n = Reflect.has(t, s);
    return (!Ve(s) || !kn.has(s)) && k(t, "has", s), n;
  }
  ownKeys(t) {
    return k(
      t,
      "iterate",
      M(t) ? "length" : Ze
    ), Reflect.ownKeys(t);
  }
}
class pi extends er {
  constructor(t = !1) {
    super(!0, t);
  }
  set(t, s) {
    return !0;
  }
  deleteProperty(t, s) {
    return !0;
  }
}
const gi = /* @__PURE__ */ new tr(), mi = /* @__PURE__ */ new pi(), _i = /* @__PURE__ */ new tr(!0);
const Es = (e) => e, Nt = (e) => Reflect.getPrototypeOf(e);
function bi(e, t, s) {
  return function(...n) {
    const r = this.__v_raw, i = /* @__PURE__ */ L(r), l = Xe(i), o = e === "entries" || e === Symbol.iterator && l, f = e === "keys" && l, h = r[e](...n), a = s ? Es : t ? ke : Ie;
    return !t && k(
      i,
      "iterate",
      f ? ws : Ze
    ), X(
      // inheriting all iterator properties
      Object.create(h),
      {
        // iterator protocol
        next() {
          const { value: p, done: T } = h.next();
          return T ? { value: p, done: T } : {
            value: o ? [a(p[0]), a(p[1])] : a(p),
            done: T
          };
        }
      }
    );
  };
}
function $t(e) {
  return function(...t) {
    return e === "delete" ? !1 : e === "clear" ? void 0 : this;
  };
}
function yi(e, t) {
  const s = {
    get(r) {
      const i = this.__v_raw, l = /* @__PURE__ */ L(i), o = /* @__PURE__ */ L(r);
      e || (Ce(r, o) && k(l, "get", r), k(l, "get", o));
      const { has: f } = Nt(l), h = t ? Es : e ? ke : Ie;
      if (f.call(l, r))
        return h(i.get(r));
      if (f.call(l, o))
        return h(i.get(o));
      i !== l && i.get(r);
    },
    get size() {
      const r = this.__v_raw;
      return !e && k(/* @__PURE__ */ L(r), "iterate", Ze), r.size;
    },
    has(r) {
      const i = this.__v_raw, l = /* @__PURE__ */ L(i), o = /* @__PURE__ */ L(r);
      return e || (Ce(r, o) && k(l, "has", r), k(l, "has", o)), r === o ? i.has(r) : i.has(r) || i.has(o);
    },
    forEach(r, i) {
      const l = this, o = l.__v_raw, f = /* @__PURE__ */ L(o), h = t ? Es : e ? ke : Ie;
      return !e && k(f, "iterate", Ze), o.forEach((a, p) => r.call(i, h(a), h(p), l));
    }
  };
  return X(
    s,
    e ? {
      add: $t("add"),
      set: $t("set"),
      delete: $t("delete"),
      clear: $t("clear")
    } : {
      add(r) {
        const i = /* @__PURE__ */ L(this), l = Nt(i), o = /* @__PURE__ */ L(r), f = !t && !/* @__PURE__ */ ge(r) && !/* @__PURE__ */ He(r) ? o : r;
        return l.has.call(i, f) || Ce(r, f) && l.has.call(i, r) || Ce(o, f) && l.has.call(i, o) || (i.add(f), De(i, "add", f, f)), this;
      },
      set(r, i) {
        !t && !/* @__PURE__ */ ge(i) && !/* @__PURE__ */ He(i) && (i = /* @__PURE__ */ L(i));
        const l = /* @__PURE__ */ L(this), { has: o, get: f } = Nt(l);
        let h = o.call(l, r);
        h || (r = /* @__PURE__ */ L(r), h = o.call(l, r));
        const a = f.call(l, r);
        return l.set(r, i), h ? Ce(i, a) && De(l, "set", r, i) : De(l, "add", r, i), this;
      },
      delete(r) {
        const i = /* @__PURE__ */ L(this), { has: l, get: o } = Nt(i);
        let f = l.call(i, r);
        f || (r = /* @__PURE__ */ L(r), f = l.call(i, r)), o && o.call(i, r);
        const h = i.delete(r);
        return f && De(i, "delete", r, void 0), h;
      },
      clear() {
        const r = /* @__PURE__ */ L(this), i = r.size !== 0, l = r.clear();
        return i && De(
          r,
          "clear",
          void 0,
          void 0
        ), l;
      }
    }
  ), [
    "keys",
    "values",
    "entries",
    Symbol.iterator
  ].forEach((r) => {
    s[r] = bi(r, e, t);
  }), s;
}
function Bs(e, t) {
  const s = yi(e, t);
  return (n, r, i) => r === "__v_isReactive" ? !e : r === "__v_isReadonly" ? e : r === "__v_isShallow" ? t : r === "__v_raw" ? n : Reflect.get(
    j(s, r) && r in n ? s : n,
    r,
    i
  );
}
const vi = {
  get: /* @__PURE__ */ Bs(!1, !1)
}, xi = {
  get: /* @__PURE__ */ Bs(!1, !0)
}, Si = {
  get: /* @__PURE__ */ Bs(!0, !1)
};
const sr = /* @__PURE__ */ new WeakMap(), nr = /* @__PURE__ */ new WeakMap(), rr = /* @__PURE__ */ new WeakMap(), Ti = /* @__PURE__ */ new WeakMap();
function Ci(e) {
  switch (e) {
    case "Object":
    case "Array":
      return 1;
    case "Map":
    case "Set":
    case "WeakMap":
    case "WeakSet":
      return 2;
    default:
      return 0;
  }
}
// @__NO_SIDE_EFFECTS__
function qs(e) {
  return /* @__PURE__ */ He(e) ? e : Gs(
    e,
    !1,
    gi,
    vi,
    sr
  );
}
// @__NO_SIDE_EFFECTS__
function wi(e) {
  return Gs(
    e,
    !1,
    _i,
    xi,
    nr
  );
}
// @__NO_SIDE_EFFECTS__
function As(e) {
  return Gs(
    e,
    !0,
    mi,
    Si,
    rr
  );
}
function Gs(e, t, s, n, r) {
  if (!B(e) || e.__v_raw && !(t && e.__v_isReactive) || e.__v_skip || !Object.isExtensible(e))
    return e;
  const i = r.get(e);
  if (i)
    return i;
  const l = Ci(Jr(e));
  if (l === 0)
    return e;
  const o = new Proxy(
    e,
    l === 2 ? n : s
  );
  return r.set(e, o), o;
}
// @__NO_SIDE_EFFECTS__
function Qe(e) {
  return /* @__PURE__ */ He(e) ? /* @__PURE__ */ Qe(e.__v_raw) : !!(e && e.__v_isReactive);
}
// @__NO_SIDE_EFFECTS__
function He(e) {
  return !!(e && e.__v_isReadonly);
}
// @__NO_SIDE_EFFECTS__
function ge(e) {
  return !!(e && e.__v_isShallow);
}
// @__NO_SIDE_EFFECTS__
function Js(e) {
  return e ? !!e.__v_raw : !1;
}
// @__NO_SIDE_EFFECTS__
function L(e) {
  const t = e && e.__v_raw;
  return t ? /* @__PURE__ */ L(t) : e;
}
function Ei(e) {
  return !j(e, "__v_skip") && Object.isExtensible(e) && Wn(e, "__v_skip", !0), e;
}
const Ie = (e) => B(e) ? /* @__PURE__ */ qs(e) : e, ke = (e) => B(e) ? /* @__PURE__ */ As(e) : e;
// @__NO_SIDE_EFFECTS__
function ee(e) {
  return e ? e.__v_isRef === !0 : !1;
}
// @__NO_SIDE_EFFECTS__
function ds(e) {
  return Ai(e, !1);
}
function Ai(e, t) {
  return /* @__PURE__ */ ee(e) ? e : new Oi(e, t);
}
class Oi {
  constructor(t, s) {
    this.dep = new Ws(), this.__v_isRef = !0, this.__v_isShallow = !1, this._rawValue = s ? t : /* @__PURE__ */ L(t), this._value = s ? t : Ie(t), this.__v_isShallow = s;
  }
  get value() {
    return this.dep.track(), this._value;
  }
  set value(t) {
    const s = this._rawValue, n = this.__v_isShallow || /* @__PURE__ */ ge(t) || /* @__PURE__ */ He(t);
    t = n ? t : /* @__PURE__ */ L(t), Ce(t, s) && (this._rawValue = t, this._value = n ? t : Ie(t), this.dep.trigger());
  }
}
function Ii(e) {
  return /* @__PURE__ */ ee(e) ? e.value : e;
}
const Mi = {
  get: (e, t, s) => t === "__v_raw" ? e : Ii(Reflect.get(e, t, s)),
  set: (e, t, s, n) => {
    const r = e[t];
    return /* @__PURE__ */ ee(r) && !/* @__PURE__ */ ee(s) ? (r.value = s, !0) : Reflect.set(e, t, s, n);
  }
};
function ir(e) {
  return /* @__PURE__ */ Qe(e) ? e : new Proxy(e, Mi);
}
class Pi {
  constructor(t, s, n) {
    this.fn = t, this.setter = s, this._value = void 0, this.dep = new Ws(this), this.__v_isRef = !0, this.deps = void 0, this.depsTail = void 0, this.flags = 16, this.globalVersion = Ct - 1, this.next = void 0, this.effect = this, this.__v_isReadonly = !s, this.isSSR = n;
  }
  /**
   * @internal
   */
  notify() {
    if (this.flags |= 16, !(this.flags & 8) && // avoid infinite self recursion
    W !== this)
      return Gn(this, !0), !0;
  }
  get value() {
    const t = this.dep.track();
    return zn(this), t && (t.version = this.dep.version), this._value;
  }
  set value(t) {
    this.setter && this.setter(t);
  }
}
// @__NO_SIDE_EFFECTS__
function Ri(e, t, s = !1) {
  let n, r;
  return P(e) ? n = e : (n = e.get, r = e.set), new Pi(n, r, s);
}
const Kt = {}, Bt = /* @__PURE__ */ new WeakMap();
let ze;
function Fi(e, t = !1, s = ze) {
  if (s) {
    let n = Bt.get(s);
    n || Bt.set(s, n = []), n.push(e);
  }
}
function Di(e, t, s = V) {
  const { immediate: n, deep: r, once: i, scheduler: l, augmentJob: o, call: f } = s, h = (A) => r ? A : /* @__PURE__ */ ge(A) || r === !1 || r === 0 ? We(A, 1) : We(A);
  let a, p, T, C, F = !1, O = !1;
  if (/* @__PURE__ */ ee(e) ? (p = () => e.value, F = /* @__PURE__ */ ge(e)) : /* @__PURE__ */ Qe(e) ? (p = () => h(e), F = !0) : M(e) ? (O = !0, F = e.some((A) => /* @__PURE__ */ Qe(A) || /* @__PURE__ */ ge(A)), p = () => e.map((A) => {
    if (/* @__PURE__ */ ee(A))
      return A.value;
    if (/* @__PURE__ */ Qe(A))
      return h(A);
    if (P(A))
      return f ? f(A, 2) : A();
  })) : P(e) ? t ? p = f ? () => f(e, 2) : e : p = () => {
    if (T) {
      Ae();
      try {
        T();
      } finally {
        Oe();
      }
    }
    const A = ze;
    ze = a;
    try {
      return f ? f(e, 3, [C]) : e(C);
    } finally {
      ze = A;
    }
  } : p = Ee, t && r) {
    const A = p, z = r === !0 ? 1 / 0 : r;
    p = () => We(A(), z);
  }
  const q = ci(), R = () => {
    a.stop(), q && q.active && js(q.effects, a);
  };
  if (i && t) {
    const A = t;
    t = (...z) => {
      try {
        return A(...z);
      } finally {
        R();
      }
    };
  }
  let H = O ? new Array(e.length).fill(Kt) : Kt;
  const N = (A) => {
    if (!(!(a.flags & 1) || !a.dirty && !A))
      if (t) {
        const z = a.run();
        if (A || r || F || (O ? z.some(($e, _e) => Ce($e, H[_e])) : Ce(z, H))) {
          const $e = ze;
          Ae();
          try {
            T && T(), ze = a;
            const _e = [
              z,
              // pass undefined as the old value when it's changed for the first time
              H === Kt ? void 0 : O && H[0] === Kt ? [] : H,
              C
            ];
            H = z, f ? f(t, 3, _e) : (
              // @ts-expect-error
              t(..._e)
            );
          } finally {
            ze = $e, Oe();
          }
        }
      } else
        a.run();
  };
  return o && o(N), a = new Bn(p), a.scheduler = l ? () => l(N, !1) : N, C = (A) => Fi(A, !1, a), T = a.onStop = () => {
    const A = Bt.get(a);
    if (A) {
      if (f)
        f(A, 4);
      else
        for (const z of A) z();
      Bt.delete(a);
    }
  }, t ? n ? N(!0) : H = a.run() : l ? l(N.bind(null, !0), !0) : a.run(), R.pause = a.pause.bind(a), R.resume = a.resume.bind(a), R.stop = R, R;
}
function We(e, t = 1 / 0, s) {
  if (t <= 0 || !B(e) || e.__v_skip || (s = s || /* @__PURE__ */ new Map(), (s.get(e) || 0) >= t))
    return e;
  if (s.set(e, t), t--, /* @__PURE__ */ ee(e))
    We(e.value, t, s);
  else if (M(e))
    for (let n = 0; n < e.length; n++)
      We(e[n], t, s);
  else if (Ss(e) || Xe(e))
    e.forEach((n) => {
      We(n, t, s);
    });
  else if (Yr(e)) {
    for (const n in e)
      We(e[n], t, s);
    for (const n of Object.getOwnPropertySymbols(e))
      Object.prototype.propertyIsEnumerable.call(e, n) && We(e[n], t, s);
  }
  return e;
}
/**
* @vue/runtime-core v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
function Pt(e, t, s, n) {
  try {
    return n ? e(...n) : e();
  } catch (r) {
    ns(r, t, s);
  }
}
function me(e, t, s, n) {
  if (P(e)) {
    const r = Pt(e, t, s, n);
    return r && Kn(r) && r.catch((i) => {
      ns(i, t, s, void 0, !0);
    }), r;
  }
  if (M(e)) {
    const r = [];
    for (let i = 0; i < e.length; i++)
      r.push(me(e[i], t, s, n));
    return r;
  }
}
function ns(e, t, s, n = !0, r = !1) {
  const i = t ? t.vnode : null, { errorHandler: l, throwUnhandledErrorInProduction: o } = t && t.appContext.config || V;
  if (t) {
    let f = t.parent;
    const h = t.proxy, a = `https://vuejs.org/error-reference/#runtime-${s}`;
    for (; f; ) {
      const p = f.ec;
      if (p && !f.isUnmounted && // Async failures may outlive stopped scopes whose unmount effects
      // are deferred or discarded by Suspense.
      (!r || f.scope.active)) {
        for (let T = 0; T < p.length; T++)
          if (p[T](e, h, a) === !1)
            return;
      }
      f = f.parent;
    }
    if (l) {
      Ae(), Pt(l, null, 10, [
        e,
        h,
        a
      ]), Oe();
      return;
    }
  }
  ji(e, s, i, n, o);
}
function ji(e, t, s, n = !0, r = !1) {
  if (r)
    throw e;
  console.error(e);
}
const re = [];
let ue = -1;
const Se = [];
let Ue = null, st = 0;
const lr = /* @__PURE__ */ Promise.resolve();
let qt = null;
function Hi(e) {
  const t = qt || lr;
  return e ? t.then(this ? e.bind(this) : e) : t;
}
function Li(e) {
  let t = ue + 1, s = re.length;
  for (; t < s; ) {
    const n = t + s >>> 1, r = re[n], i = Et(r);
    i < e || i === e && r.flags & 2 ? t = n + 1 : s = n;
  }
  return t;
}
function Ys(e) {
  if (!(e.flags & 1)) {
    const t = Et(e), s = re[re.length - 1];
    !s || // fast path when the job id is larger than the tail
    !(e.flags & 2) && t >= Et(s) ? re.push(e) : re.splice(Li(t), 0, e), e.flags |= 1, or();
  }
}
function or() {
  qt || (qt = lr.then(ur));
}
function Ni(e) {
  if (!M(e))
    Ue && e.id === -1 ? Ue.splice(st + 1, 0, e) : e.flags & 1 || (Se.push(e), e.flags |= 1);
  else
    for (let t = 0; t < e.length; t++)
      Se.push(e[t]);
  or();
}
function cr(e, t, s, n = ue + 1) {
  for (; n < re.length; n++) {
    const r = re[n];
    if (r && r.flags & 2) {
      if (e && r.id !== e.uid || t !== void 0 && !(r.id >= t))
        continue;
      re.splice(n, 1), n = e ? n - 1 : ue, r.flags & 4 && (r.flags &= -2), r(), r.flags & 4 || (r.flags &= -2);
    }
  }
}
function fr(e, t, s = 0) {
  if (Se.length) {
    let n = Se, r = 0;
    if (t) {
      n = [];
      for (let l = 0; l < Se.length; l++) {
        const o = Se[l];
        (o.i !== void 0 ? !o.i || o.i.uid < s : t.has(o)) ? Se[r++] = o : n.push(o);
      }
    }
    const i = [...new Set(n)].sort((l, o) => Et(l) - Et(o));
    if (Se.length = r, Ue) {
      for (let l = 0; l < i.length; l++)
        Ue.push(i[l]);
      return;
    }
    for (Ue = i, st = 0; st < Ue.length; st++) {
      const l = Ue[st];
      l.flags & 4 && (l.flags &= -2), l.flags & 8 || l(), l.flags &= -2;
    }
    Ue = null, st = 0;
  }
}
let ps = !1;
function $i(e, t) {
  if (ps) {
    e();
    return;
  }
  const s = t === void 0 ? void 0 : new Set(Se);
  e(), ps = !0;
  try {
    cr(void 0, t), fr(void 0, s, t);
  } finally {
    ps = !1;
  }
}
const Et = (e) => e.id == null ? e.flags & 2 ? -1 : 1 / 0 : e.id;
function ur(e) {
  try {
    for (ue = 0; ue < re.length; ue++) {
      const t = re[ue];
      t && !(t.flags & 8) && (t.flags & 4 && (t.flags &= -2), Pt(
        t,
        t.i,
        t.i ? 15 : 14
      ), t.flags & 4 || (t.flags &= -2));
    }
  } finally {
    for (; ue < re.length; ue++) {
      const t = re[ue];
      t && (t.flags &= -2);
    }
    ue = -1, re.length = 0, fr(), qt = null, (re.length || Se.length) && ur();
  }
}
let we = null, ar = null;
function Gt(e) {
  const t = we;
  return we = e, ar = e && e.type.__scopeId || null, t;
}
function Ki(e, t = we, s) {
  if (!t || e._n)
    return e;
  const n = (...r) => {
    n._d && zt(-1);
    const i = Gt(t), l = it.length;
    let o;
    try {
      o = e(...r);
    } finally {
      for (let f = it.length; f > l; f--) Rl();
      Gt(i), n._d && zt(1);
    }
    return o;
  };
  return n._n = !0, n._c = !0, n._d = !0, n;
}
function Je(e, t, s, n) {
  let r = e;
  if (n === "beforeMount")
    e._mount = e;
  else if (n === "beforeUpdate") {
    const o = t && t._mount;
    o && (o._latest = e, e._mount = o);
  } else if (n === "mounted") {
    const o = e._latest;
    e._mount = e._latest = void 0, o && (r = o, o._mount = void 0);
  }
  const i = r.dirs, l = t && t.dirs;
  for (let o = 0; o < i.length; o++) {
    let f = i[o];
    l ? f.oldValue = l[o].value : n === "mounted" && f.oldValue !== void 0 && (f = X({}, f, { oldValue: void 0 }));
    let h = f.dir[n];
    h && (Ae(), me(h, s, 8, [
      e.el,
      f,
      r,
      t
    ]), Oe());
  }
}
function Ui(e, t) {
  if (ie) {
    let s = ie.provides;
    const n = ie.parent && ie.parent.provides;
    n === s && (s = ie.provides = Object.create(n)), s[e] = t;
  }
}
function Wt(e, t, s = !1) {
  const n = Ul();
  if (n || rt) {
    let r = rt ? rt._context.provides : n ? n.parent == null || n.ce ? n.vnode.appContext && n.vnode.appContext.provides : n.parent.provides : void 0;
    if (r && e in r)
      return r[e];
    if (arguments.length > 1)
      return s && P(t) ? t.call(n && n.proxy) : t;
  }
}
const Wi = /* @__PURE__ */ Symbol.for("v-scx"), Vi = () => Wt(Wi);
function gs(e, t, s) {
  return hr(e, t, s);
}
function hr(e, t, s = V) {
  const { immediate: n, deep: r, flush: i, once: l } = s, o = X({}, s), f = t && n || !t && i !== "post";
  let h;
  if (Mt) {
    if (i === "sync") {
      const C = Vi();
      h = C.__watcherHandles || (C.__watcherHandles = []);
    } else if (!f) {
      const C = () => {
      };
      return C.stop = Ee, C.resume = Ee, C.pause = Ee, C;
    }
  }
  const a = ie;
  o.call = (C, F, O) => me(C, a, F, O);
  let p = !1;
  i === "post" ? o.scheduler = (C) => {
    C.i = a, ne(C, a && a.suspense);
  } : i !== "sync" && (p = !0, o.scheduler = (C, F) => {
    F ? C() : Ys(C);
  }), o.augmentJob = (C) => {
    t && (C.flags |= 4), p && (C.flags |= 2, a && (C.id = a.uid, C.i = a));
  };
  const T = Di(e, t, o);
  return Mt && (h ? h.push(T) : f && T()), T;
}
function Bi(e, t, s) {
  const n = this.proxy, r = Y(e) ? e.includes(".") ? dr(n, e) : () => n[e] : e.bind(n, n);
  let i;
  P(t) ? i = t : (i = t.handler, s = t);
  const l = Rt(this), o = hr(r, i.bind(n), s);
  return l(), o;
}
function dr(e, t) {
  const s = t.split(".");
  return () => {
    let n = e;
    for (let r = 0; r < s.length && n; r++)
      n = n[s[r]];
    return n;
  };
}
const qi = /* @__PURE__ */ Symbol("_vte"), rs = (e) => e.__isTeleport, ms = /* @__PURE__ */ Symbol("_leaveCb");
function Gi(e) {
  let t = e[0];
  if (e.length > 1) {
    for (const s of e)
      if (s.type !== Le) {
        t = s;
        break;
      }
  }
  return t;
}
function pr(e) {
  if (!zs(e))
    return rs(e.type) && e.children ? Gi(e.children) : e;
  if (e.component)
    return e.component.subTree;
  const { shapeFlag: t, children: s } = e;
  if (s) {
    if (t & 16)
      return s[0];
    if (t & 32 && P(s.default))
      return s.default();
  }
}
function yt(e, t) {
  if (e.shapeFlag & 6 && e.component) {
    e.transition = t;
    const s = e.component.subTree;
    yt(
      rs(s.type) && pr(s) || s,
      t
    );
  } else if (e.shapeFlag & 128) {
    const s = e.suspense;
    if (s) {
      const n = s.isHydrating ? s.pendingBranch : s.activeBranch;
      n && yt(n, t.clone(n));
    } else
      e.ssContent.transition = t.clone(e.ssContent), e.ssFallback.transition = t.clone(e.ssFallback);
  } else if (e.transition = t, e.type === ae && M(e.children)) {
    const s = Tr(e.children, !1);
    s && yt(s, t);
  }
}
function Os(e) {
  if (e.component)
    return Os(e.component.subTree);
  if (e.type === ae) {
    const t = M(e.children) && Tr(e.children, !1);
    return t ? Os(t) : void 0;
  }
  if (e.type !== Le)
    return e;
}
function gr(e) {
  e.ids = [e.ids[0] + e.ids[2]++ + "-", 0, 0];
}
function mn(e, t) {
  let s;
  return !!((s = Object.getOwnPropertyDescriptor(e, t)) && !s.configurable);
}
const Jt = /* @__PURE__ */ new WeakMap();
function vt(e, t, s, n, r = !1) {
  if (M(e)) {
    e.forEach(
      (O, q) => vt(
        O,
        t && (M(t) ? t[q] : t),
        s,
        n,
        r
      )
    );
    return;
  }
  if (xt(n) && !r) {
    n.shapeFlag & 512 && n.type.__asyncResolved && n.component.subTree.component && vt(e, t, s, n.component.subTree);
    return;
  }
  const i = n.shapeFlag & 4 ? ks(n.component) : n.el, l = r ? null : i, { i: o, r: f } = e, h = t && t.r, a = o.refs === V ? o.refs = {} : o.refs, p = o.setupState, T = /* @__PURE__ */ L(p), C = p === V ? $n : (O) => mn(a, O) ? !1 : j(T, O), F = (O, q) => !(q && mn(a, q));
  if (h != null && h !== f) {
    if (_n(t), Y(h))
      a[h] = null, C(h) && (p[h] = null);
    else if (/* @__PURE__ */ ee(h)) {
      const O = t;
      F(h, O.k) && (h.value = null), O.k && (a[O.k] = null);
    }
  }
  if (P(f))
    Pt(f, o, 12, [l, a]);
  else {
    const O = Y(f), q = /* @__PURE__ */ ee(f);
    if (O || q) {
      const R = () => {
        if (e.f) {
          const H = O ? C(f) ? p[f] : a[f] : F() || !e.k ? f.value : a[e.k];
          if (r)
            M(H) && js(H, i);
          else if (M(H))
            H.includes(i) || H.push(i);
          else if (O)
            a[f] = [i], C(f) && (p[f] = a[f]);
          else {
            const N = [i];
            F(f, e.k) && (f.value = N), e.k && (a[e.k] = N);
          }
        } else O ? (a[f] = l, C(f) && (p[f] = l)) : q && (F(f, e.k) && (f.value = l), e.k && (a[e.k] = l));
      };
      if (l) {
        const H = () => {
          R(), Jt.delete(e);
        };
        H.id = -1, Jt.set(e, H), ne(H, s);
      } else
        _n(e), R();
    }
  }
}
function _n(e) {
  const t = Jt.get(e);
  t && (t.flags |= 8, Jt.delete(e));
}
ts().requestIdleCallback;
ts().cancelIdleCallback;
const xt = (e) => !!e.type.__asyncLoader, zs = (e) => e.type.__isKeepAlive;
function Ji(e, t) {
  mr(e, "a", t);
}
function Yi(e, t) {
  mr(e, "da", t);
}
function mr(e, t, s = ie) {
  const n = e.__wdc || (e.__wdc = () => {
    let r = s;
    for (; r; ) {
      if (r.isDeactivated)
        return;
      r = r.parent;
    }
    return e();
  });
  if (At(t, n, s), s) {
    let r = s.parent;
    for (; r && r.parent; )
      zs(r.parent.vnode) && zi(n, t, s, r), r = r.parent;
  }
}
function zi(e, t, s, n) {
  const r = At(
    t,
    e,
    n,
    !0
    /* prepend */
  ), i = At(
    "um",
    () => js(n[t], r),
    s
  );
  i.flags = 16;
}
function At(e, t, s = ie, n = !1) {
  if (s) {
    const r = s[e] || (s[e] = []), i = t.__weh || (t.__weh = (...l) => {
      Ae();
      const o = Rt(s), f = me(t, s, e, l);
      return o(), Oe(), f;
    });
    return n ? r.unshift(i) : r.push(i), i;
  }
}
const Ne = (e) => (t, s = ie) => {
  (!Mt || e === "sp") && At(e, (...n) => t(...n), s);
}, Xi = Ne("bm"), _r = Ne("m"), Zi = Ne(
  "bu"
), Qi = Ne("u"), br = Ne(
  "bum"
), ki = Ne("um"), el = Ne(
  "sp"
), tl = Ne("rtg"), sl = Ne("rtc");
function nl(e, t = ie) {
  At("ec", e, t);
}
const rl = /* @__PURE__ */ Symbol.for("v-ndc"), Is = (e) => e ? Nr(e) ? ks(e) : Is(e.parent) : null, St = (
  // Move PURE marker to new line to workaround compiler discarding it
  // due to type annotation
  /* @__PURE__ */ X(/* @__PURE__ */ Object.create(null), {
    $: (e) => e,
    $el: (e) => e.vnode.el,
    $data: (e) => e.data,
    $props: (e) => e.props,
    $attrs: (e) => e.attrs,
    $slots: (e) => e.slots,
    $refs: (e) => e.refs,
    $parent: (e) => Is(e.parent),
    $root: (e) => Is(e.root),
    $host: (e) => e.ce,
    $emit: (e) => e.emit,
    $options: (e) => vr(e),
    $forceUpdate: (e) => e.f || (e.f = () => {
      Ys(e.update);
    }),
    $nextTick: (e) => e.n || (e.n = Hi.bind(e.proxy)),
    $watch: (e) => Bi.bind(e)
  })
), _s = (e, t) => e !== V && !e.__isScriptSetup && j(e, t), il = {
  get({ _: e }, t) {
    if (t === "__v_skip")
      return !0;
    const { ctx: s, setupState: n, data: r, props: i, accessCache: l, type: o, appContext: f } = e;
    if (t[0] !== "$") {
      const T = l[t];
      if (T !== void 0)
        switch (T) {
          case 1:
            return n[t];
          case 2:
            return r[t];
          case 4:
            return s[t];
          case 3:
            return i[t];
        }
      else {
        if (_s(n, t))
          return l[t] = 1, n[t];
        if (r !== V && j(r, t))
          return l[t] = 2, r[t];
        if (j(i, t))
          return l[t] = 3, i[t];
        if (s !== V && j(s, t))
          return l[t] = 4, s[t];
        Ms && (l[t] = 0);
      }
    }
    const h = St[t];
    let a, p;
    if (h)
      return t === "$attrs" && k(e.attrs, "get", ""), h(e);
    if (
      // css module (injected by vue-loader)
      (a = o.__cssModules) && (a = a[t])
    )
      return a;
    if (s !== V && j(s, t))
      return l[t] = 4, s[t];
    if (
      // global properties
      p = f.config.globalProperties, j(p, t)
    )
      return p[t];
  },
  set({ _: e }, t, s) {
    const { data: n, setupState: r, ctx: i } = e;
    return _s(r, t) ? (r[t] = s, !0) : n !== V && j(n, t) ? (n[t] = s, !0) : j(e.props, t) || t[0] === "$" && t.slice(1) in e ? !1 : (i[t] = s, !0);
  },
  has({
    _: { data: e, setupState: t, accessCache: s, ctx: n, appContext: r, props: i, type: l }
  }, o) {
    let f;
    return !!(s[o] || e !== V && o[0] !== "$" && j(e, o) || _s(t, o) || j(i, o) || j(n, o) || j(St, o) || j(r.config.globalProperties, o) || (f = l.__cssModules) && f[o]);
  },
  defineProperty(e, t, s) {
    return s.get != null ? e._.accessCache[t] = 0 : j(s, "value") && this.set(e, t, s.value, null), Reflect.defineProperty(e, t, s);
  }
};
function bn(e) {
  return M(e) ? e.reduce(
    (t, s) => (t[s] = null, t),
    {}
  ) : e;
}
let Ms = !0;
function ll(e) {
  const t = vr(e), s = e.proxy, n = e.ctx;
  Ms = !1, t.beforeCreate && yn(t.beforeCreate, e, "bc");
  const {
    // state
    data: r,
    computed: i,
    methods: l,
    watch: o,
    provide: f,
    inject: h,
    // lifecycle
    created: a,
    beforeMount: p,
    mounted: T,
    beforeUpdate: C,
    updated: F,
    activated: O,
    deactivated: q,
    beforeDestroy: R,
    beforeUnmount: H,
    destroyed: N,
    unmounted: A,
    render: z,
    renderTracked: $e,
    renderTriggered: _e,
    errorCaptured: Ke,
    serverPrefetch: Ft,
    // public API
    expose: Be,
    inheritAttrs: ct,
    // assets
    components: Dt,
    directives: jt,
    filters: os
  } = t;
  if (h && ol(h, n, null), l)
    for (const G in l) {
      const U = l[G];
      P(U) && (n[G] = U.bind(s));
    }
  if (r) {
    const G = r.call(s, s);
    B(G) && (e.data = /* @__PURE__ */ qs(G));
  }
  if (Ms = !0, i)
    for (const G in i) {
      const U = i[G], qe = P(U) ? U.bind(s, s) : P(U.get) ? U.get.bind(s, s) : Ee, Ht = !P(U) && P(U.set) ? U.set.bind(s) : Ee, Ge = Jl({
        get: qe,
        set: Ht
      });
      Object.defineProperty(n, G, {
        enumerable: !0,
        configurable: !0,
        get: () => Ge.value,
        set: (ce) => Ge.value = ce
      });
    }
  if (o)
    for (const G in o)
      yr(o[G], n, s, G);
  if (f) {
    const G = P(f) ? f.call(s) : f;
    Reflect.ownKeys(G).forEach((U) => {
      Ui(U, G[U]);
    });
  }
  a && yn(a, e, "c");
  function te(G, U) {
    M(U) ? U.forEach((qe) => G(qe.bind(s))) : U && G(U.bind(s));
  }
  if (te(Xi, p), te(_r, T), te(Zi, C), te(Qi, F), te(Ji, O), te(Yi, q), te(nl, Ke), te(sl, $e), te(tl, _e), te(br, H), te(ki, A), te(el, Ft), M(Be))
    if (Be.length) {
      const G = e.exposed || (e.exposed = {});
      Be.forEach((U) => {
        Object.defineProperty(G, U, {
          get: () => s[U],
          set: (qe) => s[U] = qe,
          enumerable: !0
        });
      });
    } else e.exposed || (e.exposed = {});
  z && e.render === Ee && (e.render = z), ct != null && (e.inheritAttrs = ct), Dt && (e.components = Dt), jt && (e.directives = jt), Ft && gr(e);
}
function ol(e, t, s = Ee) {
  M(e) && (e = Ps(e));
  for (const n in e) {
    const r = e[n];
    let i;
    B(r) ? "default" in r ? i = Wt(
      r.from || n,
      r.default,
      !0
    ) : i = Wt(r.from || n) : i = Wt(r), /* @__PURE__ */ ee(i) ? Object.defineProperty(t, n, {
      enumerable: !0,
      configurable: !0,
      get: () => i.value,
      set: (l) => i.value = l
    }) : t[n] = i;
  }
}
function yn(e, t, s) {
  me(
    M(e) ? e.map((n) => n.bind(t.proxy)) : e.bind(t.proxy),
    t,
    s
  );
}
function yr(e, t, s, n) {
  let r = n.includes(".") ? dr(s, n) : () => s[n];
  if (Y(e)) {
    const i = t[e];
    P(i) && gs(r, i);
  } else if (P(e))
    gs(r, e.bind(s));
  else if (B(e))
    if (M(e))
      e.forEach((i) => yr(i, t, s, n));
    else {
      const i = P(e.handler) ? e.handler.bind(s) : t[e.handler];
      P(i) && gs(r, i, e);
    }
}
function vr(e) {
  const t = e.type, { mixins: s, extends: n } = t, {
    mixins: r,
    optionsCache: i,
    config: { optionMergeStrategies: l }
  } = e.appContext, o = i.get(t);
  let f;
  return o ? f = o : !r.length && !s && !n ? f = t : (f = {}, r.length && r.forEach(
    (h) => Yt(f, h, l, !0)
  ), Yt(f, t, l)), B(t) && i.set(t, f), f;
}
function Yt(e, t, s, n = !1) {
  const { mixins: r, extends: i } = t;
  i && Yt(e, i, s, !0), r && r.forEach(
    (l) => Yt(e, l, s, !0)
  );
  for (const l in t)
    if (!(n && l === "expose")) {
      const o = cl[l] || s && s[l];
      e[l] = o ? o(e[l], t[l]) : t[l];
    }
  return e;
}
const cl = {
  data: vn,
  props: xn,
  emits: xn,
  // objects
  methods: pt,
  computed: pt,
  // lifecycle
  beforeCreate: se,
  created: se,
  beforeMount: se,
  mounted: se,
  beforeUpdate: se,
  updated: se,
  beforeDestroy: se,
  beforeUnmount: se,
  destroyed: se,
  unmounted: se,
  activated: se,
  deactivated: se,
  errorCaptured: se,
  serverPrefetch: se,
  // assets
  components: pt,
  directives: pt,
  // watch
  watch: ul,
  // provide / inject
  provide: vn,
  inject: fl
};
function vn(e, t) {
  return t ? e ? function() {
    return X(
      P(e) ? e.call(this, this) : e,
      P(t) ? t.call(this, this) : t
    );
  } : t : e;
}
function fl(e, t) {
  return pt(Ps(e), Ps(t));
}
function Ps(e) {
  if (M(e)) {
    const t = {};
    for (let s = 0; s < e.length; s++)
      t[e[s]] = e[s];
    return t;
  }
  return e;
}
function se(e, t) {
  return e ? [...new Set([].concat(e, t))] : t;
}
function pt(e, t) {
  return e ? X(/* @__PURE__ */ Object.create(null), e, t) : t;
}
function xn(e, t) {
  return e ? M(e) && M(t) ? [.../* @__PURE__ */ new Set([...e, ...t])] : X(
    /* @__PURE__ */ Object.create(null),
    bn(e),
    bn(t ?? {})
  ) : t;
}
function ul(e, t) {
  if (!e) return t;
  if (!t) return e;
  const s = X(/* @__PURE__ */ Object.create(null), e);
  for (const n in t)
    s[n] = se(e[n], t[n]);
  return s;
}
function xr() {
  return {
    app: null,
    config: {
      isNativeTag: $n,
      performance: !1,
      globalProperties: {},
      optionMergeStrategies: {},
      errorHandler: void 0,
      warnHandler: void 0,
      compilerOptions: {}
    },
    mixins: [],
    components: {},
    directives: {},
    provides: /* @__PURE__ */ Object.create(null),
    optionsCache: /* @__PURE__ */ new WeakMap(),
    propsCache: /* @__PURE__ */ new WeakMap(),
    emitsCache: /* @__PURE__ */ new WeakMap()
  };
}
let al = 0;
function hl(e, t) {
  return function(n, r = null) {
    P(n) || (n = X({}, n)), r != null && !B(r) && (r = null);
    const i = xr(), l = /* @__PURE__ */ new WeakSet(), o = [];
    let f = !1;
    const h = i.app = {
      _uid: al++,
      _component: n,
      _props: r,
      _container: null,
      _context: i,
      _instance: null,
      version: Yl,
      get config() {
        return i.config;
      },
      set config(a) {
      },
      use(a, ...p) {
        return l.has(a) || (a && P(a.install) ? (l.add(a), a.install(h, ...p)) : P(a) && (l.add(a), a(h, ...p))), h;
      },
      mixin(a) {
        return i.mixins.includes(a) || i.mixins.push(a), h;
      },
      component(a, p) {
        return p ? (i.components[a] = p, h) : i.components[a];
      },
      directive(a, p) {
        return p ? (i.directives[a] = p, h) : i.directives[a];
      },
      mount(a, p, T) {
        if (!f) {
          const C = h._ceVNode || he(n, r);
          return C.appContext = i, T === !0 ? T = "svg" : T === !1 && (T = void 0), e(C, a, T), f = !0, h._container = a, a.__vue_app__ = h, ks(C.component);
        }
      },
      onUnmount(a) {
        o.push(a);
      },
      unmount() {
        f && (me(
          o,
          h._instance,
          16
        ), e(null, h._container), delete h._container.__vue_app__);
      },
      provide(a, p) {
        return i.provides[a] = p, h;
      },
      runWithContext(a) {
        const p = rt;
        rt = h;
        try {
          return a();
        } finally {
          rt = p;
        }
      }
    };
    return h;
  };
}
let rt = null;
const dl = (e, t) => t === "modelValue" || t === "model-value" ? e.modelModifiers : e[`${t}Modifiers`] || e[`${de(t)}Modifiers`] || e[`${et(t)}Modifiers`];
function pl(e, t, ...s) {
  if (e.isUnmounted) return;
  const n = e.vnode.props || V;
  let r = s;
  const i = t.startsWith("update:"), l = i && dl(n, t.slice(7));
  l && (l.trim && (r = s.map((a) => Y(a) ? a.trim() : a)), l.number && (r = r.map(Qr)));
  let o, f = n[o = cs(t)] || // also try camelCase event handler (#2249)
  n[o = cs(de(t))];
  !f && i && (f = n[o = cs(et(t))]), f && me(
    f,
    e,
    6,
    r
  );
  const h = n[o + "Once"];
  if (h) {
    if (!e.emitted)
      e.emitted = {};
    else if (e.emitted[o])
      return;
    e.emitted[o] = !0, me(
      h,
      e,
      6,
      r
    );
  }
}
const gl = /* @__PURE__ */ new WeakMap();
function Sr(e, t, s = !1) {
  const n = s ? gl : t.emitsCache, r = n.get(e);
  if (r !== void 0)
    return r;
  const i = e.emits;
  let l = {}, o = !1;
  if (!P(e)) {
    const f = (h) => {
      const a = Sr(h, t, !0);
      a && (o = !0, X(l, a));
    };
    !s && t.mixins.length && t.mixins.forEach(f), e.extends && f(e.extends), e.mixins && e.mixins.forEach(f);
  }
  return !i && !o ? (B(e) && n.set(e, null), null) : (M(i) ? i.forEach((f) => l[f] = null) : X(l, i), B(e) && n.set(e, l), l);
}
function is(e, t) {
  return !e || !Qt(t) ? !1 : (t = t.slice(2), t = t === "Once" ? t : t.replace(/Once$/, ""), j(e, t[0].toLowerCase() + t.slice(1)) || j(e, et(t)) || j(e, t));
}
function Sn(e) {
  const {
    type: t,
    vnode: s,
    proxy: n,
    withProxy: r,
    propsOptions: [i],
    slots: l,
    attrs: o,
    emit: f,
    render: h,
    renderCache: a,
    props: p,
    data: T,
    setupState: C,
    ctx: F,
    inheritAttrs: O
  } = e, q = Gt(e);
  let R, H;
  try {
    if (s.shapeFlag & 4) {
      const A = r || n, z = A;
      R = Te(
        h.call(
          z,
          A,
          a,
          p,
          C,
          T,
          F
        )
      ), H = o;
    } else {
      const A = t;
      R = Te(
        A.length > 1 ? A(
          p,
          { attrs: o, slots: l, emit: f }
        ) : A(
          p,
          null
        )
      ), H = t.props ? o : ml(o);
    }
  } catch (A) {
    it.length = 0, ns(A, e, 1), R = he(Le);
  }
  let N = R;
  if (H && O !== !1) {
    const A = Object.keys(H), { shapeFlag: z } = N;
    A.length && z & 7 && (i && A.some(kt) && (H = _l(
      H,
      i
    )), N = lt(N, H, !1, !0));
  }
  if (s.dirs && (N = lt(N, null, !1, !0), N.dirs = N.dirs ? N.dirs.concat(s.dirs) : s.dirs), s.transition) {
    const A = rs(N.type) && pr(N) || N;
    yt(A, s.transition);
  }
  return R = N, Gt(q), R;
}
function Tr(e, t = !0) {
  let s;
  for (let n = 0; n < e.length; n++) {
    const r = e[n];
    if (Ot(r)) {
      if (r.type !== Le || r.children === "v-if") {
        if (s)
          return;
        s = r;
      }
    } else
      return;
  }
  return s;
}
const ml = (e) => {
  let t;
  for (const s in e)
    (s === "class" || s === "style" || Qt(s)) && ((t || (t = {}))[s] = e[s]);
  return t;
}, _l = (e, t) => {
  const s = {};
  for (const n in e)
    (!kt(n) || !(n.slice(9) in t)) && (s[n] = e[n]);
  return s;
};
function bl(e, t, s) {
  const { props: n, children: r, component: i } = e, { props: l, children: o, patchFlag: f } = t, h = i.emitsOptions;
  if (t.dirs || t.transition)
    return !0;
  if (s && f >= 0) {
    if (f & 1024)
      return !0;
    if (f & 16)
      return n ? Tn(n, l, h) : !!l;
    if (f & 8) {
      const a = t.dynamicProps;
      for (let p = 0; p < a.length; p++) {
        const T = a[p];
        if (Cr(l, n, T) && !is(h, T))
          return !0;
      }
    }
  } else
    return (r || o) && (!o || !o.$stable) ? !0 : n === l ? !1 : n ? l ? Tn(n, l, h) : !0 : !!l;
  return !1;
}
function Tn(e, t, s) {
  const n = Object.keys(t);
  if (n.length !== Object.keys(e).length)
    return !0;
  for (let r = 0; r < n.length; r++) {
    const i = n[r];
    if (!j(e, i) || Cr(t, e, i) && !is(s, i))
      return !0;
  }
  return !1;
}
function Cr(e, t, s) {
  const n = e[s], r = t[s];
  return s === "style" && B(n) && B(r) ? !ss(n, r) : n !== r;
}
function yl({ vnode: e, parent: t, suspense: s }, n) {
  for (; t; ) {
    const r = t.subTree;
    if (r.suspense && r.suspense.activeBranch === e && (r.suspense.vnode.el = r.el = n, e = r), r === e)
      (e = t.vnode).el = n, t = t.parent;
    else
      break;
  }
  s && s.activeBranch === e && (s.vnode.el = n);
}
const wr = {}, Er = () => Object.create(wr), Ar = (e) => Object.getPrototypeOf(e) === wr;
function vl(e, t, s, n = !1) {
  const r = {}, i = Er();
  e.propsDefaults = /* @__PURE__ */ Object.create(null), Or(e, t, r, i);
  for (const l in e.propsOptions[0])
    l in r || (r[l] = void 0);
  s ? e.props = n ? r : /* @__PURE__ */ wi(r) : e.type.props ? e.props = r : e.props = i, e.attrs = i;
}
function xl(e, t, s, n) {
  const {
    props: r,
    attrs: i,
    vnode: { patchFlag: l }
  } = e, o = /* @__PURE__ */ L(r), [f] = e.propsOptions;
  let h = !1;
  if (
    // always force full diff in dev
    // - #1942 if hmr is enabled with sfc component
    // - vite#872 non-sfc component used by sfc component
    (n || l > 0) && !(l & 16)
  ) {
    if (l & 8) {
      const a = e.vnode.dynamicProps;
      for (let p = 0; p < a.length; p++) {
        let T = a[p];
        if (is(e.emitsOptions, T))
          continue;
        const C = t[T];
        if (f)
          if (j(i, T))
            C !== i[T] && (i[T] = C, h = !0);
          else {
            const F = de(T);
            r[F] = Rs(
              f,
              o,
              F,
              C,
              e,
              !1
            );
          }
        else
          C !== i[T] && (i[T] = C, h = !0);
      }
    }
  } else {
    Or(e, t, r, i) && (h = !0);
    let a;
    for (const p in o)
      (!t || // for camelCase
      !j(t, p) && // it's possible the original props was passed in as kebab-case
      // and converted to camelCase (#955)
      ((a = et(p)) === p || !j(t, a))) && (f ? s && // for camelCase
      (s[p] !== void 0 || // for kebab-case
      s[a] !== void 0) && (r[p] = Rs(
        f,
        o,
        p,
        void 0,
        e,
        !0
      )) : delete r[p]);
    if (i !== o)
      for (const p in i)
        (!t || !j(t, p)) && (delete i[p], h = !0);
  }
  h && De(e.attrs, "set", "");
}
function Or(e, t, s, n) {
  const [r, i] = e.propsOptions;
  let l = !1, o;
  if (t)
    for (let f in t) {
      if (mt(f))
        continue;
      const h = t[f];
      let a;
      r && j(r, a = de(f)) ? !i || !i.includes(a) ? s[a] = h : (o || (o = {}))[a] = h : is(e.emitsOptions, f) || (!(f in n) || h !== n[f]) && (n[f] = h, l = !0);
    }
  if (i) {
    const f = /* @__PURE__ */ L(s), h = o || V;
    for (let a = 0; a < i.length; a++) {
      const p = i[a];
      s[p] = Rs(
        r,
        f,
        p,
        h[p],
        e,
        !j(h, p)
      );
    }
  }
  return l;
}
function Rs(e, t, s, n, r, i) {
  const l = e[s];
  if (l != null) {
    const o = j(l, "default");
    if (o && n === void 0) {
      const f = l.default;
      if (l.type !== Function && !l.skipFactory && P(f)) {
        const { propsDefaults: h } = r;
        if (s in h)
          n = h[s];
        else {
          const a = Rt(r);
          n = h[s] = f.call(
            null,
            t
          ), a();
        }
      } else
        n = f;
      r.ce && r.ce._setProp(s, n);
    }
    l[
      0
      /* shouldCast */
    ] && (i && !o ? n = !1 : l[
      1
      /* shouldCastTrue */
    ] && (n === "" || n === et(s)) && (n = !0));
  }
  return n;
}
const Sl = /* @__PURE__ */ new WeakMap();
function Ir(e, t, s = !1) {
  const n = s ? Sl : t.propsCache, r = n.get(e);
  if (r)
    return r;
  const i = e.props, l = {}, o = [];
  let f = !1;
  if (!P(e)) {
    const a = (p) => {
      f = !0;
      const [T, C] = Ir(p, t, !0);
      X(l, T), C && o.push(...C);
    };
    !s && t.mixins.length && t.mixins.forEach(a), e.extends && a(e.extends), e.mixins && e.mixins.forEach(a);
  }
  if (!i && !f)
    return B(e) && n.set(e, nt), nt;
  if (M(i))
    for (let a = 0; a < i.length; a++) {
      const p = de(i[a]);
      Cn(p) && (l[p] = V);
    }
  else if (i)
    for (const a in i) {
      const p = de(a);
      if (Cn(p)) {
        const T = i[a], C = l[p] = M(T) || P(T) ? { type: T } : X({}, T), F = C.type;
        let O = !1, q = !0;
        if (M(F))
          for (let R = 0; R < F.length; ++R) {
            const H = F[R], N = P(H) && H.name;
            if (N === "Boolean") {
              O = !0;
              break;
            } else N === "String" && (q = !1);
          }
        else
          O = P(F) && F.name === "Boolean";
        C[
          0
          /* shouldCast */
        ] = O, C[
          1
          /* shouldCastTrue */
        ] = q, (O || j(C, "default")) && o.push(p);
      }
    }
  const h = [l, o];
  return B(e) && n.set(e, h), h;
}
function Cn(e) {
  return e[0] !== "$" && !mt(e);
}
const Xs = (e) => e === "_" || e === "_ctx" || e === "$stable", Zs = (e) => M(e) ? e.map(Te) : [Te(e)], Tl = (e, t, s) => {
  if (t._n)
    return t;
  const n = Ki((...r) => Zs(t(...r)), s);
  return n._c = !1, n;
}, Mr = (e, t, s) => {
  const n = e._ctx;
  for (const r in e) {
    if (Xs(r)) continue;
    const i = e[r];
    if (P(i))
      t[r] = Tl(r, i, n);
    else if (i != null) {
      const l = Zs(i);
      t[r] = () => l;
    }
  }
}, Pr = (e, t) => {
  const s = Zs(t);
  e.slots.default = () => s;
}, Rr = (e, t, s) => {
  for (const n in t)
    (s || !Xs(n)) && (e[n] = t[n]);
}, Cl = (e, t, s) => {
  const n = e.slots = Er();
  if (e.vnode.shapeFlag & 32) {
    const r = t._;
    r ? (Rr(n, t, s), s && Wn(n, "_", r, !0)) : Mr(t, n);
  } else t && Pr(e, t);
}, wl = (e, t, s) => {
  const { vnode: n, slots: r } = e;
  let i = !0, l = V;
  if (n.shapeFlag & 32) {
    const o = t._;
    o ? s && o === 1 ? i = !1 : Rr(r, t, s) : (i = !t.$stable, Mr(t, r)), l = t;
  } else t && (Pr(e, t), l = { default: 1 });
  if (i)
    for (const o in r)
      !Xs(o) && l[o] == null && delete r[o];
}, ne = Pl;
function El(e) {
  return Al(e);
}
function Al(e, t) {
  const s = ts();
  s.__VUE__ = !0;
  const {
    insert: n,
    remove: r,
    patchProp: i,
    createElement: l,
    createText: o,
    createComment: f,
    setText: h,
    setElementText: a,
    parentNode: p,
    nextSibling: T,
    setScopeId: C = Ee,
    insertStaticContent: F
  } = e, O = (c, u, d, b = null, g = null, _ = null, x = void 0, v = null, y = !!u.dynamicChildren) => {
    if (c === u)
      return;
    c && !ht(c, u) && (b = Lt(c), ce(c, g, _, !0), c = null), u.patchFlag === -2 && (y = !1, u.dynamicChildren = null), u.dynamicChildren && c && c.dynamicChildren && c.dynamicChildren.hasOnce && (u.dynamicChildren === nt && (u.dynamicChildren = []), u.dynamicChildren.hasOnce = !0);
    const { type: m, ref: w, shapeFlag: S } = u;
    switch (m) {
      case ls:
        q(c, u, d, b);
        break;
      case Le:
        R(c, u, d, b);
        break;
      case ys:
        c == null && H(u, d, b, x);
        break;
      case ae:
        Dt(
          c,
          u,
          d,
          b,
          g,
          _,
          x,
          v,
          y
        );
        break;
      default:
        S & 1 ? z(
          c,
          u,
          d,
          b,
          g,
          _,
          x,
          v,
          y
        ) : S & 6 ? jt(
          c,
          u,
          d,
          b,
          g,
          _,
          x,
          v,
          y
        ) : (S & 64 || S & 128) && m.process(
          c,
          u,
          d,
          b,
          g,
          _,
          x,
          v,
          y,
          ut
        );
    }
    w != null && g ? vt(w, c && c.ref, _, u || c, !u) : w == null && c && c.ref != null && vt(c.ref, null, _, c, !0);
  }, q = (c, u, d, b) => {
    if (c == null)
      n(
        u.el = o(u.children),
        d,
        b
      );
    else {
      const g = u.el = c.el;
      u.children !== c.children && h(g, u.children);
    }
  }, R = (c, u, d, b) => {
    c == null ? n(
      u.el = f(u.children || ""),
      d,
      b
    ) : u.el = c.el;
  }, H = (c, u, d, b) => {
    [c.el, c.anchor] = F(
      c.children,
      u,
      d,
      b,
      c.el,
      c.anchor
    );
  }, N = ({ el: c, anchor: u }, d, b) => {
    let g;
    for (; c && c !== u; )
      g = T(c), n(c, d, b), c = g;
    n(u, d, b);
  }, A = ({ el: c, anchor: u }) => {
    let d;
    for (; c && c !== u; )
      d = T(c), r(c), c = d;
    r(u);
  }, z = (c, u, d, b, g, _, x, v, y) => {
    if (u.type === "svg" ? x = "svg" : u.type === "math" && (x = "mathml"), c == null)
      $e(
        u,
        d,
        b,
        g,
        _,
        x,
        v,
        y
      );
    else {
      const m = c.el && c.el._isVueCE ? c.el : null;
      try {
        m && m._beginPatch(), Ft(
          c,
          u,
          g,
          _,
          x,
          v,
          y
        );
      } finally {
        m && m._endPatch();
      }
    }
  }, $e = (c, u, d, b, g, _, x, v) => {
    let y, m;
    const { props: w, shapeFlag: S, transition: E, dirs: I } = c;
    if (y = c.el = l(
      c.type,
      _,
      w && w.is,
      w
    ), S & 8 ? a(y, c.children) : S & 16 && Ke(
      c.children,
      y,
      null,
      b,
      g,
      bs(c, _),
      x,
      v
    ), I && Je(c, null, b, "created"), _e(y, c, c.scopeId, x, b), w) {
      for (const K in w)
        K !== "value" && !mt(K) && i(y, K, null, w[K], _, b);
      "value" in w && i(y, "value", null, w.value, _), (m = w.onVnodeBeforeMount) && ve(m, b, c);
    }
    I && Je(c, null, b, "beforeMount");
    const D = Ol(g, E);
    D ? E.beforeEnter(y) : E && !E.persisted && (y[Ml] = !0), n(y, u, d), ((m = w && w.onVnodeMounted) || D || I) && ne(() => {
      try {
        m && ve(m, b, c), D && E.enter(y), I && Je(c, null, b, "mounted");
      } finally {
      }
    }, g);
  }, _e = (c, u, d, b, g) => {
    if (d && C(c, d), b)
      for (let _ = 0; _ < b.length; _++)
        C(c, b[_]);
    if (g) {
      let _ = g.subTree;
      if (u === _ || jr(_.type) && (_.ssContent === u || _.ssFallback === u)) {
        const x = g.vnode;
        _e(
          c,
          x,
          x.scopeId,
          x.slotScopeIds,
          g.parent
        );
      }
    }
  }, Ke = (c, u, d, b, g, _, x, v, y = 0) => {
    for (let m = y; m < c.length; m++) {
      const w = c[m] = v ? Fe(c[m]) : Te(c[m]);
      O(
        null,
        w,
        u,
        d,
        b,
        g,
        _,
        x,
        v
      );
    }
  }, Ft = (c, u, d, b, g, _, x) => {
    const v = u.el = c.el;
    let { patchFlag: y, dynamicChildren: m, dirs: w } = u;
    y |= c.patchFlag & 16;
    const S = c.props || V, E = u.props || V;
    let I;
    if (d && Ye(d, !1), (I = E.onVnodeBeforeUpdate) && ve(I, d, u, c), w && Je(u, c, d, "beforeUpdate"), d && Ye(d, !0), // #6385 the old vnode may be a user-wrapped non-isomorphic block
    // Force full diff when block metadata is unstable.
    m && (!c.dynamicChildren || c.dynamicChildren.length !== m.length) && (y = 0, x = !1, m = null), (S.innerHTML && E.innerHTML == null || S.textContent && E.textContent == null) && a(v, ""), m ? Be(
      c.dynamicChildren,
      m,
      v,
      d,
      b,
      bs(u, g),
      _
    ) : x || U(
      c,
      u,
      v,
      null,
      d,
      b,
      bs(u, g),
      _,
      !1
    ), y > 0) {
      if (y & 16)
        ct(v, S, E, d, g);
      else if (y & 2 && S.class !== E.class && i(v, "class", null, E.class, g), y & 4 && i(v, "style", S.style, E.style, g), y & 8) {
        const D = u.dynamicProps;
        for (let K = 0; K < D.length; K++) {
          const $ = D[K], J = S[$], Z = E[$];
          (Z !== J || $ === "value") && i(v, $, J, Z, g, d);
        }
      }
      y & 1 && c.children !== u.children && a(v, u.children);
    } else !x && m == null && ct(v, S, E, d, g);
    ((I = E.onVnodeUpdated) || w) && ne(() => {
      I && ve(I, d, u, c), w && Je(u, c, d, "updated");
    }, b);
  }, Be = (c, u, d, b, g, _, x) => {
    for (let v = 0; v < u.length; v++) {
      const y = c[v], m = u[v], w = y.el || Tt(y), S = (
        // oldVNode may be an errored async setup() component inside Suspense
        // which will not have a mounted element
        w && // - In the case of a Fragment, we need to provide the actual parent
        // of the Fragment itself so it can move its children.
        (y.type === ae || // - In the case of different nodes, there is going to be a replacement
        // which also requires the correct parent container
        !ht(y, m) || // - In the case of a component, it could contain anything.
        y.shapeFlag & 198) ? p(w) : (
          // In other cases, the parent container is not actually used so we
          // just pass the block element here to avoid a DOM parentNode call.
          d
        )
      );
      O(
        y,
        m,
        S,
        null,
        b,
        g,
        _,
        x,
        !0
      );
    }
  }, ct = (c, u, d, b, g) => {
    if (u !== d) {
      if (u !== V)
        for (const _ in u)
          !mt(_) && !(_ in d) && i(
            c,
            _,
            u[_],
            null,
            g,
            b
          );
      for (const _ in d) {
        if (mt(_)) continue;
        const x = d[_], v = u[_];
        x !== v && _ !== "value" && i(c, _, v, x, g, b);
      }
      "value" in d && i(c, "value", u.value, d.value, g);
    }
  }, Dt = (c, u, d, b, g, _, x, v, y) => {
    const m = u.el = c ? c.el : o(""), w = u.anchor = c ? c.anchor : o("");
    let { patchFlag: S, dynamicChildren: E, slotScopeIds: I } = u;
    I && (v = v ? v.concat(I) : I), c == null ? (n(m, d, b), n(w, d, b), Ke(
      // #10007
      // such fragment like `<></>` will be compiled into
      // a fragment which doesn't have a children.
      // In this case fallback to an empty array
      u.children || [],
      d,
      w,
      g,
      _,
      x,
      v,
      y
    )) : S > 0 && S & 64 && E && // #2715 the previous fragment could've been a BAILed one as a result
    // of renderSlot() with no valid children
    c.dynamicChildren && c.dynamicChildren.length === E.length ? (Be(
      c.dynamicChildren,
      E,
      d,
      g,
      _,
      x,
      v
    ), // #2080 if the stable fragment has a key, it's a <template v-for> that may
    //  get moved around. Make sure all root level vnodes inherit el.
    // #2134 or if it's a component root, it may also get moved around
    // as the component is being moved.
    (u.key != null || g && u === g.subTree) && Fr(
      c,
      u,
      !0
      /* shallow */
    )) : U(
      c,
      u,
      d,
      w,
      g,
      _,
      x,
      v,
      y
    );
  }, jt = (c, u, d, b, g, _, x, v, y) => {
    u.slotScopeIds = v, c == null ? u.shapeFlag & 512 ? g.ctx.activate(
      u,
      d,
      b,
      x,
      y
    ) : os(
      u,
      d,
      b,
      g,
      _,
      x,
      y
    ) : en(c, u, y);
  }, os = (c, u, d, b, g, _, x) => {
    const v = c.component = Kl(
      c,
      b,
      g
    );
    if (zs(c) && (v.ctx.renderer = ut), Wl(v, !1, x), v.asyncDep) {
      if (g && g.registerDep(
        v,
        te,
        x,
        _
      ), !c.el) {
        const y = v.subTree = he(Le);
        R(null, y, u, d), c.placeholder = y.el;
      }
    } else
      te(
        v,
        c,
        u,
        d,
        g,
        _,
        x
      );
  }, en = (c, u, d) => {
    const b = u.component = c.component;
    if (bl(c, u, d))
      if (b.asyncDep && !b.asyncResolved) {
        u.el = c.el, u.placeholder = c.placeholder, G(b, u, d);
        return;
      } else
        b.next = u, b.update();
    else
      u.el = c.el, u.placeholder = c.placeholder, b.vnode = u;
  }, te = (c, u, d, b, g, _, x) => {
    const v = () => {
      if (c.isMounted) {
        let { next: S, bu: E, u: I, parent: D, vnode: K } = c;
        {
          const be = Dr(c);
          if (be) {
            S && (S.el = K.el, G(c, S, x)), be.asyncDep.then(() => {
              const Me = () => {
                c.job.flags & 8 || (g && g.pendingBranch ? ne(Me, g) : m());
              };
              Me.flags = 48, ne(Me, g);
            });
            return;
          }
        }
        let $ = S, J;
        Ye(c, !1), S ? (S.el = K.el, G(c, S, x)) : S = K, E && fs(E), (J = S.props && S.props.onVnodeBeforeUpdate) && ve(J, D, S, K), Ye(c, !0);
        const Z = Sn(c), fe = c.subTree;
        c.subTree = Z, O(
          fe,
          Z,
          // parent may have changed if it's in a teleport. a root that is a
          // pending async component only has its placeholder comment
          p(
            fe.el || Tt(fe)
          ),
          // anchor may have changed if it's in a fragment
          Lt(fe),
          c,
          g,
          _
        ), S.el = Z.el, $ === null && yl(c, Z.el), I && ne(I, g), (J = S.props && S.props.onVnodeUpdated) && ne(
          () => ve(J, D, S, K),
          g
        );
      } else {
        let S;
        const { el: E, props: I } = u, { bm: D, m: K, parent: $, root: J, type: Z } = c, fe = xt(u);
        Ye(c, !1), D && fs(D), !fe && (S = I && I.onVnodeBeforeMount) && ve(S, $, u), Ye(c, !0);
        {
          J.ce && J.ce._hasShadowRoot() && J.ce._injectChildStyle(
            Z,
            c.parent ? c.parent.type : void 0
          );
          const be = c.subTree = Sn(c);
          O(
            null,
            be,
            d,
            b,
            c,
            g,
            _
          ), u.el = be.el;
        }
        if (K && ne(K, g), !fe && (S = I && I.onVnodeMounted)) {
          const be = u;
          ne(
            () => ve(S, $, be),
            g
          );
        }
        (u.shapeFlag & 256 || $ && xt($.vnode) && $.vnode.shapeFlag & 256) && c.a && ne(c.a, g), c.isMounted = !0, u = d = b = null;
      }
    };
    c.scope.on();
    const y = c.effect = new Bn(v);
    c.scope.off();
    const m = c.update = y.run.bind(y), w = c.job = y.runIfDirty.bind(y);
    w.i = c, w.id = c.uid, y.scheduler = () => Ys(w), Ye(c, !0), m();
  }, G = (c, u, d) => {
    u.component = c;
    const b = c.vnode.props;
    c.vnode = u, c.next = null, xl(c, u.props, b, d), wl(c, u.children, d), Ae(), cr(c), Oe();
  }, U = (c, u, d, b, g, _, x, v, y = !1) => {
    const m = c && c.children, w = c ? c.shapeFlag : 0, S = u.children, { patchFlag: E, shapeFlag: I } = u;
    if (E > 0) {
      if (E & 128) {
        Ht(
          m,
          S,
          d,
          b,
          g,
          _,
          x,
          v,
          y
        );
        return;
      } else if (E & 256) {
        qe(
          m,
          S,
          d,
          b,
          g,
          _,
          x,
          v,
          y
        );
        return;
      }
    }
    I & 8 ? (w & 16 && ft(m, g, _), S !== m && a(d, S)) : w & 16 ? I & 16 ? Ht(
      m,
      S,
      d,
      b,
      g,
      _,
      x,
      v,
      y
    ) : ft(m, g, _, !0) : (w & 8 && a(d, ""), I & 16 && Ke(
      S,
      d,
      b,
      g,
      _,
      x,
      v,
      y
    ));
  }, qe = (c, u, d, b, g, _, x, v, y) => {
    c = c || nt, u = u || nt;
    const m = c.length, w = u.length, S = Math.min(m, w);
    let E;
    for (E = 0; E < S; E++) {
      const I = u[E] = y ? Fe(u[E]) : Te(u[E]);
      O(
        c[E],
        I,
        d,
        null,
        g,
        _,
        x,
        v,
        y
      );
    }
    m > w ? ft(
      c,
      g,
      _,
      !0,
      !1,
      S
    ) : Ke(
      u,
      d,
      b,
      g,
      _,
      x,
      v,
      y,
      S
    );
  }, Ht = (c, u, d, b, g, _, x, v, y) => {
    let m = 0;
    const w = u.length;
    let S = c.length - 1, E = w - 1;
    for (; m <= S && m <= E; ) {
      const I = c[m], D = u[m] = y ? Fe(u[m]) : Te(u[m]);
      if (ht(I, D))
        O(
          I,
          D,
          d,
          null,
          g,
          _,
          x,
          v,
          y
        );
      else
        break;
      m++;
    }
    for (; m <= S && m <= E; ) {
      const I = c[S], D = u[E] = y ? Fe(u[E]) : Te(u[E]);
      if (ht(I, D))
        O(
          I,
          D,
          d,
          null,
          g,
          _,
          x,
          v,
          y
        );
      else
        break;
      S--, E--;
    }
    if (m > S) {
      if (m <= E) {
        const I = E + 1, D = I < w ? u[I].el : b;
        for (; m <= E; )
          O(
            null,
            u[m] = y ? Fe(u[m]) : Te(u[m]),
            d,
            D,
            g,
            _,
            x,
            v,
            y
          ), m++;
      }
    } else if (m > E)
      for (; m <= S; )
        ce(c[m], g, _, !0), m++;
    else {
      const I = m, D = m, K = /* @__PURE__ */ new Map();
      for (m = D; m <= E; m++) {
        const le = u[m] = y ? Fe(u[m]) : Te(u[m]);
        le.key != null && K.set(le.key, m);
      }
      let $, J = 0;
      const Z = E - D + 1;
      let fe = !1, be = 0;
      const Me = new Array(Z);
      for (m = 0; m < Z; m++) Me[m] = 0;
      for (m = I; m <= S; m++) {
        const le = c[m];
        if (J >= Z) {
          ce(le, g, _, !0);
          continue;
        }
        let ye;
        if (le.key != null)
          ye = K.get(le.key);
        else
          for ($ = D; $ <= E; $++)
            if (Me[$ - D] === 0 && ht(le, u[$])) {
              ye = $;
              break;
            }
        ye === void 0 ? ce(le, g, _, !0) : (Me[ye - D] = m + 1, ye >= be ? be = ye : fe = !0, O(
          le,
          u[ye],
          d,
          null,
          g,
          _,
          x,
          v,
          y
        ), J++);
      }
      const rn = fe ? Il(Me) : nt;
      for ($ = rn.length - 1, m = Z - 1; m >= 0; m--) {
        const le = D + m, ye = u[le], ln = u[le + 1], on = le + 1 < w ? (
          // #13559, #14173 fallback to el placeholder for unresolved async component
          ln.el || Tt(ln)
        ) : b;
        Me[m] === 0 ? O(
          null,
          ye,
          d,
          on,
          g,
          _,
          x,
          v,
          y
        ) : fe && ($ < 0 || m !== rn[$] ? Ge(ye, d, on, 2) : $--);
      }
    }
  }, Ge = (c, u, d, b, g = null) => {
    const { el: _, type: x, transition: v, children: y, shapeFlag: m } = c;
    if (m & 6) {
      Ge(c.component.subTree, u, d, b);
      return;
    }
    if (m & 128) {
      c.suspense.move(u, d, b);
      return;
    }
    if (m & 64) {
      x.move(c, u, d, ut);
      return;
    }
    if (x === ae) {
      n(_, u, d);
      for (let S = 0; S < y.length; S++)
        Ge(y[S], u, d, b);
      n(c.anchor, u, d);
      return;
    }
    if (x === ys) {
      N(c, u, d);
      return;
    }
    if (b !== 2 && m & 1 && v)
      if (b === 0)
        v.persisted && !_[ms] ? n(_, u, d) : (v.beforeEnter(_), n(_, u, d), ne(() => v.enter(_), g));
      else {
        const { leave: S, delayLeave: E, afterLeave: I } = v, D = () => {
          c.ctx.isUnmounted ? r(_) : n(_, u, d);
        }, K = () => {
          const $ = _._isLeaving || !!_[ms];
          _._isLeaving && _[ms](
            !0
            /* cancelled */
          ), v.persisted && !$ ? D() : S(_, () => {
            D(), I && I();
          });
        };
        E ? E(_, D, K) : K();
      }
    else
      n(_, u, d);
  }, ce = (c, u, d, b = !1, g = !1) => {
    const {
      type: _,
      props: x,
      ref: v,
      children: y,
      dynamicChildren: m,
      shapeFlag: w,
      patchFlag: S,
      dirs: E,
      cacheIndex: I,
      memo: D
    } = c;
    if ((S === -2 || m && m.hasOnce) && (g = !1), v != null && (Ae(), vt(v, null, d, c, !0), Oe()), I != null && (!c.ctx || c.ctx === u) && (u.renderCache[I] = void 0), w & 256 && u.ctx.deactivate(c))
      return;
    const K = w & 1 && E, $ = !xt(c);
    let J;
    if ($ && (J = x && x.onVnodeBeforeUnmount) && ve(J, u, c), w & 6)
      Wr(c.component, d, b);
    else {
      if (w & 128) {
        c.suspense.unmount(d, b);
        return;
      }
      K && Je(c, null, u, "beforeUnmount"), w & 64 ? c.type.remove(
        c,
        u,
        d,
        ut,
        b
      ) : m && // #5154
      // when v-once is used inside a block, setBlockTracking(-1) marks the
      // parent block with hasOnce: true
      // so that it doesn't take the fast path during unmount - otherwise
      // components nested in v-once are never unmounted.
      !m.hasOnce && // #1153: fast path should not be taken for non-stable (v-for) fragments
      (_ !== ae || S > 0 && S & 64) ? ft(
        m,
        u,
        d,
        !1,
        !0
      ) : (_ === ae && S & 384 || !g && w & 16) && ft(y, u, d), b && tn(c);
    }
    const Z = D != null && I == null;
    ($ && (J = x && x.onVnodeUnmounted) || K || Z) && ne(() => {
      J && ve(J, u, c), K && Je(c, null, u, "unmounted"), Z && (c.el = null);
    }, d);
  }, tn = (c) => {
    const { type: u, el: d, anchor: b, transition: g } = c, _ = u === ae;
    if (_ && !g) {
      sn(d, b);
      return;
    }
    if (u === ys) {
      A(c), g && !g.persisted && g.afterLeave && g.afterLeave();
      return;
    }
    const x = _ ? Os(c) : c, v = () => {
      _ ? p(d) && sn(d, b) : r(d), g && !g.persisted && g.afterLeave && g.afterLeave();
    };
    if (x && x.shapeFlag & 1 && g && !g.persisted) {
      const { leave: y, delayLeave: m } = g, w = x.el, S = () => y(w, v);
      m ? m(w, v, S) : S();
    } else
      v();
  }, sn = (c, u) => {
    let d;
    for (; c !== u; )
      d = T(c), r(c), c = d;
    r(u);
  }, Wr = (c, u, d) => {
    const { bum: b, scope: g, job: _, subTree: x, um: v, m: y, a: m } = c;
    wn(y), wn(m), b && fs(b), g.stop(), _ ? (_.flags |= 8, ce(x, c, u, d)) : x && (x.transition = c.vnode.transition, ce(x, c, u, d)), v && ne(v, u);
    const w = () => {
      c.isUnmounted = !0;
    };
    w.flags = 16, ne(w, u);
  }, ft = (c, u, d, b = !1, g = !1, _ = 0) => {
    for (let x = _; x < c.length; x++)
      ce(c[x], u, d, b, g);
  }, Lt = (c) => {
    if (c.shapeFlag & 6)
      return Lt(c.component.subTree);
    if (c.shapeFlag & 128)
      return c.suspense.next();
    const u = T(c.anchor || c.el), d = u && u[qi];
    return d ? T(d) : u;
  }, nn = (c, u, d) => {
    const b = c && u._vnode ? void 0 : c && c.component ? c.component.uid : $l();
    $i(() => {
      c == null ? u._vnode && ce(u._vnode, null, null, !0) : O(
        u._vnode || null,
        c,
        u,
        null,
        null,
        null,
        d
      ), u._vnode = c;
    }, b);
  }, ut = {
    p: O,
    um: ce,
    m: Ge,
    r: tn,
    mt: os,
    mc: Ke,
    pc: U,
    pbc: Be,
    n: Lt,
    o: e
  };
  return {
    render: nn,
    hydrate: void 0,
    createApp: hl(nn)
  };
}
function bs({ type: e, props: t }, s) {
  return s === "svg" && e === "foreignObject" || s === "mathml" && e === "annotation-xml" && t && t.encoding && t.encoding.includes("html") ? void 0 : s;
}
function Ye({ effect: e, job: t }, s) {
  s ? (e.flags |= 32, t.flags |= 4) : (e.flags &= -33, t.flags &= -5);
}
function Ol(e, t) {
  return (!e || e && !e.pendingBranch) && t && !t.persisted;
}
function Fr(e, t, s = !1) {
  const n = e.children, r = t.children;
  if (M(n) && M(r))
    for (let i = 0; i < n.length; i++) {
      const l = n[i];
      let o = r[i];
      o.shapeFlag & 1 && !o.dynamicChildren && ((o.patchFlag <= 0 || o.patchFlag === 32) && (o = r[i] = Fe(r[i]), o.el = l.el), !s && o.patchFlag !== -2 && Fr(l, o)), o.type === ls && (o.patchFlag === -1 && (o = r[i] = Fe(o)), o.el = l.el), o.type === Le && !o.el && (o.el = l.el);
    }
}
function Il(e) {
  const t = e.slice(), s = [0];
  let n, r, i, l, o;
  const f = e.length;
  for (n = 0; n < f; n++) {
    const h = e[n];
    if (h !== 0) {
      if (r = s[s.length - 1], e[r] < h) {
        t[n] = r, s.push(n);
        continue;
      }
      for (i = 0, l = s.length - 1; i < l; )
        o = i + l >> 1, e[s[o]] < h ? i = o + 1 : l = o;
      h < e[s[i]] && (i > 0 && (t[n] = s[i - 1]), s[i] = n);
    }
  }
  for (i = s.length, l = s[i - 1]; i-- > 0; )
    s[i] = l, l = t[l];
  return s;
}
function Dr(e) {
  const t = e.subTree.component;
  if (t)
    return t.asyncDep && !t.asyncResolved ? t : Dr(t);
}
function wn(e) {
  if (e)
    for (let t = 0; t < e.length; t++)
      e[t].flags |= 8;
}
function Tt(e) {
  if (e.placeholder)
    return e.placeholder;
  const t = e.component;
  if (t)
    return Tt(t.subTree);
  const s = e.suspense;
  return s && s.activeBranch ? Tt(s.activeBranch) : null;
}
const jr = (e) => e.__isSuspense, Ml = /* @__PURE__ */ Symbol("_deferredEnter");
function Pl(e, t) {
  t && t.pendingBranch ? M(e) ? t.effects.push(...e) : t.effects.push(e) : Ni(e);
}
const ae = /* @__PURE__ */ Symbol.for("v-fgt"), ls = /* @__PURE__ */ Symbol.for("v-txt"), Le = /* @__PURE__ */ Symbol.for("v-cmt"), ys = /* @__PURE__ */ Symbol.for("v-stc"), it = [];
let je = null;
function Rl() {
  it.pop(), je = it[it.length - 1] || null;
}
let Qs = 1;
function zt(e, t = !1) {
  Qs += e, e < 0 && je && t && (je.hasOnce = !0);
}
function Ot(e) {
  return e ? e.__v_isVNode === !0 : !1;
}
function ht(e, t) {
  return e.type === t.type && e.key === t.key;
}
const Hr = ({ key: e }) => e ?? null, Vt = ({
  ref: e,
  ref_key: t,
  ref_for: s
}) => (typeof e == "number" && (e = "" + e), e != null ? Y(e) || /* @__PURE__ */ ee(e) || P(e) ? { i: we, r: e, k: t, f: !!s } : e : null);
function Fl(e, t = null, s = null, n = 0, r = null, i = e === ae ? 0 : 1, l = !1, o = !1) {
  const f = {
    __v_isVNode: !0,
    __v_skip: !0,
    type: e,
    props: t,
    key: t && Hr(t),
    ref: t && Vt(t),
    scopeId: ar,
    slotScopeIds: null,
    children: s,
    component: null,
    suspense: null,
    ssContent: null,
    ssFallback: null,
    dirs: null,
    transition: null,
    el: null,
    anchor: null,
    target: null,
    targetStart: null,
    targetAnchor: null,
    staticCount: 0,
    shapeFlag: i,
    patchFlag: n,
    dynamicProps: r,
    dynamicChildren: null,
    appContext: null,
    ctx: we
  };
  return o ? (Xt(f, s), i & 128 && e.normalize(f)) : s && (f.shapeFlag |= Y(s) ? 8 : 16), Qs > 0 && // avoid a block node from tracking itself
  !l && // has current parent block
  je && // presence of a patch flag indicates this node needs patching on updates.
  // component nodes also should always be patched, because even if the
  // component doesn't need to update, it needs to persist the instance on to
  // the next vnode so that it can be properly unmounted later.
  (f.patchFlag > 0 || i & 6) && // the EVENTS flag is only for hydration and if it is the only flag, the
  // vnode should not be considered dynamic due to handler caching.
  f.patchFlag !== 32 && je.push(f), f;
}
const he = Dl;
function Dl(e, t = null, s = null, n = 0, r = null, i = !1) {
  if ((!e || e === rl) && (e = Le), Ot(e)) {
    const o = lt(
      e,
      t,
      !0
      /* mergeRef: true */
    );
    return s && Xt(o, s), Qs > 0 && !i && je && (o.shapeFlag & 6 ? je[je.indexOf(e)] = o : je.push(o)), o.patchFlag = -2, o;
  }
  if (Gl(e) && (e = e.__vccOpts), t) {
    t = jl(t);
    let { class: o, style: f } = t;
    o && !Y(o) && (t.class = Ns(o)), B(f) && (/* @__PURE__ */ Js(f) && !M(f) && (f = X({}, f)), t.style = Ls(f));
  }
  const l = Y(e) ? 1 : jr(e) ? 128 : rs(e) ? 64 : B(e) ? 4 : P(e) ? 2 : 0;
  return Fl(
    e,
    t,
    s,
    n,
    r,
    l,
    i,
    !0
  );
}
function jl(e) {
  return e ? /* @__PURE__ */ Js(e) ? X({}, e) : Ar(e) ? X({}, e[Kr] || e) : e : null;
}
function lt(e, t, s = !1, n = !1) {
  const { props: r, ref: i, patchFlag: l, children: o, transition: f } = e, h = t ? Ll(r || {}, t) : r, a = {
    __v_isVNode: !0,
    __v_skip: !0,
    type: e.type,
    props: h,
    key: h && Hr(h),
    ref: t && t.ref ? (
      // #2078 in the case of <component :is="vnode" ref="extra"/>
      // if the vnode itself already has a ref, cloneVNode will need to merge
      // the refs so the single vnode can be set on multiple refs
      s && i ? M(i) ? i.concat(Vt(t)) : [i, Vt(t)] : Vt(t)
    ) : i,
    scopeId: e.scopeId,
    slotScopeIds: e.slotScopeIds,
    children: o,
    target: e.target,
    targetStart: e.targetStart,
    targetAnchor: e.targetAnchor,
    staticCount: e.staticCount,
    shapeFlag: e.shapeFlag,
    // if the vnode is cloned with extra props, we can no longer assume its
    // existing patch flag to be reliable and need to add the FULL_PROPS flag.
    // note: preserve flag for fragments since they use the flag for children
    // fast paths only.
    patchFlag: t && e.type !== ae ? l === -1 ? 16 : l | 16 : l,
    dynamicProps: e.dynamicProps,
    dynamicChildren: e.dynamicChildren,
    appContext: e.appContext,
    dirs: e.dirs,
    transition: f,
    // These should technically only be non-null on mounted VNodes. However,
    // they *should* be copied for kept-alive vnodes. So we just always copy
    // them since them being non-null during a mount doesn't affect the logic as
    // they will simply be overwritten.
    component: e.component,
    suspense: e.suspense,
    ssContent: e.ssContent && lt(e.ssContent),
    ssFallback: e.ssFallback && lt(e.ssFallback),
    placeholder: e.placeholder,
    el: e.el,
    anchor: e.anchor,
    ctx: e.ctx,
    ce: e.ce,
    cacheIndex: e.cacheIndex
  };
  return f && n && yt(
    a,
    f.clone(a)
  ), a;
}
function Hl(e = " ", t = 0) {
  return he(ls, null, e, t);
}
function Te(e) {
  return e == null || typeof e == "boolean" ? he(Le) : M(e) ? he(
    ae,
    null,
    // #3666, avoid reference pollution when reusing vnode
    e.slice()
  ) : Ot(e) ? Fe(e) : he(ls, null, String(e));
}
function Fe(e) {
  return e.el === null && e.patchFlag !== -1 || e.memo ? e : lt(e);
}
function Xt(e, t) {
  let s = 0;
  const { shapeFlag: n } = e;
  if (t == null)
    t = null;
  else if (M(t))
    s = 16;
  else if (typeof t == "object")
    if (n & 65) {
      const r = t.default;
      r && (r._c && (r._d = !1), Xt(e, r()), r._c && (r._d = !0));
      return;
    } else {
      s = 32;
      const r = t._;
      !r && !Ar(t) ? t._ctx = we : r === 3 && we && (we.slots._ === 1 ? t._ = 1 : (t._ = 2, e.patchFlag |= 1024));
    }
  else if (P(t)) {
    if (n & 65) {
      Xt(e, { default: t });
      return;
    }
    t = { default: t, _ctx: we }, s = 32;
  } else
    t = String(t), n & 64 ? (s = 16, t = [Hl(t)]) : s = 8;
  e.children = t, e.shapeFlag |= s;
}
function Ll(...e) {
  const t = {};
  for (let s = 0; s < e.length; s++) {
    const n = e[s];
    for (const r in n)
      if (r === "class")
        t.class !== n.class && (t.class = Ns([t.class, n.class]));
      else if (r === "style")
        t.style = Ls([t.style, n.style]);
      else if (Qt(r)) {
        const i = t[r], l = n[r];
        l && i !== l && !(M(i) && i.includes(l)) ? t[r] = i ? [].concat(i, l) : l : l == null && i == null && // mergeProps({ 'onUpdate:modelValue': undefined }) should not retain
        // the model listener.
        !kt(r) && (t[r] = l);
      } else r !== "" && (t[r] = n[r]);
  }
  return t;
}
function ve(e, t, s, n = null) {
  me(e, t, 7, [
    s,
    n
  ]);
}
const Nl = /* @__PURE__ */ xr();
let Lr = 0;
function $l() {
  return Lr;
}
function Kl(e, t, s) {
  const n = e.type, r = (t ? t.appContext : e.appContext) || Nl, i = {
    uid: Lr++,
    vnode: e,
    type: n,
    parent: t,
    appContext: r,
    root: null,
    // to be immediately set
    next: null,
    subTree: null,
    // will be set synchronously right after creation
    effect: null,
    update: null,
    // will be set synchronously right after creation
    job: null,
    scope: new oi(
      !0
      /* detached */
    ),
    render: null,
    proxy: null,
    exposed: null,
    exposeProxy: null,
    withProxy: null,
    provides: t ? t.provides : Object.create(r.provides),
    ids: t ? t.ids : ["", 0, 0],
    accessCache: null,
    renderCache: [],
    // local resolved assets
    components: null,
    directives: null,
    // resolved props and emits options
    propsOptions: Ir(n, r),
    emitsOptions: Sr(n, r),
    // emit
    emit: null,
    // to be set immediately
    emitted: null,
    // props default value
    propsDefaults: V,
    // inheritAttrs
    inheritAttrs: n.inheritAttrs,
    // state
    ctx: V,
    data: V,
    props: V,
    attrs: V,
    slots: V,
    refs: V,
    setupState: V,
    setupContext: null,
    // suspense related
    suspense: s,
    suspenseId: s ? s.pendingId : 0,
    asyncDep: null,
    asyncResolved: !1,
    // lifecycle hooks
    // not using enums here because it results in computed properties
    isMounted: !1,
    isUnmounted: !1,
    isDeactivated: !1,
    bc: null,
    c: null,
    bm: null,
    m: null,
    bu: null,
    u: null,
    um: null,
    bum: null,
    da: null,
    a: null,
    rtg: null,
    rtc: null,
    ec: null,
    sp: null
  };
  return i.ctx = { _: i }, i.root = t ? t.root : i, i.emit = pl.bind(null, i), e.ce && e.ce(i), i;
}
let ie = null;
const Ul = () => ie || we;
let Zt, It;
{
  const e = ts(), t = (s, n) => {
    let r;
    return (r = e[s]) || (r = e[s] = []), r.push(n), (i) => {
      r.length > 1 ? r.forEach((l) => l(i)) : r[0](i);
    };
  };
  Zt = t(
    "__VUE_INSTANCE_SETTERS__",
    (s) => ie = s
  ), It = t(
    "__VUE_SSR_SETTERS__",
    (s) => Mt = s
  );
}
const Rt = (e) => {
  const t = ie;
  return Zt(e), e.scope.on(), () => {
    e.scope.off(), Zt(t);
  };
}, En = () => {
  ie && ie.scope.off(), Zt(null);
};
function Nr(e) {
  return e.vnode.shapeFlag & 4;
}
let Mt = !1;
function Wl(e, t = !1, s = !1) {
  t && It(t);
  const { props: n, children: r } = e.vnode, i = Nr(e);
  vl(e, n, i, t), Cl(e, r, s || t);
  const l = i ? Vl(e, t) : void 0;
  return t && It(!1), l;
}
function Vl(e, t) {
  const s = e.type;
  e.accessCache = /* @__PURE__ */ Object.create(null), e.proxy = new Proxy(e.ctx, il);
  const { setup: n } = s;
  if (n) {
    Ae();
    const r = e.setupContext = n.length > 1 ? ql(e) : null, i = Rt(e), l = Pt(
      n,
      e,
      0,
      [
        e.props,
        r
      ]
    ), o = Kn(l);
    if (Oe(), i(), (o || e.sp) && !xt(e) && gr(e), o) {
      if (l.then(En, En), t)
        return l.then((f) => {
          It(!0);
          try {
            An(e, f, t);
          } finally {
            It(!1);
          }
        }).catch((f) => {
          ns(f, e, 0, void 0, !0), e.ssrRender = (h, a) => a("<!---->");
        });
      e.asyncDep = l;
    } else
      An(e, l);
  } else
    $r(e);
}
function An(e, t, s) {
  P(t) ? e.type.__ssrInlineRender ? e.ssrRender = t : e.render = t : B(t) && (e.setupState = ir(t)), $r(e);
}
function $r(e, t, s) {
  const n = e.type;
  e.render || (e.render = n.render || Ee);
  {
    const r = Rt(e);
    Ae();
    try {
      ll(e);
    } finally {
      Oe(), r();
    }
  }
}
const Kr = /* @__PURE__ */ Symbol(), Bl = {
  get(e, t) {
    return k(e, "get", ""), t === Kr ? e : e[t];
  }
};
function ql(e) {
  const t = (s) => {
    e.exposed = s || {};
  };
  return {
    attrs: new Proxy(e.attrs, Bl),
    slots: e.slots,
    emit: e.emit,
    expose: t
  };
}
function ks(e) {
  return e.exposed ? e.exposeProxy || (e.exposeProxy = new Proxy(ir(Ei(e.exposed)), {
    get(t, s) {
      if (s in t)
        return t[s];
      if (s in St)
        return St[s](e);
    },
    has(t, s) {
      return s in t || s in St;
    }
  })) : e.proxy;
}
function Gl(e) {
  return P(e) && "__vccOpts" in e;
}
const Jl = (e, t) => /* @__PURE__ */ Ri(e, t, Mt);
function dt(e, t, s) {
  try {
    zt(-1);
    const n = arguments.length;
    return n === 2 ? B(t) && !M(t) ? Ot(t) ? he(e, null, [t]) : he(e, t) : he(e, null, t) : (n > 3 ? s = Array.prototype.slice.call(arguments, 2) : n === 3 && Ot(s) && (s = [s]), he(e, t, s));
  } finally {
    zt(1);
  }
}
const Yl = "3.5.46";
/**
* @vue/runtime-dom v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let Fs;
const On = typeof window < "u" && window.trustedTypes;
if (On)
  try {
    Fs = /* @__PURE__ */ On.createPolicy("vue", {
      createHTML: (e) => e
    });
  } catch {
  }
const Ur = Fs ? (e) => Fs.createHTML(e) : (e) => e, zl = "http://www.w3.org/2000/svg", Xl = "http://www.w3.org/1998/Math/MathML", Re = typeof document < "u" ? document : null, In = Re && /* @__PURE__ */ Re.createElement("template"), Zl = {
  insert: (e, t, s) => {
    t.insertBefore(e, s || null);
  },
  remove: (e) => {
    const t = e.parentNode;
    t && t.removeChild(e);
  },
  createElement: (e, t, s, n) => {
    const r = t === "svg" ? Re.createElementNS(zl, e) : t === "mathml" ? Re.createElementNS(Xl, e) : s ? Re.createElement(e, { is: s }) : Re.createElement(e);
    return e === "select" && n && n.multiple != null && r.setAttribute("multiple", n.multiple), r;
  },
  createText: (e) => Re.createTextNode(e),
  createComment: (e) => Re.createComment(e),
  setText: (e, t) => {
    e.nodeValue = t;
  },
  setElementText: (e, t) => {
    e.textContent = t;
  },
  parentNode: (e) => e.parentNode,
  nextSibling: (e) => e.nextSibling,
  querySelector: (e) => Re.querySelector(e),
  setScopeId(e, t) {
    e.setAttribute(t, "");
  },
  // __UNSAFE__
  // Reason: innerHTML.
  // Static content here can only come from compiled templates.
  // As long as the user only uses trusted templates, this is safe.
  insertStaticContent(e, t, s, n, r, i) {
    const l = s ? s.previousSibling : t.lastChild;
    if (r && (r === i || r.nextSibling))
      for (; t.insertBefore(r.cloneNode(!0), s), !(r === i || !(r = r.nextSibling)); )
        ;
    else {
      In.innerHTML = Ur(
        n === "svg" ? `<svg>${e}</svg>` : n === "mathml" ? `<math>${e}</math>` : e
      );
      const o = In.content;
      if (n === "svg" || n === "mathml") {
        const f = o.firstChild;
        for (; f.firstChild; )
          o.appendChild(f.firstChild);
        o.removeChild(f);
      }
      t.insertBefore(o, s);
    }
    return [
      // first
      l ? l.nextSibling : t.firstChild,
      // last
      s ? s.previousSibling : t.lastChild
    ];
  }
}, Ql = /* @__PURE__ */ Symbol("_vtc");
function kl(e, t, s) {
  const n = e[Ql];
  n && (t = (t ? [t, ...n] : [...n]).join(" ")), t == null ? e.removeAttribute("class") : s ? e.setAttribute("class", t) : e.className = t;
}
const Mn = /* @__PURE__ */ Symbol("_vod"), eo = /* @__PURE__ */ Symbol("_vsh"), to = /* @__PURE__ */ Symbol(""), so = /(?:^|;)\s*display\s*:/;
function no(e, t, s) {
  const n = e.style, r = Y(s);
  let i = !1;
  if (s && !r) {
    if (t)
      if (Y(t))
        for (const l of t.split(";")) {
          const o = l.slice(0, l.indexOf(":")).trim();
          s[o] == null && gt(n, o, "");
        }
      else
        for (const l in t)
          s[l] == null && gt(n, l, "");
    for (const l in s) {
      l === "display" && (i = !0);
      const o = s[l];
      o != null ? io(
        e,
        l,
        !Y(t) && t ? t[l] : void 0,
        o
      ) || gt(n, l, o) : gt(n, l, "");
    }
  } else if (r) {
    if (t !== s) {
      const l = n[to];
      l && (s += ";" + l), n.cssText = s, i = so.test(s);
    }
  } else t && e.removeAttribute("style");
  Mn in e && ((!r || t !== s) && (e[Mn] = i ? n.display : ""), e[eo] && (n.display = "none"));
}
const Ut = /\s*!important$/;
function gt(e, t, s) {
  if (M(s))
    s.forEach((n) => gt(e, t, n));
  else if (s == null && (s = ""), t.startsWith("--"))
    Ut.test(s) ? e.setProperty(t, s.replace(Ut, ""), "important") : e.setProperty(t, s);
  else {
    const n = ro(e, t);
    Ut.test(s) ? e.setProperty(
      et(n),
      s.replace(Ut, ""),
      "important"
    ) : e[n] = s;
  }
}
const Pn = ["Webkit", "Moz", "ms"], vs = {};
function ro(e, t) {
  const s = vs[t];
  if (s)
    return s;
  let n = de(t);
  if (n !== "filter" && n in e)
    return vs[t] = n;
  n = Un(n);
  for (let r = 0; r < Pn.length; r++) {
    const i = Pn[r] + n;
    if (i in e)
      return vs[t] = i;
  }
  return t;
}
function io(e, t, s, n) {
  return e.tagName === "TEXTAREA" && (t === "width" || t === "height") && Y(n) && s === n;
}
const Rn = "http://www.w3.org/1999/xlink";
function Fn(e, t, s, n, r, i = ri(t)) {
  n && t.startsWith("xlink:") ? s == null ? e.removeAttributeNS(Rn, t.slice(6, t.length)) : e.setAttributeNS(Rn, t, s) : s == null || i && !Vn(s) ? e.removeAttribute(t) : e.setAttribute(
    t,
    i ? "" : Ve(s) ? String(s) : s
  );
}
function Dn(e, t, s, n, r) {
  if (t === "innerHTML" || t === "textContent") {
    s != null && (e[t] = t === "innerHTML" ? Ur(s) : s);
    return;
  }
  const i = e.tagName;
  if (t === "value" && i !== "PROGRESS" && // custom elements may use _value internally
  !i.includes("-")) {
    const o = i === "OPTION" ? e.getAttribute("value") || "" : e.value, f = s == null ? (
      // #11647: value should be set as empty string for null and undefined,
      // but <input type="checkbox"> should be set as 'on'.
      e.type === "checkbox" ? "on" : ""
    ) : String(s);
    (o !== f || !("_value" in e)) && (e.value = f), s == null && e.removeAttribute(t), e._value = s;
    return;
  }
  let l = !1;
  if (s === "" || s == null) {
    const o = typeof e[t];
    o === "boolean" ? s = Vn(s) : s == null && o === "string" ? (s = "", l = !0) : o === "number" && (s = 0, l = !0);
  }
  try {
    e[t] = s;
  } catch {
  }
  l && e.removeAttribute(r || t);
}
function lo(e, t, s, n) {
  e.addEventListener(t, s, n);
}
function oo(e, t, s, n) {
  e.removeEventListener(t, s, n);
}
const jn = /* @__PURE__ */ Symbol("_vei");
function co(e, t, s, n, r = null) {
  const i = e[jn] || (e[jn] = {}), l = i[t];
  if (n && l)
    l.value = n;
  else {
    const [o, f] = ao(t);
    if (n) {
      const h = i[t] = go(
        n,
        r
      );
      lo(e, o, h, f);
    } else l && (oo(e, o, l, f), i[t] = void 0);
  }
}
const fo = /(Once|Passive|Capture)$/, uo = /^on:?(?:Once|Passive|Capture)$/;
function ao(e) {
  let t, s;
  for (; (s = e.match(fo)) && !uo.test(e); )
    t || (t = {}), e = e.slice(0, e.length - s[1].length), t[s[1].toLowerCase()] = !0;
  return [e[2] === ":" ? e.slice(3) : et(e.slice(2)), t];
}
let xs = 0;
const ho = /* @__PURE__ */ Promise.resolve(), po = () => xs || (ho.then(() => xs = 0), xs = Date.now());
function go(e, t) {
  const s = (n) => {
    if (!n._vts)
      n._vts = Date.now();
    else if (n._vts <= s.attached)
      return;
    const r = s.value;
    if (M(r)) {
      const i = n.stopImmediatePropagation;
      n.stopImmediatePropagation = () => {
        i.call(n), n._stopped = !0;
      };
      const l = r.slice(), o = [n];
      for (let f = 0; f < l.length && !n._stopped; f++) {
        const h = l[f];
        h && me(
          h,
          t,
          5,
          o
        );
      }
    } else
      me(
        r,
        t,
        5,
        [n]
      );
  };
  return s.value = e, s.attached = po(), s;
}
const Hn = (e) => e.charCodeAt(0) === 111 && e.charCodeAt(1) === 110 && // lowercase letter
e.charCodeAt(2) > 96 && e.charCodeAt(2) < 123, mo = (e, t, s, n, r, i) => {
  const l = r === "svg";
  t === "class" ? kl(e, n, l) : t === "style" ? no(e, s, n) : Qt(t) ? kt(t) || co(e, t, s, n, i) : (t[0] === "." ? (t = t.slice(1), !0) : t[0] === "^" ? (t = t.slice(1), !1) : _o(e, t, n, l)) ? (Dn(e, t, n), !e.tagName.includes("-") && (t === "value" || t === "checked" || t === "selected") && Fn(e, t, n, l, i, t !== "value")) : /* #11081 force set props for possible async custom element */ e._isVueCE && // #12408 check if it's declared prop or it's async custom element
  (bo(e, t) || // @ts-expect-error _def is private
  e._def.__asyncLoader && (/[A-Z]/.test(t) || !Y(n))) ? Dn(e, de(t), n, i, t) : (t === "true-value" ? e._trueValue = n : t === "false-value" && (e._falseValue = n), Fn(e, t, n, l));
};
function _o(e, t, s, n) {
  if (n)
    return !!(t === "innerHTML" || t === "textContent" || t in e && Hn(t) && P(s));
  if (t === "spellcheck" || t === "draggable" || t === "translate" || t === "autocorrect" || t === "sandbox" && e.tagName === "IFRAME" || t === "form" || t === "list" && e.tagName === "INPUT" || t === "type" && e.tagName === "TEXTAREA")
    return !1;
  if (t === "width" || t === "height") {
    const r = e.tagName;
    if (r === "IMG" || r === "VIDEO" || r === "CANVAS" || r === "SOURCE")
      return !1;
  }
  return Hn(t) && Y(s) ? !1 : t in e;
}
function bo(e, t) {
  const s = (
    // @ts-expect-error _def is private
    e._def.props
  );
  if (!s)
    return !1;
  const n = de(t);
  return Array.isArray(s) ? s.some((r) => de(r) === n) : Object.keys(s).some((r) => de(r) === n);
}
const yo = /* @__PURE__ */ X({ patchProp: mo }, Zl);
let Ln;
function vo() {
  return Ln || (Ln = El(yo));
}
const xo = ((...e) => {
  const t = vo().createApp(...e), { mount: s } = t;
  return t.mount = (n) => {
    const r = To(n);
    if (!r) return;
    const i = t._component;
    !P(i) && !i.render && !i.template && (i.template = r.innerHTML), r.nodeType === 1 && (r.textContent = "");
    const l = s(r, !1, So(r));
    return r instanceof Element && (r.removeAttribute("v-cloak"), r.setAttribute("data-v-app", "")), l;
  }, t;
});
function So(e) {
  if (e instanceof SVGElement)
    return "svg";
  if (typeof MathMLElement == "function" && e instanceof MathMLElement)
    return "mathml";
}
function To(e) {
  return Y(e) ? document.querySelector(e) : e;
}
function Co() {
  return {
    Authorization: "Basic " + btoa("operator:operator")
  };
}
const wo = "p001_last_event_id";
class Eo {
  constructor(t) {
    oe(this, "url");
    oe(this, "storageKey");
    oe(this, "reconnectDelayMs");
    oe(this, "onMessage");
    oe(this, "onStateChange");
    oe(this, "onError");
    oe(this, "lastEventId", "");
    oe(this, "abort", null);
    oe(this, "closed", !1);
    oe(this, "reconnectTimer", null);
    oe(this, "state", "idle");
    var n;
    this.url = t.url, this.storageKey = t.storageKey ?? wo, this.reconnectDelayMs = t.reconnectDelayMs ?? 1500, this.onMessage = t.onMessage, this.onStateChange = t.onStateChange, this.onError = t.onError;
    const s = localStorage.getItem(this.storageKey) ?? "";
    this.lastEventId = ((n = t.initialLastEventId) == null ? void 0 : n.trim()) || s;
  }
  getLastEventId() {
    return this.lastEventId;
  }
  getState() {
    return this.state;
  }
  connect() {
    this.closed && (this.closed = !1), this.scheduleConnect(0);
  }
  disconnect() {
    var t;
    this.closed = !0, this.reconnectTimer && (clearTimeout(this.reconnectTimer), this.reconnectTimer = null), (t = this.abort) == null || t.abort(), this.abort = null, this.setState("closed");
  }
  /** Force reconnect with explicit Last-Event-ID (server restart recovery). */
  reconnectWithLastId(t) {
    var s;
    this.lastEventId = t, localStorage.setItem(this.storageKey, t), (s = this.abort) == null || s.abort(), this.scheduleConnect(0);
  }
  setState(t) {
    var s;
    this.state !== t && (this.state = t, (s = this.onStateChange) == null || s.call(this, t));
  }
  scheduleConnect(t) {
    this.closed || (this.reconnectTimer && clearTimeout(this.reconnectTimer), this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null, this.runStream();
    }, t));
  }
  async runStream() {
    var r, i;
    if (this.closed)
      return;
    (r = this.abort) == null || r.abort();
    const t = new AbortController();
    this.abort = t;
    const s = this.state === "connected" || this.state === "reconnecting";
    this.setState(s ? "reconnecting" : "connecting");
    const n = {
      Accept: "text/event-stream",
      ...Co()
    };
    this.lastEventId && (n["Last-Event-ID"] = this.lastEventId);
    try {
      const l = await fetch(this.url, {
        headers: n,
        signal: t.signal
      });
      if (!l.ok)
        throw new Error(`SSE HTTP ${l.status}`);
      if (!l.body)
        throw new Error("SSE body missing");
      this.setState("connected");
      const o = l.body.getReader(), f = new TextDecoder();
      let h = "", a = null, p = null;
      const T = [], C = () => {
        var F;
        if (p) {
          const O = T.join(`
`);
          this.lastEventId = p, localStorage.setItem(this.storageKey, p), (F = this.onMessage) == null || F.call(this, {
            id: p,
            event: a ?? "message",
            data: O
          });
        }
        a = null, p = null, T.length = 0;
      };
      for (; !this.closed; ) {
        const { value: F, done: O } = await o.read();
        if (O)
          break;
        h += f.decode(F, { stream: !0 });
        let q;
        for (; (q = h.indexOf(`
`)) >= 0; ) {
          let R = h.slice(0, q);
          h = h.slice(q + 1), R.endsWith("\r") && (R = R.slice(0, -1)), !R.startsWith(":") && (R.startsWith("id:") ? p = R.slice(3).trim() : R.startsWith("event:") ? a = R.slice(6).trim() : R.startsWith("data:") ? T.push(R.slice(5).trim()) : R === "" && C());
        }
      }
      C(), !this.closed && !t.signal.aborted && (this.setState("reconnecting"), this.scheduleConnect(this.reconnectDelayMs));
    } catch (l) {
      if (t.signal.aborted || this.closed)
        return;
      (i = this.onError) == null || i.call(this, l), this.setState("reconnecting"), this.scheduleConnect(this.reconnectDelayMs);
    }
  }
}
const Ao = {
  setup() {
    const e = /* @__PURE__ */ ds("idle"), t = /* @__PURE__ */ ds(null), s = /* @__PURE__ */ ds(0);
    let n = null;
    return _r(() => {
      n = new Eo({
        url: "/api/v1/events/stream",
        onStateChange: (r) => {
          e.value = r;
        },
        onError: () => {
          s.value += 1;
        },
        onMessage: (r) => {
          t.value = r.id;
        }
      }), n.connect();
    }), br(() => n == null ? void 0 : n.disconnect()), () => dt("div", [
      dt("strong", "Vue island"),
      " · SSE ",
      dt("code", e.value),
      " · lastId ",
      dt("code", t.value ?? "—"),
      " · errors ",
      dt("code", String(s.value))
    ]);
  }
}, Nn = document.getElementById("legacy-vue-island");
Nn && xo(Ao).mount(Nn);
