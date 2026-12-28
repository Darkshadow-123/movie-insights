import { createBrewIcon } from './lib/brandIcon';

export const size = {
  width: 32,
  height: 32,
};
export const contentType = 'image/png';

export default function Icon() {
  return createBrewIcon(size);
}
