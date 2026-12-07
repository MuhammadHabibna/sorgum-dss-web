import React from 'react';

const ITALIC_TERMS = [
  'Anthracnose & Red Rot',
  'Covered Kernel Smut',
  'Cereal Grain Molds',
  'Colletotrichum graminicola',
  'Sporisorium reilianum',
  'Sporisorium cruentum',
  'Sporisorium sorghi',
  'Puccinia purpurea',
  'Pseudo-Segmentation',
  'seed treatment',
  'seed dressing',
  'Anthracnose',
  'Aspergillus',
  'Penicillium',
  'Loose Smut',
  'Grad-CAM++',
  'Late Fusion',
  'Curvularia',
  'soil-borne',
  'Head Smut',
  'smut gall',
  'Fusarium',
  'peduncle',
  'El Niño',
  'Rust',
];

const REGEX = new RegExp(
  `(${ITALIC_TERMS.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
  'g'
);

const TERM_SET = new Set(ITALIC_TERMS);

export default function ScientificText({ text }) {
  if (!text) return null;
  const parts = text.split(REGEX);
  return (
    <>
      {parts.map((part, idx) =>
        TERM_SET.has(part) ? (
          <i key={idx} className="italic">
            {part}
          </i>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}
