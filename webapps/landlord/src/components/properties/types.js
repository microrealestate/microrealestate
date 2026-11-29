import { PROPERTY_KIND_LABELS } from '@microrealestate/shared';

const PROPERTY_TYPE_ORDER = [
  'estate',
  'building',
  'floor',
  'apartment',
  'office',
  'store',
  'room',
  'cellar',
  'garage',
  'parking',
  'letterbox'
];

const types = PROPERTY_TYPE_ORDER.map((id) => ({
  id,
  labelId: PROPERTY_KIND_LABELS[id]
}));

export default types;
