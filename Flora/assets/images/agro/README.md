# AGRO AI interface photos

Bundled stock imagery for the UI preview. These images represent sample profiles, farms and products.

- farm.jpg: https://images.unsplash.com/photo-1500382017468-9049fed747ef
- maize.jpg: https://images.unsplash.com/photo-1551754655-cd27e38d2076
- tools.jpg: https://images.unsplash.com/photo-1416879595882-3373a0480b5b
- vegetables.jpg: https://images.unsplash.com/photo-1540420773420-3366772f4999
- avatar-*.jpg: https://i.pravatar.cc/100?img=12 (image IDs match filenames)

UI data lives in `contexts/agro-context.tsx`. Posts, listings, cart, profile edits and notification preferences currently last for the mounted app session. No data is published to other users, no payment is taken, and device telemetry is simulated. The scanner uses the existing demo inference service.

## Veterinary photo gallery

The three `vet-gallery-*.webp` assets were made with the built-in image generation tool for the illustrative gallery in Expert Care. The side views used the front view as their reference.

### Front view prompt

> Photorealistic natural editorial photograph, 16:9 landscape for the first photo in a veterinary office gallery. Straight-on medium-wide view of a fictional Kenyan woman veterinarian in her thirties, short natural hair, dark forest green scrub top, calmly checking a brown-and-white dairy goat in a bright small rural veterinary exam room. White plaster walls, a muted sage lower wall panel, one wooden cabinet and a small daylight window. Keep the vet and goat comfortably in the central 80% for a mobile crop. Natural documentary lighting, no signs, no text, no logos, no watermark.

### Left-side view prompt

> Create a photorealistic 16:9 landscape photograph of the same veterinary exam from a genuinely new camera position. Move camera 65 degrees to the left near the wooden cabinet, looking across the exam table. Frame the same woman veterinarian in green scrubs in clear side profile with the same brown-and-white goat in the foreground. Preserve the woman's identity, goat's markings, exam room, natural lighting, and documentary realism from the reference. Center important subjects for mobile cropping. No lettering, logos, or watermark.

### Right three-quarter view prompt

> Create a photorealistic 16:9 landscape photograph of the same veterinary exam from a genuinely new camera position. Move camera to the opposite side, 55 degrees to the right near the green-framed window, shooting diagonally across the exam table for a right three-quarter view. Show the same woman veterinarian in green scrubs and the same brown-and-white goat, with a little more of the exam table visible. Preserve the woman's identity, goat's markings, fixtures, and natural daylight from the reference. Center important subjects for mobile cropping. No lettering, logos, or watermark.
