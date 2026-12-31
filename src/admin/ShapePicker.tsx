import { useId } from 'react';
import type { EventShape } from '../utils/adminApi';

const SHAPES: { id: EventShape; label: string }[] = [
  { id: 'square', label: 'Square 1:1' },
  { id: 'portrait', label: 'Portrait 3:4' },
  { id: 'landscape', label: 'Landscape 16:9' },
];

/** Shape of the events popup on the website for one image. */
export function ShapePicker({ value, onChange, disabled }: { value: EventShape; onChange: (shape: EventShape) => void; disabled?: boolean }) {
  const name = useId();
  return (
    <fieldset className="shape-picker" disabled={disabled}>
      <legend>Popup shape</legend>
      {SHAPES.map(shape => (
        <label key={shape.id}>
          <input type="radio" name={name} checked={value === shape.id} onChange={() => onChange(shape.id)} />
          <i className={`is-${shape.id}`} aria-hidden="true" />{shape.label}
        </label>
      ))}
    </fieldset>
  );
}

/** The shape closest to the chosen image, used as the starting choice. */
export async function shapeOf(file: File): Promise<EventShape> {
  try {
    const bitmap = await createImageBitmap(file);
    const ratio = bitmap.width / bitmap.height;
    bitmap.close();
    return ratio < 0.87 ? 'portrait' : ratio > 1.3 ? 'landscape' : 'square';
  } catch { return 'square'; }
}
