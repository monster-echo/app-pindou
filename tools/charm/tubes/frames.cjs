// Sprite cuts from the approved pegboard and the matching tube reference.
// Place in the empty strips of the existing atlas. Keep the 05 UVs unchanged.
module.exports = async function tubeFrames(add, crop, trim) {
    const tubes = 'tools/charm/materials/atlas-sources/09-sort.jpg';
    const board = 'tools/charm/materials/atlas-sources/01-cat.jpg';
    await add('pixel', crop(board, 306, 154, 6, 6));
    // Isolate only the near edge of the elliptical lip from the same glass cut.
    await add(
        'tubeLip',
        await trim(crop(tubes, 509, 803, 140, 44), (x, y) => {
            const front = 1.5 + 13.5 * Math.sqrt(Math.max(0, 1 - ((x + 1) / 50) ** 2));
            return Math.min(47 - Math.abs(x + 1), 2.2 - Math.abs(y - front));
        }),
    );
    const mask = (x, y) =>
        Math.min(
            44 - Math.abs(x),
            31 - Math.abs(y),
            1.25 * (30 - Math.hypot(Math.max(Math.abs(x) - 12, 0), y)),
        );
    await add('tubeTop', await trim(crop(tubes, 131, 912, 91, 63), mask));
    await add(
        'tubeBody',
        await trim(
            crop(tubes, 131, 912, 91, 63).modulate({ saturation: 0 }).linear(1.1, 0).toColourspace('srgb'),
            mask,
        ),
    );
    await add('tubeRed', await trim(crop(tubes, 399, 1061, 91, 63), mask));
};
