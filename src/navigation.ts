import { distance, floor, limit, open, type Point } from "./site.ts";

const grid = 1;
const columns = limit.east - limit.west + 1;
const rows = limit.north - limit.south + 1;
const points = Array.from({length:columns*rows}, (_,i) => ({x:limit.west+i%columns*grid,z:limit.south+Math.floor(i/columns)*grid}));
const passable = points.map(p => open(p,0.42));
const directions = [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
const edges=new Uint8Array(points.length);
const seenEdges=new Uint8Array(points.length);
function portal(from:number,direction:number){
  const mask=1<<direction;
  if(seenEdges[from]&mask)return !!(edges[from]&mask);
  const [dx,dz]=directions[direction];
  const x=from%columns+dx,z=Math.floor(from/columns)+dz;
  seenEdges[from]|=mask;
  if(x<0||x>=columns||z<0||z>=rows)return false;
  const to=z*columns+x;
  if(!passable[from]||!passable[to]||!clearPath(points[from],points[to]))return false;
  edges[from]|=mask;
  return true;
}
// Floor-aware triangulated navigation surface and narrow portals share the same
// collision clearance, including ramps and stair edges. Nothing is rendered or
// discovered from the perception UI; this is deterministic simulation data.
export function navigationSurface(){
  const triangles:number[]=[];
  for(let i=0;i<points.length;i++){
    const right=i+1,forward=i+columns,diag=forward+1;
    if(!portal(i,4))continue;
    if(portal(i,0)&&portal(right,2))triangles.push(i,right,diag);
    if(portal(i,2)&&portal(forward,0))triangles.push(i,diag,forward);
  }
  return {vertices:points.map(p=>({...p,y:floor(p)})),triangles};
}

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
    for (const [i,[dx,dz]] of directions.entries()) {
      const next=current+dz*columns+dx;
      if(visited[next]||!portal(current,i))continue;
      const cost = g[current]+Math.hypot(dx,dz);
      if (cost>=g[next]) continue;
      g[next]=cost;
      parents[next]=current;
      queue.push(next);
    }
  }
  return [];
}
