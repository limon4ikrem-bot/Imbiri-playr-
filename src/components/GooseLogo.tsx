import {useEffect, useState} from 'react';

const GOOSE_IMAGE_SRC = '/assets/aistudio/Gemini_Generated_Image_db1d28f1b7af6837__1__5e23ff6a.jpeg';

interface GooseMasks {
  stripesUrl: string;
  beakUrl: string;
  beakShadeUrl: string;
}

let cachedMasks: GooseMasks | null = null;
let maskPromise: Promise<GooseMasks | null> | null = null;

function extractGooseMasks(): Promise<GooseMasks | null> {
  if (cachedMasks) return Promise.resolve(cachedMasks);
  if (maskPromise) return maskPromise;

  maskPromise = new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const size = 256;
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = size;
        srcCanvas.height = size;
        const srcCtx = srcCanvas.getContext('2d');
        if (!srcCtx) {
          resolve(null);
          return;
        }
        srcCtx.drawImage(img, 0, 0, size, size);
        const srcData = srcCtx.getImageData(0, 0, size, size).data;

        const stripesCanvas = document.createElement('canvas');
        stripesCanvas.width = size;
        stripesCanvas.height = size;
        const stripesCtx = stripesCanvas.getContext('2d');

        const beakCanvas = document.createElement('canvas');
        beakCanvas.width = size;
        beakCanvas.height = size;
        const beakCtx = beakCanvas.getContext('2d');

        const shadeCanvas = document.createElement('canvas');
        shadeCanvas.width = size;
        shadeCanvas.height = size;
        const shadeCtx = shadeCanvas.getContext('2d');

        if (!stripesCtx || !beakCtx || !shadeCtx) {
          resolve(null);
          return;
        }

        const stripesImg = stripesCtx.createImageData(size, size);
        const beakImg = beakCtx.createImageData(size, size);
        const shadeImg = shadeCtx.createImageData(size, size);

        for (let i = 0; i < srcData.length; i += 4) {
          const r = srcData[i];
          const g = srcData[i + 1];
          const b = srcData[i + 2];

          // Skip white rounded-square outer corners present in the JPEG
          const isOuterWhite = r > 224 && g > 224 && b > 224;
          if (isOuterWhite) continue;

          // Blue concentric goose stripes & eyes
          const blueDiff = b - r;
          if (blueDiff > 16 && b > 70) {
            const alpha = Math.max(0, Math.min(255, Math.round(((blueDiff - 14) / 95) * 255 * Math.min(1, b / 155))));
            stripesImg.data[i] = 255;
            stripesImg.data[i + 1] = 255;
            stripesImg.data[i + 2] = 255;
            stripesImg.data[i + 3] = alpha;
          }

          // Warm orange beak silhouette + subtle original hatching lines
          const warmDiff = r - b;
          if (warmDiff > 28 && r > 110) {
            const alpha = Math.max(0, Math.min(255, Math.round(((warmDiff - 24) / 110) * 255)));
            beakImg.data[i] = 255;
            beakImg.data[i + 1] = 255;
            beakImg.data[i + 2] = 255;
            beakImg.data[i + 3] = alpha;

            // Darken hatching grooves inside beak for crisp tactile depth
            const groove = Math.max(0, Math.min(1, (195 - g) / 130));
            if (groove > 0.14) {
              shadeImg.data[i] = 0;
              shadeImg.data[i + 1] = 0;
              shadeImg.data[i + 2] = 0;
              shadeImg.data[i + 3] = Math.round(groove * 115);
            }
          }
        }

        stripesCtx.putImageData(stripesImg, 0, 0);
        beakCtx.putImageData(beakImg, 0, 0);
        shadeCtx.putImageData(shadeImg, 0, 0);

        cachedMasks = {
          stripesUrl: stripesCanvas.toDataURL('image/png'),
          beakUrl: beakCanvas.toDataURL('image/png'),
          beakShadeUrl: shadeCanvas.toDataURL('image/png'),
        };
        resolve(cachedMasks);
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = GOOSE_IMAGE_SRC;
  });

  return maskPromise;
}

interface GooseLogoProps {
  className?: string;
  accentColor?: string;
  skyColor?: string;
  bgColor?: string;
  beakColor?: string;
  alt?: string;
}

export function GooseLogo({
  className = 'w-7 h-7',
  accentColor,
  skyColor,
  bgColor,
  beakColor,
  alt = '',
}: GooseLogoProps) {
  const [masks, setMasks] = useState<GooseMasks | null>(cachedMasks);

  useEffect(() => {
    let alive = true;
    if (!cachedMasks) {
      extractGooseMasks().then((res) => {
        if (alive && res) setMasks(res);
      });
    }
    return () => {
      alive = false;
    };
  }, []);

  const resolvedBg = bgColor ?? 'var(--imbiri-goose-bg, var(--imbiri-sidebar))';
  const resolvedAccent = accentColor ?? 'var(--imbiri-accent)';
  const resolvedSky = skyColor ?? 'var(--imbiri-sky)';
  const resolvedBeak = beakColor ?? 'var(--imbiri-goose-beak, #ff8f1f)';

  return (
    <span
      role={alt ? 'img' : undefined}
      aria-label={alt || undefined}
      aria-hidden={alt ? undefined : true}
      className={`relative inline-block shrink-0 rounded-[22%] overflow-hidden select-none ${className}`}
      style={{
        backgroundColor: resolvedBg,
        boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)',
      }}
    >
      {masks ? (
        <>
          {/* Recolored concentric stripes from the original goose image */}
          <span
            className="absolute inset-0"
            style={{
              background: `linear-gradient(155deg, ${resolvedSky} 0%, ${resolvedAccent} 68%)`,
              maskImage: `url(${masks.stripesUrl})`,
              WebkitMaskImage: `url(${masks.stripesUrl})`,
              maskSize: '100% 100%',
              WebkitMaskSize: '100% 100%',
              maskRepeat: 'no-repeat',
              WebkitMaskRepeat: 'no-repeat',
            }}
          />
          {/* Recolored beak layer keeping original silhouette & hatching */}
          <span
            className="absolute inset-0"
            style={{
              backgroundColor: resolvedBeak,
              maskImage: `url(${masks.beakUrl})`,
              WebkitMaskImage: `url(${masks.beakUrl})`,
              maskSize: '100% 100%',
              WebkitMaskSize: '100% 100%',
              maskRepeat: 'no-repeat',
              WebkitMaskRepeat: 'no-repeat',
            }}
          />
          <img
            src={masks.beakShadeUrl}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />
        </>
      ) : (
        <img
          src={GOOSE_IMAGE_SRC}
          alt=""
          draggable={false}
          className="w-full h-full object-cover block"
        />
      )}
    </span>
  );
}
