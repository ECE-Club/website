// Draws the picture a buyer keeps on their phone, and downloads it.
const INK = '#152a51';
const GOLD = '#c39a35';
const WIDTH = 800;

export default function savePicture({ saleName, person, itemName, note, logo, qr }) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = 1280;
  const pen = canvas.getContext('2d');
  const write = (text, x, y, size, { weight = 700, font = 'Inter', align = 'left', width = WIDTH - 96 } = {}) => {
    pen.font = `${weight} ${size}px '${font}', sans-serif`;
    pen.textAlign = align;
    pen.fillText(text, x, y, width);
  };

  pen.fillStyle = INK;
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = '#ffffff';
  write('ECE Club presents', 48, 84, 32, { weight: 400 });
  write(saleName, 48, 156, 60, { font: 'Space Grotesk', width: 530 });
  pen.drawImage(logo, 608, 56, 144, 134);

  pen.fillStyle = GOLD;
  for (let x = 48; x < WIDTH - 60; x += 52) pen.fillRect(x, 228, 14, 18);

  pen.fillStyle = '#ffffff';
  write('Name', 48, 300, 26, { weight: 400 });
  write(person, 48, 342, 38);
  write('Ticket', 48, 406, 26, { weight: 400 });
  write(itemName, 48, 448, 38);
  pen.fillRect(48, 488, 704, 704);
  pen.drawImage(qr, 96, 536, 608, 608);
  write(note, WIDTH / 2, 1244, 28, { align: 'center' });

  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = `${saleName} - ${person}.png`;
  link.click();
}
