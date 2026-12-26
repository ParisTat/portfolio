import React from 'react';
import type { Strings } from '../config/strings/en';
import { useStrings } from '../utils/language';

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
  title: string;
  note: string;
  hot?: boolean;
}

interface Layout {
  className: string;
  viewBox: string;
  label: string;
  paths: string[];
  boxes: Box[];
}

// Both are 16:10, like every project picture, and use nearly all of it.
const wide = (t: Strings['diagram']): Layout => {
  const size = { height: 96 };
  return {
    className: 'diagram-wide',
    viewBox: '0 0 640 400',
    label: t.wideLabel,
    paths: ['M208 104H222V200H236', 'M208 296H222V200H236', 'M436 200H460'],
    boxes: [
      { ...size, x: 12, y: 56, width: 196, title: t.guests, note: t.guestsNote },
      { ...size, x: 12, y: 248, width: 196, title: t.admin, note: t.adminNote },
      { ...size, x: 236, y: 152, width: 200, title: t.rules, note: t.rulesNote, hot: true },
      { ...size, x: 460, y: 152, width: 168, title: t.database, note: t.databaseNote },
    ],
  };
};

const tall = (t: Strings['diagram']): Layout => {
  const size = { height: 54 };
  return {
    className: 'diagram-tall',
    viewBox: '0 0 340 212.5',
    label: t.tallLabel,
    paths: ['M87 64V73H170V82', 'M253 64V73H170V82', 'M170 136V148'],
    boxes: [
      { ...size, x: 12, y: 10, width: 150, title: t.guests, note: t.guestsNoteShort },
      { ...size, x: 178, y: 10, width: 150, title: t.admin, note: t.adminNoteShort },
      { ...size, x: 60, y: 82, width: 220, title: t.rules, note: t.rulesNote, hot: true },
      { ...size, x: 60, y: 148, width: 220, title: t.database, note: t.databaseNote },
    ],
  };
};

/** Both layouts are in the page; CSS shows the one that fits the screen. */
const EverAfterDiagram: React.FC = () => {
  const { diagram } = useStrings();

  return (
    <>
      {[wide(diagram), tall(diagram)].map((layout) => (
        <svg
          key={layout.className}
          className={layout.className}
          viewBox={layout.viewBox}
          role="img"
          aria-label={layout.label}
        >
          {layout.paths.map((d) => (
            <path key={d} d={d} pathLength={1} />
          ))}
          {layout.boxes.map((box) => (
            <g key={box.title}>
              <rect
                className={box.hot ? 'hot' : undefined}
                x={box.x}
                y={box.y}
                width={box.width}
                height={box.height}
                rx={8}
              />
              <text x={box.x + 14} y={box.y + Math.round(box.height * 0.43)}>
                {box.title}
              </text>
              <text className="note" x={box.x + 14} y={box.y + Math.round(box.height * 0.76)}>
                {box.note}
              </text>
            </g>
          ))}
        </svg>
      ))}
    </>
  );
};

export default EverAfterDiagram;
