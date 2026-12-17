import type { PatternFigure as Figure } from '../types';
import { figureLabel } from '../utils/patterns';
const colors:Record<Figure['color'],string>={lime:'#c8f43e',blue:'#5598ff',coral:'#f05a5a',yellow:'#ffd34e'};
export function PatternFigure({figure}:{figure:Figure}) {
 const x=figure.position==='left'?22:figure.position==='right'?78:50;const r=figure.size==='small'?10:16;const fill=colors[figure.color];
 return <svg className="pattern-figure" viewBox="0 0 100 52" role="img" aria-label={figureLabel(figure)}>
  {figure.shape==='circle'?<circle cx={x} cy="26" r={r} fill={fill}/>:figure.shape==='square'?<rect x={x-r} y={26-r} width={2*r} height={2*r} rx="2" fill={fill}/>:figure.shape==='triangle'?<polygon points={`${x},${26-r} ${x-r},${26+r} ${x+r},${26+r}`} fill={fill}/>:<polygon points={`${x},${26-r} ${x+r},26 ${x},${26+r} ${x-r},26`} fill={fill}/>}
 </svg>;
}
