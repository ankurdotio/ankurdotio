/* Builds the sculptures away from the page, so that working out where 14,000 beads go never holds up a frame.
   The page asks for them one by one; if this cannot run, engine.js builds them itself. */
importScripts('india.js', 'shapes.js');
onmessage = e => {
  const { n, img, tall } = e.data; self.UPRIGHT = tall;
  try {
    if (n === 'coast') { const c = Shapes.coast(); postMessage({ n, d: c.d, size: c.n }); return }
    const d = Shapes.get(n, img), o = n === 'bike' ? d.slice() : d; postMessage({ n, d: o, sz: d.sz, red: d.red, wood: d.wood }, [o.buffer]); // the bike is kept: the map needs a small copy of it
  } catch (x) { postMessage({ n }) }
};
