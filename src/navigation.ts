import { distance, floor, limit, open, type Point } from "./site.ts";

const grid = 1;
const columns = limit.east - limit.west + 1;
const rows = limit.north - limit.south + 1;
const points = Array.from({length:columns*rows}, (_,i) => ({x:limit.west+i%columns*grid,z:limit.south+Math.floor(i/columns)*grid}));
const passable = points.map(p => open(p,0.42));
const directions = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];

export function clearPath(a: Point, b: Point) {
  const length = distance(a,b);
  const steps = Math.max(1,Math.ceil(length/0.16));
  let last = floor(a);
  for (let i=1;i<=steps;i++) {
    const p = {x:a.x+(b.x-a.x)*i/steps,z:a.z+(b.z-a.z)*i/steps};
    const height = floor(p);
    if (!open(p,0.4) || Math.abs(height-last)>0.24) return false;
    last = height;
  }
  return true;
}

function nearest(p: Point) {
  const x = Math.round(p.x-limit.west);
  const z = Math.round(p.z-limit.south);
  let best = -1;
  let bestDistance = Infinity;
  for (let dz=-2;dz<=2;dz++) for (let dx=-2;dx<=2;dx++) {
    if (x+dx < 0 || x+dx >= columns || z+dz < 0 || z+dz >= rows) continue;
    const index = (z+dz)*columns+x+dx;
    if (!passable[index]) continue;
    const d = distance(p,points[index]);
    if (d<bestDistance && clearPath(p,points[index])) { best = index; bestDistance = d; }
  }
  return best;
}

export function findPath(a: Point,b: Point): Point[] {
  if (clearPath(a,b)) return [b];
  const start = nearest(a);
  const goal = nearest(b);
  if (start < 0 || goal < 0) return [];
  const g = new Float32Array(points.length).fill(Infinity);
  const parents = new Int32Array(points.length).fill(-1);
  const visited = new Uint8Array(points.length);
  const queue = [start];
  g[start] = 0;
  while (queue.length) {
    let best = 0;
    for (let i=1;i<queue.length;i++) {
      if (g[queue[i]]+distance(points[queue[i]],b) < g[queue[best]]+distance(points[queue[best]],b)) best=i;
    }
    const current = queue.splice(best,1)[0];
    if (visited[current]) continue;
    if (current===goal) {
      const path = [b];
      for (let n=goal;n>=0;n=parents[n]) path.push(points[n]);
      path.reverse();
      const simplified: Point[] = [];
      let from = a;
      for (let i=0;i<path.length;) {
        let reach = i;
        while (reach+1<path.length && clearPath(from,path[reach+1])) reach++;
        from = path[reach];
        simplified.push(from);
        i = reach+1;
      }
      return simplified;
    }
    visited[current] = 1;
    const x = current%columns;
    const z = Math.floor(current/columns);
    for (const [dx,dz] of directions) {
      const next = (z+dz)*columns+x+dx;
      if (x+dx<0 || x+dx>=columns || z+dz<0 || z+dz>=rows || !passable[next] || visited[next]) continue;
      if (!clearPath(points[current],points[next])) continue;
      const cost = g[current]+Math.hypot(dx,dz);
      if (cost>=g[next]) continue;
      g[next]=cost;
      parents[next]=current;
      queue.push(next);
    }
  }
  return [];
}
