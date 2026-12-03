// What the character card shows. `buildProfile` fills it from saved localStorage
// data (Phase 2); `SAMPLE_PROFILE` stays as fallback reference values.
export const SAMPLE_PROFILE = {
  name: 'Little Star',
  tag: 'เพื่อนร่วมหมู่บ้าน',
  joined: '30 พ.ย. 2569',
  caption: 'Merry Christmas!',
  sample: true,
};

export function buildProfile(storage, photos = null) {
  return {
    name: storage.name,
    tag: SAMPLE_PROFILE.tag,
    joined: storage.joinedText,
    caption: SAMPLE_PROFILE.caption,
    sample: false,
    canSave: storage.canSave,
    photoCount: photos ? photos.count : 0,
    photoMax: photos ? photos.max : 6,
    latestPhoto: photos ? photos.latest() : null,
  };
}
