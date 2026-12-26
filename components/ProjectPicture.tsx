import React, { useRef } from 'react';
import type { Picture } from '../config/pictures';
import { useLang, useStrings } from '../utils/language';
import { useSeen } from '../utils/useSeen';
import EverAfterDiagram from './EverAfterDiagram';

interface ProjectPictureProps {
  picture: Picture;
  /** Pairs this picture with the one on the other page during a page transition. */
  slug: string;
  /** 'now' draws the diagram lines on load, 'seen' once scrolled to, 'never' shows them drawn. */
  draw: 'now' | 'seen' | 'never';
  className?: string;
}

const ProjectPicture: React.FC<ProjectPictureProps> = ({ picture, slug, draw, className = '' }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { alt } = useStrings();
  const lang = useLang();
  const seen = useSeen(ref, draw === 'seen' && picture.kind === 'diagram');
  const variant =
    picture.kind === 'diagram'
      ? `shot-diagram${draw === 'now' || seen ? ' draw' : ''}`
      : 'shot-screens';

  return (
    <div
      ref={ref}
      data-shot={slug}
      className={`shot ${variant} ${className}`}
      style={picture.kind === 'screens' ? { backgroundColor: picture.backdrop } : undefined}
    >
      {picture.kind === 'diagram' ? (
        <EverAfterDiagram />
      ) : (
        picture.screens.map((screen) => (
          <img
            key={screen.src}
            src={(lang === 'el' && screen.greekSrc) || screen.src}
            alt={screen.alt ? alt[screen.alt] : ''}
          />
        ))
      )}
    </div>
  );
};

export default ProjectPicture;
