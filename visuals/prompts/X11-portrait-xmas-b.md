# Brief X11-portrait-xmas-b

You are an engraver retouching an existing plate. Work ONLY inside the current directory.

## The most important rule: likeness
`_ref/original.png` is the original engraving and `_ref/face.png` is a close-up of the man's face from it. This is a real person. The man in your result must be unmistakably the SAME man: the same face shape, the same eyes and brows, the same nose, the same warm closed-lip-to-slight smile with the same smile lines, the same short grey-and-dark beard and moustache, the same voluminous tight curly grey-brown hair, the same lean build, the same age. Do not make him younger, smoother, more generic or more handsome. Do not change his pose, the angle of his head, his gaze, or where he sits in the frame.

## Task
Make a CHRISTMAS edition of the original image by EDITING it, not redrawing it. Pass `_ref/original.png` to the image tool as the input image to edit, and `_ref/face.png` as an additional reference. Keep the composition, the man, his pose, the chair, the book, the umbrella and the cottages exactly where they are. Only add the Christmas season:
- snow on the beach, the dune grass and the cottage roofs, and gently falling snow
- strings of small lights along the cottage porch railings and a wreath on the nearest cottage
- No hat at all: his curly hair is fully visible, exactly as in the original. He wears a knitted scarf and holds a mug of cocoa in the hand that is not on the book.
- he stays barefoot, perfectly content, in the same shirt and shorts

## Style
Identical to the original: fine steel-plate line engraving in black ink on warm cream paper, built only from engraved lines, hatching and stipple; soft vignette edges; no colour.

## Method
1. Use your built-in image generation tool in edit mode on `_ref/original.png`, portrait 1024x1536.
2. Save the untouched result as `raw-1.png`. Make a second attempt as `raw-2.png`, again from the original, aiming even harder at the likeness.
3. Look at each result beside `_ref/face.png`. If the face has drifted, try again (up to two more attempts, `raw-3.png`, `raw-4.png`).

## Must not appear
No text, letters, numerals, logos, frames, borders, stamps, or watermarks. No other people. No reindeer or Santa figure.

## Report
Write NOTES.md with the exact prompts and which attempt you think is the closest likeness, and why.
