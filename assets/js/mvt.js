/* Minimal Mapbox Vector Tile (MVT / PBF) decoder. Zero dependencies.
   Reads OpenMapTiles schema served by OpenFreeMap (https://tiles.openfreemap.org/planet).
   window.PizcaMVT.decode(buffer) -> [{ name, extent, version, keys, values, features }]
   Each feature: { type, tags:{key:value}, rings:[[[x,y],...]], lines:[[[x,y],...]], points:[[x,y]] }.
   Coordinates are in tile extent units (usually 4096), y down. */
(function (root) {
  'use strict';
  function reader(buf) {
    var b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    var p = 0;
    function varint() {
      var v = 0, s = 0, c;
      while (p < b.length) {
        c = b[p++];
        v += (c & 127) * Math.pow(2, s);
        if (!(c & 128)) return v;
        s += 7;
      }
      return v;
    }
    function bytes() {
      var n = varint(), out = b.subarray(p, p + n);
      p += n;
      return out;
    }
    function skip(w) {
      if (w === 0) varint();
      else if (w === 1) p += 8;
      else if (w === 2) bytes();
      else if (w === 5) p += 4;
      else throw new Error('mvt: wire ' + w);
    }
    function text(buf) {
      try { return new TextDecoder().decode(buf); } catch (e) { return ''; }
    }
    return { varint: varint, bytes: bytes, skip: skip, text: text, eof: function () { return p >= b.length; } };
  }

  function decodeValue(buf) {
    var r = reader(buf), out = null;
    while (!r.eof()) {
      var tag = r.varint(), n = tag >> 3, w = tag & 7;
      if (n === 1 && w === 2) out = r.text(r.bytes());
      else if (n === 2 && w === 5) { var f = r.bytes(); out = new DataView(f.buffer, f.byteOffset, f.byteLength).getFloat32(0, true); }
      else if (n === 3 && w === 1) { var d = r.bytes(); out = new DataView(d.buffer, d.byteOffset, d.byteLength).getFloat64(0, true); }
      else if (n === 4 || n === 5) out = r.varint();
      else if (n === 6) { var z = r.varint(); out = (z >> 1) ^ -(z & 1); }
      else if (n === 7) out = r.varint() !== 0;
      else r.skip(w);
    }
    return out;
  }

  function decodeGeometry(cmds) {
    // MVT geometry deltas are zigzag-encoded signed varints.
    function zz(v) { return (v >> 1) ^ -(v & 1); }
    var i = 0, x = 0, y = 0, rings = [], lines = [], points = [], cur = null, single = false;
    function flush() {
      if (cur && cur.length) {
        if (single) points.push(cur[0]);
        else if (cur.length >= 2) lines.push(cur);
      }
      cur = null; single = false;
    }
    while (i < cmds.length) {
      var c = cmds[i++], id = c & 7, count = c >> 3;
      if (id === 1) { // MoveTo
        for (var k = 0; k < count; k++) {
          flush();
          x += zz(cmds[i++]); y += zz(cmds[i++]);
          cur = [[x, y]];
          single = (count === 1);
        }
      } else if (id === 2) { // LineTo
        if (!cur) cur = [[x, y]];
        for (var j = 0; j < count; j++) { x += zz(cmds[i++]); y += zz(cmds[i++]); cur.push([x, y]); }
        single = false;
      } else if (id === 7) { // ClosePath
        if (cur && cur.length >= 3) rings.push(cur);
        cur = null; single = false;
      } else break;
    }
    flush();
    return { points: points, lines: lines, rings: rings };
  }

  function decodeFeature(buf) {
    var r = reader(buf), tags = [], type = 0, cmds = [];
    while (!r.eof()) {
      var tag = r.varint(), n = tag >> 3, w = tag & 7;
      if (n === 2 && w === 2) { var tb = r.bytes(), tr = reader(tb); while (!tr.eof()) tags.push(tr.varint()); }
      else if (n === 3 && w === 0) type = r.varint();
      else if (n === 4 && w === 2) { var gb = r.bytes(), gr = reader(gb); while (!gr.eof()) cmds.push(gr.varint()); }
      else r.skip(w);
    }
    return { type: type, tags: tags, cmds: cmds };
  }

  function decodeLayer(buf) {
    var r = reader(buf), L = { name: '', extent: 4096, version: 1, keys: [], values: [], features: [] };
    while (!r.eof()) {
      var tag = r.varint(), n = tag >> 3, w = tag & 7;
      if (n === 1 && w === 2) L.name = r.text(r.bytes());
      else if (n === 2 && w === 2) L.features.push(decodeFeature(r.bytes()));
      else if (n === 3 && w === 2) L.keys.push(r.text(r.bytes()));
      else if (n === 4 && w === 2) L.values.push(decodeValue(r.bytes()));
      else if (n === 5 && w === 0) L.extent = r.varint();
      else if (n === 15 && w === 0) L.version = r.varint();
      else r.skip(w);
    }
    L.features = L.features.map(function (f) {
      var attrs = {}, g = decodeGeometry(f.cmds);
      for (var i = 0; i + 1 < f.tags.length; i += 2) attrs[L.keys[f.tags[i]]] = L.values[f.tags[i + 1]];
      return { type: f.type, tags: attrs, rings: g.rings, lines: g.lines, points: g.points };
    });
    return L;
  }

  function decode(buf) {
    var r = reader(buf), layers = [];
    while (!r.eof()) {
      var tag = r.varint(), n = tag >> 3, w = tag & 7;
      if (n === 3 && w === 2) layers.push(decodeLayer(r.bytes()));
      else r.skip(w);
    }
    return layers;
  }

  var api = { decode: decode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.PizcaMVT = api;
})(typeof window !== 'undefined' ? window : null);
