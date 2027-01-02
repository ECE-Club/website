import React, { useEffect, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { Button, Notice, Text } from './ui';

// Only a link to one of our tickets counts, and only its token is used: the scanned address is never opened.
export const tokenIn = (text) => (String(text).match(/\/ticket#(?!door$)([\w-]+)$/) || [])[1];

// The ticket just checked is often still in front of the camera.
const SAME_TICKET_PAUSE = 4000;

// Reads QR codes from the back camera, in the page. `skip` is the ticket just checked.
export default function Scanner({ skip, onToken, onStop }) {
  const video = useRef(null);
  const [problem, setProblem] = useState(false);
  const [foreign, setForeign] = useState(false);
  const latest = useRef({ skip, onToken });
  latest.current = { skip, onToken };

  useEffect(() => {
    let live = true;
    let stream;
    let timer;
    const canvas = document.createElement('canvas');
    const started = Date.now();

    const start = async () => {
      // loaded only on a door phone that scans
      const { default: readQr } = await import('jsqr');
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (!live) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      video.current.srcObject = stream;
      await video.current.play();

      const look = () => {
        if (!live) return;
        const { videoWidth: width, videoHeight: height } = video.current || {};
        if (width) {
          const scale = Math.min(1, 640 / width);
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
          const pen = canvas.getContext('2d', { willReadFrequently: true });
          pen.drawImage(video.current, 0, 0, canvas.width, canvas.height);
          const code = readQr(pen.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
          if (code && code.data) {
            const token = tokenIn(code.data);
            setForeign(!token);
            const { skip: last, onToken: found } = latest.current;
            if (token && (token !== last || Date.now() - started > SAME_TICKET_PAUSE)) {
              found(token);
              return;
            }
          }
        }
        timer = setTimeout(look, 150);
      };
      look();
    };
    const release = () => { if (stream) stream.getTracks().forEach((track) => track.stop()); };
    start().catch(() => {
      release(); // the video may fail after the camera is already on
      if (live) setProblem(true);
    });

    return () => {
      live = false;
      clearTimeout(timer);
      release();
    };
  }, []);

  return (
    <>
      {problem ? (
        <Notice kind="stop" title="The camera did not start">
          Allow camera access for this site in your browser settings, or reload the page. Your phone’s camera app can scan the ticket too.
        </Notice>
      ) : (
        <>
          <Box component="video" ref={video} muted playsInline aria-label="Camera"
            sx={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', bgcolor: '#000', borderRadius: '14px' }} />
          <Text sx={{ textAlign: 'center' }}>Point the camera at the ticket’s QR code.</Text>
          {foreign && <Notice kind="warn" title="Not one of our tickets">That QR code is something else.</Notice>}
        </>
      )}
      <Button ghost onClick={onStop}>Stop scanning</Button>
    </>
  );
}
