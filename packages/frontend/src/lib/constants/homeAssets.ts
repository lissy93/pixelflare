/**
 * Media the homepage shows off, served live from the production CDN
 */
import { LINKS } from '@pixflare/config';

export const DEMO_IMAGE_PATH = '/alicia/pics/dino.jpg';

/** The example image every homepage diagram seats into a document */
export const demoImage = (variant: string) => `${LINKS.homepage}${DEMO_IMAGE_PATH}/${variant}`;

export const SCREENSHOTS = {
  imagePage: {
    src: `${LINKS.homepage}/alicia/pixelflare/image-page-summary`,
    width: 1398,
    height: 817,
  },
  statsPage: {
    src: `${LINKS.homepage}/alicia/pixelflare/stats-page.png`,
    width: 1747,
    height: 1150,
  },
};
