const SIDE = 384;
/** The middle of a picture as a small square. A photo of a phone has several MB; the server takes 2 MB in one request, and the photo comes back with every sign-in. */
export async function smallPhoto(file: File): Promise<string> {
  const picture = await createImageBitmap(file), side = Math.min(picture.width, picture.height), canvas = document.createElement('canvas');
  canvas.width = canvas.height = Math.min(SIDE, side);
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#fff'; pen.fillRect(0, 0, canvas.width, canvas.height); // a see-through picture would get a black ground
  pen.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
  picture.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}
