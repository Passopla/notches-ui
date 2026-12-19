import { NOTCH_SIZES, type ControlRect } from '@/registry/notch/lib/build-notch-path';
import data from './simulator-frames.json';

export interface Frame {
  name: string;
  viewport: { width: number; height: number };
  size: keyof typeof NOTCH_SIZES;
  controls: ControlRect[];
  path: string;
}

/** Control boxes measured in a running app, with the outline its own geometry gives for them. */
export const frames = data as Frame[];
